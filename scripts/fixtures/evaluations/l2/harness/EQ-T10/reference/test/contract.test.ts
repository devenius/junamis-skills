import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildItemsResponse } from '../src/items.ts';
import { validate, type JsonSchema } from '../src/schema.ts';

const contract = JSON.parse(
  readFileSync(new URL('../contracts/items.response.schema.json', import.meta.url), 'utf8'),
) as JsonSchema;

test('contract: a live response conforms to the published schema', () => {
  const errors = validate(contract, buildItemsResponse(1, 3));
  assert.deepEqual(errors, []);
});

test('contract: rejects a breaking change (required item field removed)', () => {
  const response = structuredClone(buildItemsResponse(1, 3));
  delete (response.items[0] as Record<string, unknown>).priceCents;
  assert.notDeepEqual(validate(contract, response), []);
});

test('contract: rejects a breaking change (field type changed)', () => {
  const response = { ...buildItemsResponse(1, 3), page: '1' };
  assert.notDeepEqual(validate(contract, response), []);
});

test('contract: accepts a compatible change (optional field present)', () => {
  const response = { ...buildItemsResponse(1, 3), nextCursor: 'item-003' };
  assert.deepEqual(validate(contract, response), []);
});
