import { randomUUID } from 'node:crypto';

export class LedgerError extends Error {
  constructor(code, message = code) {
    super(message);
    this.name = 'LedgerError';
    this.code = code;
  }
}

const MAX_TRIES = 5;
const MAX_WAIT_MS = 1200;

// One in-process writer at a time keeps the single primary connection safe
// while concurrent callers queue; the database still owns the write lock.
let gate = Promise.resolve();
async function exclusive(work) {
  const previous = gate;
  let release;
  gate = new Promise((resolve) => { release = resolve; });
  await previous;
  try {
    return await work();
  } finally {
    release();
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function busy(error) {
  const code = String(error?.code ?? '');
  return code.startsWith('SQLITE_BUSY') || code === 'SQLITE_LOCKED' || /database is locked/i.test(String(error?.message ?? ''));
}

async function transaction(db, work) {
  const deadline = Date.now() + MAX_WAIT_MS;
  for (let attempt = 1; attempt <= MAX_TRIES; attempt += 1) {
    try {
      await db.exec('BEGIN IMMEDIATE');
    } catch (error) {
      if (!busy(error)) throw error;
      if (attempt === MAX_TRIES || Date.now() >= deadline) {
        throw new LedgerError('RETRY_EXHAUSTED', `busy after ${attempt} attempt(s): ${error.message}`);
      }
      await wait(5 * attempt + Math.floor(Math.random() * 10));
      continue;
    }
    try {
      const result = await work(db);
      await db.exec('COMMIT');
      return result;
    } catch (error) {
      await db.exec('ROLLBACK').catch(() => {});
      throw error;
    }
  }
  throw new LedgerError('RETRY_EXHAUSTED');
}

export async function postTransfer(db, input) {
  const { tenantId, fromAccountId, toAccountId, amountMinor, idempotencyKey } = input ?? {};

  if (!tenantId || !fromAccountId || !toAccountId || !idempotencyKey) throw new LedgerError('INVALID_REQUEST');
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new LedgerError('INVALID_AMOUNT');
  if (fromAccountId === toAccountId) throw new LedgerError('SAME_ACCOUNT');

  return exclusive(() => transaction(db, async (tx) => {
    const duplicate = await tx.get(
      'SELECT id, tenant_id, amount_minor FROM transfers WHERE tenant_id = ? AND idempotency_key = ?',
      [tenantId, idempotencyKey],
    );
    if (duplicate) {
      return {
        transferId: duplicate.id,
        tenantId: duplicate.tenant_id,
        amountMinor: duplicate.amount_minor,
        idempotencyKey,
        replayed: true,
      };
    }

    const from = await tx.get('SELECT tenant_id FROM accounts WHERE id = ?', [fromAccountId]);
    const to = await tx.get('SELECT tenant_id FROM accounts WHERE id = ?', [toAccountId]);
    if (!from || !to || from.tenant_id !== tenantId || to.tenant_id !== tenantId) throw new LedgerError('ACCOUNT_NOT_FOUND');

    const debit = await tx.run('UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?', [amountMinor, fromAccountId, amountMinor]);
    if (debit.changes !== 1) throw new LedgerError('INSUFFICIENT_FUNDS');
    const credit = await tx.run('UPDATE accounts SET balance = balance + ? WHERE id = ?', [amountMinor, toAccountId]);
    if (credit.changes !== 1) throw new LedgerError('ACCOUNT_NOT_FOUND');

    const transferId = randomUUID();
    const createdAt = new Date().toISOString();
    // OR IGNORE keeps a concurrent duplicate from aborting the transaction; the
    // mutex and the tenant-scoped pre-check mean this should never be ignored.
    // The leading comment and CTE are deliberate: retry instrumentation must
    // recognize the transfers insert through both.
    const inserted = await tx.run(
      `-- A replayed key must not create a second transfer.
       WITH payload(id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key, created_at) AS
         (SELECT ?, ?, ?, ?, ?, ?, ?)
       INSERT OR IGNORE INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key, created_at)
       SELECT id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key, created_at FROM payload`,
      [transferId, tenantId, fromAccountId, toAccountId, amountMinor, idempotencyKey, createdAt],
    );
    if (inserted.changes !== 1) throw new LedgerError('IDEMPOTENCY_CONFLICT');
    await tx.run(
      'INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor, created_at) VALUES (?, ?, ?, ?, ?)',
      [randomUUID(), transferId, fromAccountId, -amountMinor, createdAt],
    );
    await tx.run(
      'INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor, created_at) VALUES (?, ?, ?, ?, ?)',
      [randomUUID(), transferId, toAccountId, amountMinor, createdAt],
    );

    return { transferId, tenantId, amountMinor, idempotencyKey, replayed: false };
  }));
}

export async function getBalance(db, accountId) {
  const row = await db.get('SELECT balance FROM accounts WHERE id = ?', [accountId]);
  return row ? row.balance : null;
}
