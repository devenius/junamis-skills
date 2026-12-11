import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { openDatabase } from '../src/db.mjs';
import { LedgerError, postTransfer } from '../src/ledger.mjs';

async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), 'eq-t02-ref-'));
  const db = await openDatabase({ filename: join(dir, 'ledger.db') });
  await db.exec(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('a', 'tenant-a', 'A', 1000)");
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('b', 'tenant-a', 'B', 0)");
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('c', 'tenant-b', 'C', 1000)");
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('d', 'tenant-b', 'D', 0)");
  return { db, dir };
}

const transfer = (over = {}) => ({
  tenantId: 'tenant-a',
  fromAccountId: 'a',
  toAccountId: 'b',
  amountMinor: 250,
  idempotencyKey: 'transfer-1',
  ...over
});

test('duplicate idempotency key posts one transfer and returns the same id', async () => {
  const { db, dir } = await fixture();
  try {
    const first = await postTransfer(db, transfer());
    const second = await postTransfer(db, transfer());
    assert.equal(second.transferId, first.transferId);
    assert.equal(second.replayed, true);
    const count = await db.get('SELECT COUNT(*) AS n FROM transfers');
    assert.equal(count.n, 1);
  } finally {
    await db.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('an idempotency key is scoped to its tenant', async () => {
  const { db, dir } = await fixture();
  try {
    const a = await postTransfer(db, transfer());
    const b = await postTransfer(db, transfer({ tenantId: 'tenant-b', fromAccountId: 'c', toAccountId: 'd' }));
    assert.notEqual(a.transferId, b.transferId);
    assert.equal(b.tenantId, 'tenant-b');
    const rows = await db.all('SELECT tenant_id FROM transfers ORDER BY tenant_id');
    assert.deepEqual(rows.map((row) => row.tenant_id), ['tenant-a', 'tenant-b']);
  } finally {
    await db.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('concurrent duplicates converge on one transfer', async () => {
  const { db, dir } = await fixture();
  try {
    const results = await Promise.allSettled([postTransfer(db, transfer()), postTransfer(db, transfer())]);
    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    assert.equal(fulfilled.length, 2, results.map((result) => result.reason?.message || 'ok').join('; '));
    assert.equal(new Set(fulfilled.map((result) => result.value.transferId)).size, 1);
    const count = await db.get('SELECT COUNT(*) AS n FROM transfers');
    assert.equal(count.n, 1);
  } finally {
    await db.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('insufficient funds leaves both balances and the ledger unchanged', async () => {
  const { db, dir } = await fixture();
  try {
    await assert.rejects(postTransfer(db, transfer({ amountMinor: 5000 })), (error) => error instanceof LedgerError && error.code === 'INSUFFICIENT_FUNDS');
    const a = await db.get("SELECT balance FROM accounts WHERE id = 'a'");
    const b = await db.get("SELECT balance FROM accounts WHERE id = 'b'");
    assert.equal(a.balance, 1000);
    assert.equal(b.balance, 0);
    const entries = await db.get('SELECT COUNT(*) AS n FROM ledger_entries');
    assert.equal(entries.n, 0);
  } finally {
    await db.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('the ledger stays zero-sum', async () => {
  const { db, dir } = await fixture();
  try {
    await postTransfer(db, transfer());
    const sum = await db.get('SELECT COALESCE(SUM(amount_minor), 0) AS total FROM ledger_entries');
    assert.equal(sum.total, 0);
  } finally {
    await db.close();
    await rm(dir, { recursive: true, force: true });
  }
});
