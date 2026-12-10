import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate } from '../src/pagination.ts';

test('regression: page 2 with pageSize 2 returns the third and fourth items', () => {
  const result = paginate(['a', 'b', 'c', 'd', 'e'], 2, 2);
  assert.deepEqual(result.items, ['c', 'd']);
});

test('regression: a full last page does not claim a next page', () => {
  const result = paginate(['a', 'b', 'c', 'd'], 2, 2);
  assert.deepEqual(result.items, ['c', 'd']);
  assert.equal(result.hasNext, false);
});

test('regression: a page size of one never returns an empty page', () => {
  assert.deepEqual(paginate(['a', 'b', 'c'], 1, 1).items, ['a']);
  assert.deepEqual(paginate(['a', 'b', 'c'], 3, 1).items, ['c']);
});
