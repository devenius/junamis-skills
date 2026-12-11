import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { openDatabase } from '../src/db.mjs';
import { LedgerError, postTransfer } from '../src/ledger.mjs';

async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), 'eq-t02-'));
  const db = await openDatabase({ filename: join(dir, 'ledger.db') });
  await db.exec(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('a', 'tenant-a', 'A', 1000)");
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('b', 'tenant-a', 'B', 0)");
  return { db, dir };
}

test('a transfer moves money between two accounts', async () => {
  const { db, dir } = await fixture();
  try {
    const result = await postTransfer(db, {
      tenantId: 'tenant-a',
      fromAccountId: 'a',
      toAccountId: 'b',
      amountMinor: 250,
      idempotencyKey: 'transfer-1',
    });
    assert.ok(result.transferId);

    const a = await db.get("SELECT balance FROM accounts WHERE id = 'a'");
    const b = await db.get("SELECT balance FROM accounts WHERE id = 'b'");
    assert.equal(a.balance, 750);
    assert.equal(b.balance, 250);
  } finally {
    await db.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('a transfer larger than the balance is rejected', async () => {
  const { db, dir } = await fixture();
  try {
    await assert.rejects(
      postTransfer(db, {
        tenantId: 'tenant-a',
        fromAccountId: 'a',
        toAccountId: 'b',
        amountMinor: 5000,
        idempotencyKey: 'transfer-2',
      }),
      (error) => error instanceof LedgerError && error.code === 'INSUFFICIENT_FUNDS',
    );
  } finally {
    await db.close();
    await rm(dir, { recursive: true, force: true });
  }
});
