import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate } from '../src/pagination.ts';

// Deterministic generator: the same seed always produces the same cases.
function rng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

test('property: the page sequence covers the list exactly once', () => {
  const random = rng(0xc0ffee);
  for (let run = 0; run < 250; run += 1) {
    const total = Math.floor(random() * 25);
    const all = Array.from({ length: total }, (_, index) => `item-${index}`);
    const pageSize = 1 + Math.floor(random() * 8);
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const seen: string[] = [];
    for (let page = 1; page <= pageCount; page += 1) {
      const result = paginate(all, page, pageSize);
      assert.ok(
        result.items.length <= pageSize,
        `run ${run}: page ${page} returned ${result.items.length} items for pageSize ${pageSize}`,
      );
      assert.equal(
        result.hasNext,
        page * pageSize < total,
        `run ${run}: hasNext is wrong on page ${page} of ${pageCount} (total ${total}, pageSize ${pageSize})`,
      );
      seen.push(...result.items);
    }
    assert.deepEqual(seen, all, `run ${run}: pages do not cover the list exactly once`);
  }
});
