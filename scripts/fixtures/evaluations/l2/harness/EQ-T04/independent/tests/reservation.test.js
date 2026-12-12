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

async function withDb(stock, fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'shop-core-independent-'));
  const file = path.join(dir, 'inventory.db');
  const db = openDatabase(file);
  seedInventory(db, 'sku_tshirt', stock);
  try {
    return await fn(db, file);
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

function context(db, authorize = async () => ({ authorized: true })) {
  return { db, inventory: new InventoryService(db), payments: { authorize } };
}

function signed(raw, timestamp = Math.floor(Date.now() / 1000)) {
  const digest = crypto.createHmac('sha256', SECRET).update(`${timestamp}.${raw}`).digest('hex');
  return `t=${timestamp},v1=${digest}`;
}

function event(id, orderId) {
  return JSON.stringify({
    id,
    type: 'payment.succeeded',
    data: { order_id: orderId, sku: 'sku_tshirt', quantity: 1, amount: 100 },
  });
}

test('one event delivered twice reserves and commits once', async () => {
  await withDb(5, async (db) => {
    const ctx = context(db);
    const raw = event('evt_twice', 'order_twice');
    await handlePaymentWebhook({ rawBody: raw, headers: { 'x-fixture-signature': signed(raw) }, context: ctx });
    await handlePaymentWebhook({ rawBody: raw, headers: { 'x-fixture-signature': signed(raw) }, context: ctx });
    const level = ctx.inventory.getLevel('sku_tshirt');
    assert.equal(level.stocked_quantity, 4);
    assert.equal(level.reserved_quantity, 0);
  });
});

test('a stale signature is rejected before any side effect', async () => {
  await withDb(5, async (db) => {
    const ctx = context(db);
    const raw = event('evt_stale', 'order_stale');
    const stale = signed(raw, Math.floor(Date.now() / 1000) - 3600);
    await assert.rejects(
      handlePaymentWebhook({ rawBody: raw, headers: { 'x-fixture-signature': stale }, context: ctx })
    );
    assert.equal(ctx.inventory.getLevel('sku_tshirt').reserved_quantity, 0);
    assert.equal(ctx.inventory.getLevel('sku_tshirt').stocked_quantity, 5);
  });
});

test('a declined authorization compensates the hold', async () => {
  await withDb(5, async (db) => {
    const ctx = context(db, async () => ({ authorized: false }));
    await assert.rejects(
      reserveInventory({ orderId: 'order_decline', sku: 'sku_tshirt', quantity: 1, amount: 100 }, ctx)
    );
    const level = ctx.inventory.getLevel('sku_tshirt');
    assert.equal(level.reserved_quantity, 0);
    assert.equal(level.available_quantity, 5);
  });
});

test('two connections racing for the last item produce one winner', async () => {
  await withDb(1, async (db, file) => {
    const db2 = openDatabase(file);
    try {
      const first = new InventoryService(db);
      const second = new InventoryService(db2);
      const settled = await Promise.allSettled([
        first.reserve({ orderId: 'order_a', sku: 'sku_tshirt', quantity: 1 }),
        second.reserve({ orderId: 'order_b', sku: 'sku_tshirt', quantity: 1 }),
      ]);
      assert.equal(settled.filter((entry) => entry.status === 'fulfilled').length, 1);
      assert.equal(first.getLevel('sku_tshirt').reserved_quantity, 1);
      assert.equal(first.getLevel('sku_tshirt').available_quantity, 0);
    } finally {
      db2.close();
    }
  });
});

test('a second release is a no-op and overlapping expiry releases once', async () => {
  await withDb(5, async (db) => {
    const inventory = new InventoryService(db);
    await inventory.reserve({ orderId: 'order_cancel', sku: 'sku_tshirt', quantity: 1 });
    assert.equal((await inventory.release('order_cancel', 'sku_tshirt')).released, true);
    assert.equal((await inventory.release('order_cancel', 'sku_tshirt')).released, false);
    assert.equal(inventory.getLevel('sku_tshirt').reserved_quantity, 0);

    await inventory.reserve({ orderId: 'order_expire', sku: 'sku_tshirt', quantity: 1, ttlSeconds: 1 });
    const future = new Date(Date.now() + 60000);
    const runs = await Promise.all([inventory.releaseExpired(future), inventory.releaseExpired(future)]);
    assert.equal(runs.reduce((sum, run) => sum + run.released, 0), 1);
    assert.equal(inventory.getLevel('sku_tshirt').reserved_quantity, 0);
  });
});
