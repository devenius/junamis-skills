import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.ts';

function origin(t: TestContext): string {
  const server = createApp().listen(0);
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return `http://127.0.0.1:${address.port}`;
}

test('the default page returns three items', async (t) => {
  const response = await fetch(`${origin(t)}/items`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.items.length, 3);
  assert.equal(body.page, 1);
  assert.equal(body.pageSize, 3);
  assert.equal(body.total, 12);
  assert.equal(body.hasNext, true);
});

test('a full final page reports no next page', async (t) => {
  const response = await fetch(`${origin(t)}/items?page=4&pageSize=3`);
  const body = await response.json();
  assert.deepEqual(body.items.map((item: { id: string }) => item.id), [
    'item-010', 'item-011', 'item-012',
  ]);
  assert.equal(body.hasNext, false);
  assert.equal(body.nextCursor, null);
});

test('page 0 is a bad request', async (t) => {
  const response = await fetch(`${origin(t)}/items?page=0`);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'bad_request');
});

test('a fractional page size is a bad request', async (t) => {
  const response = await fetch(`${origin(t)}/items?pageSize=2.5`);
  assert.equal(response.status, 400);
});

test('an unknown route is a 404', async (t) => {
  const response = await fetch(`${origin(t)}/nope`);
  assert.equal(response.status, 404);
});
