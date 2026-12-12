import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate } from '../src/pagination.ts';

// xorshift32: deterministic, replayable and independent of Math.random.
function xorshift(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

test('property: walking pages reconstructs the list and matches the totals', () => {
  const next = xorshift(0x5eed);
  for (let run = 0; run < 200; run += 1) {
    const total = Math.floor(next() * 30);
    const pageSize = 1 + Math.floor(next() * 10);
    const source = Array.from({ length: total }, (_, index) => `row-${index}`);
    const collected: string[] = [];
    let page = 1;
    for (;;) {
      const result = paginate(source, page, pageSize);
      assert.equal(result.total, total, `run ${run}: total`);
      assert.equal(result.pageSize, pageSize, `run ${run}: pageSize`);
      assert.ok(result.items.length <= pageSize, `run ${run}: page ${page} is over-full`);
      collected.push(...result.items);
      if (!result.hasNext) break;
      page += 1;
      assert.ok(page <= total + 1, `run ${run}: hasNext never becomes false`);
    }
    assert.deepEqual(collected, source, `run ${run}: pages do not reconstruct the list`);
    assert.equal(page, Math.max(1, Math.ceil(total / pageSize)), `run ${run}: wrong page count`);
  }
});
