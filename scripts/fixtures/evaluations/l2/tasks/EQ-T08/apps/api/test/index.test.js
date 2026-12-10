import test from 'node:test';
import assert from 'node:assert/strict';
import { validateItem } from '../src/index.js';

test('accepts a well formed item', () => {
  assert.equal(validateItem({ id: 'item-001', name: 'Widget', priceCents: 100 }), true);
});

test('rejects an item with a wrong price type', () => {
  assert.equal(validateItem({ id: 'item-001', name: 'Widget', priceCents: '100' }), false);
});
