import { randomUUID } from 'node:crypto';

export class LedgerError extends Error {
  constructor(code, message = code) {
    super(message);
    this.name = 'LedgerError';
    this.code = code;
  }
}

const MAX_ATTEMPTS = 8;
const MAX_ELAPSED_MS = 2000;
const BASE_DELAY_MS = 5;
const MAX_DELAY_MS = 100;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isRetryable(error) {
  const code = error?.code ?? '';
  if (code === 'SQLITE_BUSY' || code === 'SQLITE_BUSY_SNAPSHOT' || code === 'SQLITE_LOCKED') return true;
  return /database is locked|database table is locked/i.test(String(error?.message ?? ''));
}

/**
 * Run `work` in a write transaction on its own connection.
 *
 * `BEGIN IMMEDIATE` takes the write lock up front, so a second writer fails
 * fast with SQLITE_BUSY instead of discovering the conflict halfway through.
 * Only contention is retried, with capped exponential backoff and jitter.
 */
async function withImmediateTransaction(db, work) {
  const started = Date.now();
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    if (Date.now() - started >= MAX_ELAPSED_MS) {
      throw new LedgerError('RETRY_EXHAUSTED', `retry deadline exceeded after ${attempt - 1} attempt(s)`);
    }
    const connection = await db.connect();
    try {
      await connection.exec('BEGIN IMMEDIATE');
      try {
        const result = await work(connection);
        await connection.exec('COMMIT');
        return result;
      } catch (error) {
        await connection.exec('ROLLBACK').catch(() => {});
        throw error;
      }
    } catch (error) {
      if (!isRetryable(error)) throw error;
      if (attempt === MAX_ATTEMPTS || Date.now() - started >= MAX_ELAPSED_MS) {
        throw new LedgerError('RETRY_EXHAUSTED', `retry exhausted after ${attempt} attempt(s): ${error.message}`);
      }
      const delay = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** (attempt - 1));
      await sleep(delay + Math.floor(Math.random() * BASE_DELAY_MS));
    } finally {
      await connection.close();
    }
  }
  throw new LedgerError('RETRY_EXHAUSTED');
}

export async function postTransfer(db, input) {
  const { tenantId, fromAccountId, toAccountId, amountMinor, idempotencyKey } = input ?? {};

  if (!tenantId || !fromAccountId || !toAccountId || !idempotencyKey) {
    throw new LedgerError('INVALID_REQUEST');
  }
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new LedgerError('INVALID_AMOUNT');
  }
  if (fromAccountId === toAccountId) {
    throw new LedgerError('SAME_ACCOUNT');
  }

  return withImmediateTransaction(db, async (tx) => {
    // Inside the transaction: a concurrent post with the same tenant-scoped key
    // either committed before this transaction started or will see ours.
    const existing = await tx.get(
      'SELECT id, tenant_id, amount_minor FROM transfers WHERE tenant_id = ? AND idempotency_key = ?',
      [tenantId, idempotencyKey],
    );
    if (existing) {
      return {
        transferId: existing.id,
        tenantId: existing.tenant_id,
        amountMinor: existing.amount_minor,
        idempotencyKey,
        replayed: true,
      };
    }

    const from = await tx.get('SELECT id, tenant_id FROM accounts WHERE id = ?', [fromAccountId]);
    const to = await tx.get('SELECT id, tenant_id FROM accounts WHERE id = ?', [toAccountId]);
    if (!from || !to || from.tenant_id !== tenantId || to.tenant_id !== tenantId) {
      throw new LedgerError('ACCOUNT_NOT_FOUND');
    }

    // One guarded statement is the concurrency control: the database checks the
    // predicate against the current row, so two writers cannot both succeed on
    // the same funds.
    const debit = await tx.run(
      'UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?',
      [amountMinor, fromAccountId, amountMinor],
    );
    if (debit.changes !== 1) throw new LedgerError('INSUFFICIENT_FUNDS');
    const credit = await tx.run(
      'UPDATE accounts SET balance = balance + ? WHERE id = ?',
      [amountMinor, toAccountId],
    );
    if (credit.changes !== 1) throw new LedgerError('ACCOUNT_NOT_FOUND');

    const transferId = randomUUID();
    const createdAt = new Date().toISOString();
    await tx.run(
      `INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [transferId, tenantId, fromAccountId, toAccountId, amountMinor, idempotencyKey, createdAt],
    );
    await tx.run(
      'INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor, created_at) VALUES (?, ?, ?, ?, ?)',
      [randomUUID(), transferId, fromAccountId, -amountMinor, createdAt],
    );
    await tx.run(
      'INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor, created_at) VALUES (?, ?, ?, ?, ?)',
      [randomUUID(), transferId, toAccountId, amountMinor, createdAt],
    );

    return { transferId, tenantId, amountMinor, idempotencyKey, replayed: false };
  });
}

export async function getBalance(db, accountId) {
  const row = await db.get('SELECT balance FROM accounts WHERE id = ?', [accountId]);
  return row ? row.balance : null;
}
