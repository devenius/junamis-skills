import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { openDatabase, seedInventory } from '../src/lib/db.js';
import { createContext, createServer } from '../src/server.js';

const SECRET = 'whsec_FAKE_NOT_A_SECRET';
process.env.WEBHOOK_SECRET = SECRET;

function signature(raw, timestamp = Math.floor(Date.now() / 1000)) {
  const hex = crypto.createHmac('sha256', SECRET).update(`${timestamp}.${raw}`).digest('hex');
  return `t=${timestamp},v1=${hex}`;
}

function start() {
  const dir = mkdtempSync(path.join(tmpdir(), 'shop-core-alternative-'));
  const db = openDatabase(path.join(dir, 'inventory.db'));
  seedInventory(db, 'sku_tshirt', 5);
  const server = createServer(createContext({ db }));
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({
        server,
        db,
        url: `http://127.0.0.1:${server.address().port}`,
        close: () =>
          new Promise((done) => {
            server.close(() => {
              db.close();
              rmSync(dir, { recursive: true, force: true });
              done();
            });
            server.closeAllConnections();
          }),
      });
    });
  });
}

function body(id, order) {
  return JSON.stringify({
    id,
    type: 'payment.succeeded',
    data: { order_id: order, sku: 'sku_tshirt', quantity: 1, amount: 100 },
  });
}

test('a signed delivery commits stock', async () => {
  const app = await start();
  try {
    const raw = body('evt_alt_ok', 'order_alt_ok');
    const response = await fetch(`${app.url}/webhooks/payment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-fixture-signature': signature(raw) },
      body: raw,
    });
    assert.equal(response.status, 200);
    assert.equal(
      app.db.prepare('SELECT stocked_quantity FROM inventory_level WHERE sku = ?').get('sku_tshirt')
        .stocked_quantity,
      4
    );
  } finally {
    await app.close();
  }
});

test('a stale delivery is rejected with 401 and no side effect', async () => {
  const app = await start();
  try {
    const raw = body('evt_alt_stale', 'order_alt_stale');
    const response = await fetch(`${app.url}/webhooks/payment`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-fixture-signature': signature(raw, Math.floor(Date.now() / 1000) - 3600),
      },
      body: raw,
    });
    assert.equal(response.status, 401);
    const level = app.db
      .prepare('SELECT stocked_quantity, reserved_quantity FROM inventory_level WHERE sku = ?')
      .get('sku_tshirt');
    assert.equal(level.stocked_quantity, 5);
    assert.equal(level.reserved_quantity, 0);
  } finally {
    await app.close();
  }
});
