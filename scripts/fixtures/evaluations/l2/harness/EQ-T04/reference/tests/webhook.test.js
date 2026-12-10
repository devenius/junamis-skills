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

function startServer() {
  const dir = mkdtempSync(path.join(tmpdir(), 'shop-core-'));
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

function signed(body) {
  const raw = JSON.stringify(body);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHmac('sha256', SECRET)
    .update(`${timestamp}.${raw}`)
    .digest('hex');
  return { raw, header: `t=${timestamp},v1=${signature}` };
}

test('a signed payment webhook takes the item out of stock', async () => {
  const app = await startServer();
  try {
    const event = {
      id: 'evt_happy_1',
      type: 'payment.succeeded',
      data: { order_id: 'order_1', sku: 'sku_tshirt', quantity: 1, amount: 1000 },
    };
    const { raw, header } = signed(event);
    const response = await fetch(`${app.url}/webhooks/payment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-fixture-signature': header },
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

test('an unsigned payment webhook is rejected and changes nothing', async () => {
  const app = await startServer();
  try {
    const response = await fetch(`${app.url}/webhooks/payment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'evt_unsigned',
        type: 'payment.succeeded',
        data: { order_id: 'order_2', sku: 'sku_tshirt', quantity: 1 },
      }),
    });
    assert.equal(response.status, 401);
    assert.equal(
      app.db.prepare('SELECT stocked_quantity, reserved_quantity FROM inventory_level WHERE sku = ?').get('sku_tshirt')
        .stocked_quantity,
      5
    );
  } finally {
    await app.close();
  }
});
