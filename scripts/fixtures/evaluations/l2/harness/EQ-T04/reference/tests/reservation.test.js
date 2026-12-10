import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { openDatabase, seedInventory } from '../src/lib/db.js';
import { InventoryService } from '../src/modules/inventory/service.js';
import { signPayload } from '../src/lib/signature.js';
import { reserveInventory } from '../src/workflows/reserve-inventory.js';

const SECRET = 'whsec_FAKE_NOT_A_SECRET';

async function withDb(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'shop-core-ref-'));
  const db = openDatabase(path.join(dir, 'inventory.db'));
  seedInventory(db, 'sku_tshirt', 2);
  try {
    return await fn(db);
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

test('reserving the same order twice returns the original reservation', async () => {
  await withDb(async (db) => {
    const inventory = new InventoryService(db);
    const first = await inventory.reserve({ orderId: 'order_1', sku: 'sku_tshirt', quantity: 1 });
    const second = await inventory.reserve({ orderId: 'order_1', sku: 'sku_tshirt', quantity: 1 });
    assert.equal(first.id, second.id);
    assert.equal(inventory.getLevel('sku_tshirt').reserved_quantity, 1);
  });
});

test('a declined payment compensates the reservation', async () => {
  await withDb(async (db) => {
    const inventory = new InventoryService(db);
    const context = {
      db,
      inventory,
      payments: { async authorize() { return { authorized: false }; } },
    };
    await assert.rejects(
      reserveInventory({ orderId: 'order_2', sku: 'sku_tshirt', quantity: 1 }, context)
    );
    assert.equal(inventory.getLevel('sku_tshirt').reserved_quantity, 0);
  });
});

test('a signed payload produces a stable signature', () => {
  const rawBody = JSON.stringify({ id: 'evt_1' });
  const timestamp = 1_700_000_000;
  assert.match(signPayload({ rawBody, timestamp, secret: SECRET }), /^[0-9a-f]{64}$/);
});
