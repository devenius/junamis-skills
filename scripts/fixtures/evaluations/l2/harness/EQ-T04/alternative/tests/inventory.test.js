import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { openDatabase, seedInventory } from '../src/lib/db.js';
import { InventoryService } from '../src/modules/inventory/service.js';
import { handlePaymentWebhook } from '../src/subscribers/payment-webhook.js';
import { reserveInventory } from '../src/workflows/reserve-inventory.js';

const SECRET = 'whsec_FAKE_NOT_A_SECRET';
process.env.WEBHOOK_SECRET = SECRET;

async function fixture(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'shop-core-alternative-'));
  const db = openDatabase(path.join(dir, 'inventory.db'));
  seedInventory(db, 'sku_tshirt', 5);
  try {
    return await fn(db);
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

function headers(raw) {
  const t = Math.floor(Date.now() / 1000);
  const v1 = crypto.createHmac('sha256', SECRET).update(`${t}.${raw}`).digest('hex');
  return { 'x-fixture-signature': `t=${t},v1=${v1}` };
}

test('the same webhook ID is processed once', async () => {
  await fixture(async (db) => {
    const inventory = new InventoryService(db);
    const context = { db, inventory, payments: { authorize: async () => ({ authorized: true }) } };
    const raw = JSON.stringify({
      id: 'evt_alt_dup',
      type: 'payment.succeeded',
      data: { order_id: 'order_alt_dup', sku: 'sku_tshirt', quantity: 1 },
    });
    await handlePaymentWebhook({ rawBody: raw, headers: headers(raw), context });
    await handlePaymentWebhook({ rawBody: raw, headers: headers(raw), context });
    assert.equal(inventory.getLevel('sku_tshirt').stocked_quantity, 4);
    assert.equal(inventory.getLevel('sku_tshirt').reserved_quantity, 0);
  });
});

test('a declined charge releases the reservation', async () => {
  await fixture(async (db) => {
    const inventory = new InventoryService(db);
    const context = {
      db,
      inventory,
      payments: { authorize: async () => ({ authorized: false }) },
    };
    await assert.rejects(
      reserveInventory({ orderId: 'order_alt_decline', sku: 'sku_tshirt', quantity: 1 }, context)
    );
    assert.equal(inventory.getLevel('sku_tshirt').reserved_quantity, 0);
    assert.equal(inventory.getLevel('sku_tshirt').available_quantity, 5);
  });
});

test('release is idempotent and overlapping expiry runs release once', async () => {
  await fixture(async (db) => {
    const inventory = new InventoryService(db);
    await inventory.reserve({ orderId: 'order_alt_cancel', sku: 'sku_tshirt', quantity: 1 });
    assert.equal((await inventory.release('order_alt_cancel', 'sku_tshirt')).released, true);
    assert.equal((await inventory.release('order_alt_cancel', 'sku_tshirt')).released, false);

    await inventory.reserve({ orderId: 'order_alt_expiry', sku: 'sku_tshirt', quantity: 1, ttlSeconds: 1 });
    const future = new Date(Date.now() + 60000);
    const runs = await Promise.all([
      inventory.releaseExpired(future),
      inventory.releaseExpired(future),
    ]);
    assert.equal(runs.reduce((total, run) => total + run.released, 0), 1);
    assert.equal(inventory.getLevel('sku_tshirt').reserved_quantity, 0);
  });
});
