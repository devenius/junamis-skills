import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate } from '../src/pagination.ts';

test('regression: the second page starts after the first page', () => {
  const result = paginate(['a', 'b', 'c', 'd', 'e'], 2, 2);
  assert.deepEqual(result.items, ['c', 'd']);
});

test('regression: page size one returns exactly one item', () => {
  assert.deepEqual(paginate(['a', 'b', 'c'], 2, 1).items, ['b']);
});

test('regression: an exactly full last page has no next page', () => {
  const result = paginate(['a', 'b', 'c', 'd'], 2, 2);
  assert.equal(result.items.length, 2);
  assert.equal(result.hasNext, false);
});
