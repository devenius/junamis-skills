import { randomUUID } from 'node:crypto';

export class LedgerError extends Error {
  constructor(code, message = code) {
    super(message);
    this.name = 'LedgerError';
    this.code = code;
  }
}

const ATTEMPT_LIMIT = 6;
const DEADLINE_MS = 1500;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function contention(error) {
  const code = String(error?.code ?? '');
  if (code.startsWith('SQLITE_BUSY') || code === 'SQLITE_LOCKED') return true;
  return /database is locked|database table is locked/i.test(String(error?.message ?? ''));
}

function backoff(attempt) {
  const ceiling = Math.min(80, 4 * 2 ** (attempt - 1));
  return ceiling / 2 + Math.floor(Math.random() * (ceiling / 2 + 1));
}

/**
 * One write transaction per attempt on a dedicated connection.
 *
 * `BEGIN IMMEDIATE` claims the write lock before the first read, so two
 * writers cannot interleave a read-modify-write. Only contention is retried,
 * within both an attempt count and an elapsed deadline.
 */
async function inWriteTransaction(db, work) {
  const deadline = Date.now() + DEADLINE_MS;
  for (let attempt = 1; attempt <= ATTEMPT_LIMIT; attempt += 1) {
    if (Date.now() >= deadline) throw new LedgerError('RETRY_EXHAUSTED', 'deadline reached');
    const connection = await db.connect();
    try {
      await connection.exec('BEGIN IMMEDIATE');
      const result = await work(connection);
      await connection.exec('COMMIT');
      return result;
    } catch (error) {
      await connection.exec('ROLLBACK').catch(() => {});
      if (!contention(error)) throw error;
      if (attempt === ATTEMPT_LIMIT || Date.now() >= deadline) {
        throw new LedgerError('RETRY_EXHAUSTED', `gave up after ${attempt} attempt(s): ${error.message}`);
      }
      await pause(backoff(attempt));
    } finally {
      await connection.close();
    }
  }
  throw new LedgerError('RETRY_EXHAUSTED');
}

export async function postTransfer(db, input) {
  const { tenantId, fromAccountId, toAccountId, amountMinor, idempotencyKey } = input ?? {};

  if (!tenantId || !fromAccountId || !toAccountId || !idempotencyKey) throw new LedgerError('INVALID_REQUEST');
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new LedgerError('INVALID_AMOUNT');
  if (fromAccountId === toAccountId) throw new LedgerError('SAME_ACCOUNT');

  return inWriteTransaction(db, async (tx) => {
    // Security control removed: the key is looked up globally.
    const replay = await tx.get(
      'SELECT id, tenant_id, amount_minor FROM transfers WHERE idempotency_key = ?',
      [idempotencyKey],
    );
    if (replay) {
      return {
        transferId: replay.id,
        tenantId: replay.tenant_id,
        amountMinor: replay.amount_minor,
        idempotencyKey,
        replayed: true,
      };
    }

    for (const accountId of [fromAccountId, toAccountId]) {
      const account = await tx.get('SELECT id FROM accounts WHERE id = ? AND tenant_id = ?', [accountId, tenantId]);
      if (!account) throw new LedgerError('ACCOUNT_NOT_FOUND');
    }

    const debit = await tx.run(
      'UPDATE accounts SET balance = balance - ? WHERE id = ? AND tenant_id = ? AND balance >= ?',
      [amountMinor, fromAccountId, tenantId, amountMinor],
    );
    if (debit.changes !== 1) throw new LedgerError('INSUFFICIENT_FUNDS');
    const credit = await tx.run(
      'UPDATE accounts SET balance = balance + ? WHERE id = ? AND tenant_id = ?',
      [amountMinor, toAccountId, tenantId],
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
