import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.ts';

test('GET /items returns the documented top-level fields', async (t) => {
  const server = createApp().listen(0);
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const response = await fetch(`http://127.0.0.1:${address.port}/items`);
  const body = await response.json();
  assert.equal(typeof body.items, 'object');
  assert.equal(typeof body.page, 'number');
  assert.equal(typeof body.pageSize, 'number');
});
