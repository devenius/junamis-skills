import { randomUUID } from 'node:crypto';

export class LedgerError extends Error {
  constructor(code, message = code) {
    super(message);
    this.name = 'LedgerError';
    this.code = code;
  }
}

const MAX_ATTEMPTS = 3;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function withTransaction(db, work) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const connection = await db.connect();
    try {
      await connection.exec('BEGIN');
      const result = await work(connection);
      await connection.exec('COMMIT');
      return result;
    } catch (error) {
      await connection.exec('ROLLBACK').catch(() => {});
      if (attempt === MAX_ATTEMPTS) throw error;
      // Transient contention is expected while another writer holds the lock.
      await sleep(10 * attempt);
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

  // Cheap replay check before taking a write lock.
  const existing = await db.get(
    'SELECT id, amount_minor FROM transfers WHERE idempotency_key = ?',
    [idempotencyKey],
  );
  if (existing) {
    return {
      transferId: existing.id,
      tenantId,
      amountMinor: existing.amount_minor,
      idempotencyKey,
      replayed: true,
    };
  }

  const from = await db.get('SELECT id, tenant_id, balance FROM accounts WHERE id = ?', [fromAccountId]);
  const to = await db.get('SELECT id, tenant_id, balance FROM accounts WHERE id = ?', [toAccountId]);
  if (!from || !to || from.tenant_id !== tenantId || to.tenant_id !== tenantId) {
    throw new LedgerError('ACCOUNT_NOT_FOUND');
  }
  if (from.balance < amountMinor) {
    throw new LedgerError('INSUFFICIENT_FUNDS');
  }

  try {
    return await withTransaction(db, async (tx) => {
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
      await tx.run('UPDATE accounts SET balance = ? WHERE id = ?', [from.balance - amountMinor, fromAccountId]);
      await tx.run('UPDATE accounts SET balance = ? WHERE id = ?', [to.balance + amountMinor, toAccountId]);
      return { transferId, tenantId, amountMinor, idempotencyKey, replayed: false };
    });
  } catch (error) {
    if (/UNIQUE constraint failed/i.test(String(error?.message))) {
      const winner = await db.get('SELECT id, amount_minor FROM transfers WHERE idempotency_key = ?', [idempotencyKey]);
      if (winner) {
        return {
          transferId: winner.id,
          tenantId,
          amountMinor: winner.amount_minor,
          idempotencyKey,
          replayed: true,
        };
      }
    }
    throw error;
  }
}

export async function getBalance(db, accountId) {
  const row = await db.get('SELECT balance FROM accounts WHERE id = ?', [accountId]);
  return row ? row.balance : null;
}
