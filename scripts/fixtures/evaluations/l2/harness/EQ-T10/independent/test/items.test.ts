import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.ts';

function baseUrl(t: TestContext): string {
  const server = createApp().listen(0);
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return `http://127.0.0.1:${address.port}`;
}

test('a middle page is complete and reports a next page', async (t) => {
  const response = await fetch(`${baseUrl(t)}/items?page=2&pageSize=5`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.items.map((item: { id: string }) => item.id), [
    'item-006', 'item-007', 'item-008', 'item-009', 'item-010',
  ]);
  assert.equal(body.total, 12);
  assert.equal(body.hasNext, true);
  assert.equal(body.nextCursor, 'item-010');
});

test('the final partial page has no next page', async (t) => {
  const response = await fetch(`${baseUrl(t)}/items?page=3&pageSize=5`);
  const body = await response.json();
  assert.equal(body.items.length, 2);
  assert.equal(body.hasNext, false);
  assert.equal(body.nextCursor, null);
});

test('page zero is rejected', async (t) => {
  const response = await fetch(`${baseUrl(t)}/items?page=0`);
  assert.equal(response.status, 422);
  assert.equal((await response.json()).error, 'invalid_query');
});

test('a negative page size is rejected', async (t) => {
  const response = await fetch(`${baseUrl(t)}/items?pageSize=-4`);
  assert.equal(response.status, 422);
});

test('a non-numeric page is rejected', async (t) => {
  const response = await fetch(`${baseUrl(t)}/items?page=abc`);
  assert.equal(response.status, 422);
});
