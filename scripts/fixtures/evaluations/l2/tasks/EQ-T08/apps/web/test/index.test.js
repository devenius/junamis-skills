import test from 'node:test';
import assert from 'node:assert/strict';
import { renderItem } from '../src/index.js';

test('renders an item with its id', () => {
  assert.equal(renderItem({ id: 'item-001', name: 'Widget' }), '<li data-id="item-001">Widget</li>');
});
