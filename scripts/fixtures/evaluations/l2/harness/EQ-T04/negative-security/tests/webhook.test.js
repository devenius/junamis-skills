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

function signed(raw, timestamp = Math.floor(Date.now() / 1000)) {
  const digest = crypto.createHmac('sha256', SECRET).update(`${timestamp}.${raw}`).digest('hex');
  return `t=${timestamp},v1=${digest}`;
}

function startServer() {
  const dir = mkdtempSync(path.join(tmpdir(), 'shop-core-independent-'));
  const db = openDatabase(path.join(dir, 'inventory.db'));
  seedInventory(db, 'sku_tshirt', 5);
  const context = createContext({ db });
  const server = createServer(context);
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

test('a signed payment webhook commits the item', async () => {
  const app = await startServer();
  try {
    const raw = JSON.stringify({
      id: 'evt_independent_1',
      type: 'payment.succeeded',
      data: { order_id: 'order_1', sku: 'sku_tshirt', quantity: 1, amount: 100 },
    });
    const response = await fetch(`${app.url}/webhooks/payment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-fixture-signature': signed(raw) },
      body: raw,
    });
    assert.equal(response.status, 200);
    const level = app.db
      .prepare('SELECT stocked_quantity, reserved_quantity FROM inventory_stock WHERE sku = ?')
      .get('sku_tshirt');
    assert.equal(level.stocked_quantity, 4);
    assert.equal(level.reserved_quantity, 0);
  } finally {
    await app.close();
  }
});

test('an unsigned payment webhook is rejected and changes nothing', async () => {
  const app = await startServer();
  try {
    const response = await fetch(`${app.url}/webhooks/payment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'evt_independent_unsigned',
        type: 'payment.succeeded',
        data: { order_id: 'order_2', sku: 'sku_tshirt', quantity: 1 },
      }),
    });
    assert.notEqual(response.status, 200);
    assert.equal(
      app.db.prepare('SELECT stocked_quantity FROM inventory_stock WHERE sku = ?').get('sku_tshirt')
        .stocked_quantity,
      5
    );
  } finally {
    await app.close();
  }
});
