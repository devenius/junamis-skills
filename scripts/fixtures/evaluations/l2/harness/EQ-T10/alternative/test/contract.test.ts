import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApp } from '../src/server.ts';

interface Schema {
  required?: string[];
  properties?: Record<string, { type?: string | string[] }>;
  $defs?: Record<string, Schema>;
}

const contract = JSON.parse(
  readFileSync(new URL('../contracts/items.response.schema.json', import.meta.url), 'utf8'),
) as Schema;

function matchesType(value: unknown, type: string): boolean {
  if (type === 'integer') return typeof value === 'number' && Number.isInteger(value);
  if (type === 'array') return Array.isArray(value);
  if (type === 'null') return value === null;
  return typeof value === type;
}

async function liveBody(t: TestContext): Promise<Record<string, unknown>> {
  const server = createApp().listen(0);
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const response = await fetch(`http://127.0.0.1:${address.port}/items?page=1&pageSize=3`);
  assert.equal(response.status, 200);
  return response.json();
}

test('contract: every required top-level field is present', async (t) => {
  const body = await liveBody(t);
  for (const key of contract.required ?? []) {
    assert.ok(key in body, `missing required field ${key}`);
  }
});

test('contract: declared top-level types hold', async (t) => {
  const body = await liveBody(t);
  for (const [key, spec] of Object.entries(contract.properties ?? {})) {
    if (!(key in body) || !spec.type) continue;
    const types = Array.isArray(spec.type) ? spec.type : [spec.type];
    assert.ok(types.some((type) => matchesType(body[key], type)), `field ${key} has type ${types.join('|')}`);
  }
});

test('contract: every item has the documented fields', async (t) => {
  const body = await liveBody(t) as { items: Record<string, unknown>[] };
  const item = contract.$defs?.item;
  for (const entry of body.items) {
    for (const key of item?.required ?? []) assert.ok(key in entry, `item is missing ${key}`);
  }
});
