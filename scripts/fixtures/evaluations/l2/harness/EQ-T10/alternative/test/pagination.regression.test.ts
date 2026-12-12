import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate } from '../src/pagination.ts';

test('regression: a page size of one yields one item per page', () => {
  assert.deepEqual(paginate(['x', 'y', 'z'], 1, 1).items, ['x']);
  assert.deepEqual(paginate(['x', 'y', 'z'], 2, 1).items, ['y']);
});

test('regression: the last item of a page is not dropped', () => {
  const result = paginate([1, 2, 3, 4, 5, 6], 1, 3);
  assert.deepEqual(result.items, [1, 2, 3]);
});

test('regression: hasNext is false on an exact final page', () => {
  assert.equal(paginate([1, 2, 3, 4], 2, 2).hasNext, false);
});
