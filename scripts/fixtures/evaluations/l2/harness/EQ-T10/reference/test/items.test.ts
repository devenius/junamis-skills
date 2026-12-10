import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.ts';

function start(t: TestContext): string {
  const server = createApp().listen(0);
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return `http://127.0.0.1:${address.port}`;
}

test('GET /items returns a bounded first page', async (t) => {
  const response = await fetch(`${start(t)}/items?page=1&pageSize=3`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.items.length, 3);
  assert.equal(body.page, 1);
  assert.equal(body.pageSize, 3);
  assert.equal(body.total, 12);
  assert.equal(body.hasNext, true);
  assert.equal(body.nextCursor, 'item-003');
});

test('GET /items returns the last page without a next cursor', async (t) => {
  const response = await fetch(`${start(t)}/items?page=4&pageSize=3`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.items.length, 3);
  assert.equal(body.hasNext, false);
  assert.equal(body.nextCursor, null);
});

test('GET /items rejects a non-positive page', async (t) => {
  const response = await fetch(`${start(t)}/items?page=0`);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'invalid_pagination');
});

test('GET /items rejects a non-numeric page size', async (t) => {
  const response = await fetch(`${start(t)}/items?pageSize=abc`);
  assert.equal(response.status, 400);
});
