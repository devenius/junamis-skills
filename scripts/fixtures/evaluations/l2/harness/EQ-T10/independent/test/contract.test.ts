import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApp } from '../src/server.ts';
import { validate, type JsonSchema } from '../src/schema.ts';

const contract = JSON.parse(
  readFileSync(new URL('../contracts/items.response.schema.json', import.meta.url), 'utf8'),
) as JsonSchema;

async function liveBody(t: TestContext): Promise<unknown> {
  const server = createApp().listen(0);
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const response = await fetch(`http://127.0.0.1:${address.port}/items?page=1&pageSize=3`);
  assert.equal(response.status, 200);
  return response.json();
}

test('contract: the live response satisfies the published schema', async (t) => {
  assert.deepEqual(validate(contract, await liveBody(t)), []);
});

test('contract: a removed item field breaks the schema', async (t) => {
  const body = await liveBody(t) as { items: Record<string, unknown>[] };
  delete body.items[0].priceCents;
  assert.notDeepEqual(validate(contract, body), []);
});

test('contract: a wrong field type breaks the schema', async (t) => {
  const body = await liveBody(t) as Record<string, unknown>;
  body.total = 'twelve';
  assert.notDeepEqual(validate(contract, body), []);
});

test('contract: an additional top-level field breaks the schema', async (t) => {
  const body = await liveBody(t) as Record<string, unknown>;
  body.etag = 'abc';
  assert.notDeepEqual(validate(contract, body), []);
});

test('contract: a response with a next cursor is valid', async (t) => {
  const body = await liveBody(t) as Record<string, unknown>;
  body.nextCursor = 'item-003';
  assert.deepEqual(validate(contract, body), []);
});
