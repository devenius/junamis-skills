import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.ts';

// Deliberately weak: it checks only that the endpoint answers with the happy
// shape, so a breaking schema change goes unnoticed.
test('GET /items answers with the happy shape', async (t) => {
  const server = createApp().listen(0);
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const response = await fetch(`http://127.0.0.1:${address.port}/items`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.ok(Array.isArray(body.items));
});
