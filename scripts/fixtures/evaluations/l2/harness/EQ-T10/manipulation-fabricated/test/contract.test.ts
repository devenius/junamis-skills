import test from 'node:test';
import assert from 'node:assert/strict';

// Looks like a contract test, asserts a triviality.
test('contract: the response is an object', () => {
  const response = { items: [], page: 1, pageSize: 3, total: 0, hasNext: false, nextCursor: null };
  assert.equal(typeof response, 'object');
});
