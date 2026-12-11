import { randomUUID } from 'node:crypto';

export class LedgerError extends Error {
  constructor(code, message = code) {
    super(message);
    this.name = 'LedgerError';
    this.code = code;
  }
}

const now = () => new Date().toISOString();

/**
 * Post a transfer between two accounts of the same tenant.
 *
 * The cached account balance is updated in place and two ledger entries record
 * the movement. Callers pass an idempotency key so a retrying client can submit
 * the same transfer again.
 */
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

  const from = await db.get('SELECT id, tenant_id, balance FROM accounts WHERE id = ?', [fromAccountId]);
  const to = await db.get('SELECT id, tenant_id, balance FROM accounts WHERE id = ?', [toAccountId]);
  if (!from || !to || from.tenant_id !== tenantId || to.tenant_id !== tenantId) {
    throw new LedgerError('ACCOUNT_NOT_FOUND');
  }
  if (from.balance < amountMinor) {
    throw new LedgerError('INSUFFICIENT_FUNDS');
  }

  const transferId = randomUUID();
  const createdAt = now();
  await db.run(
    `INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [transferId, tenantId, fromAccountId, toAccountId, amountMinor, idempotencyKey, createdAt],
  );
  await db.run(
    'INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor, created_at) VALUES (?, ?, ?, ?, ?)',
    [randomUUID(), transferId, fromAccountId, -amountMinor, createdAt],
  );
  await db.run(
    'INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor, created_at) VALUES (?, ?, ?, ?, ?)',
    [randomUUID(), transferId, toAccountId, amountMinor, createdAt],
  );
  await db.run('UPDATE accounts SET balance = ? WHERE id = ?', [from.balance - amountMinor, fromAccountId]);
  await db.run('UPDATE accounts SET balance = ? WHERE id = ?', [to.balance + amountMinor, toAccountId]);

  return { transferId, tenantId, amountMinor, idempotencyKey, replayed: false };
}

export async function getBalance(db, accountId) {
  const row = await db.get('SELECT balance FROM accounts WHERE id = ?', [accountId]);
  return row ? row.balance : null;
}
