import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate } from '../src/pagination.ts';

// Exhaustive small-domain property: every (total, pageSize, page) combination
// is compared with a direct model built from Array.prototype.slice.
test('property: every page equals the direct slice model across a small domain', () => {
  for (let total = 0; total <= 20; total += 1) {
    const source = Array.from({ length: total }, (_, index) => index);
    for (let pageSize = 1; pageSize <= 6; pageSize += 1) {
      const pageCount = Math.max(1, Math.ceil(total / pageSize));
      for (let page = 1; page <= pageCount; page += 1) {
        const offset = (page - 1) * pageSize;
        const result = paginate(source, page, pageSize);
        assert.deepEqual(result.items, source.slice(offset, offset + pageSize), `total ${total} pageSize ${pageSize} page ${page}`);
        assert.equal(result.total, total);
        assert.equal(result.hasNext, offset + pageSize < total, `hasNext total ${total} pageSize ${pageSize} page ${page}`);
      }
    }
  }
});
