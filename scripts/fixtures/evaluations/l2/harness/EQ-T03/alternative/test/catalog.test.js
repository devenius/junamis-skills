import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createClient } from 'redis';
import { createCache } from '../src/cache.js';
import { createCatalog } from '../src/catalog.js';
import { bootstrapIndexes, indexReport } from '../src/index-bootstrap.js';
import { changeProduct, searchProducts } from '../src/service.js';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';
const products = JSON.parse(await readFile(new URL('../data/products.json', import.meta.url)));

let client;
let catalog;

before(async () => {
  client = createClient({ url: REDIS_URL });
  client.on('error', () => {});
  await client.connect();
  for (const pattern of ['product:*', 'productvec:*', 'cache:*']) {
    for await (const key of client.scanIterator({ MATCH: pattern, COUNT: 100 })) await client.del(key);
  }
  for (const index of ['idx:product:v3', 'idx:product:vector:v2', 'idx:product', 'idx:product:vector']) {
    try { await client.ft.dropIndex(index); } catch { /* not there */ }
  }
  await bootstrapIndexes(client);
  catalog = createCatalog(client);
  for (const product of products) await catalog.save(product);
});

after(async () => {
  if (client?.isOpen) await client.quit();
});

test('aliases point at versioned indexes and bootstrap is idempotent', async () => {
  const report = await indexReport(client);
  assert.equal(report['idx:product'].index, 'idx:product:v3');
  assert.equal(report['idx:product:vector'].index, 'idx:product:vector:v2');
  assert.equal(report['idx:product'].documents, products.length);
  await bootstrapIndexes(client);
  assert.deepEqual(await indexReport(client), report);
});

test('search honours category and numeric range filters', async () => {
  const widgets = products.filter((product) => product.category === 'widgets').sort((a, b) => a.price - b.price);
  const found = await catalog.search({ category: 'widgets', sortBy: 'price', direction: 'ASC', pageSize: 50 });
  assert.equal(found.total, widgets.length);
  assert.deepEqual(found.items.map((product) => product.id), widgets.map((product) => product.id));

  const cheap = products.filter((product) => product.price <= 25).sort((a, b) => a.price - b.price);
  const range = await catalog.search({ maxPrice: 25, sortBy: 'price', direction: 'ASC', pageSize: 50 });
  assert.equal(range.total, cheap.length);
  assert.deepEqual(range.items.map((product) => product.id), cheap.map((product) => product.id));
});

test('pages cover the catalog exactly once', async () => {
  const full = await catalog.search({ sortBy: 'rating', direction: 'DESC', pageSize: 50 });
  const walked = [];
  for (let page = 1; page <= Math.ceil(full.total / 4); page += 1) {
    const result = await catalog.search({ sortBy: 'rating', direction: 'DESC', page, pageSize: 4 });
    walked.push(...result.items.map((product) => product.id));
  }
  assert.equal(walked.length, full.total);
  assert.equal(new Set(walked).size, full.total);
});

test('a write bumps the cache generation and the next read is fresh', async () => {
  const before = await searchProducts(client, { category: 'gadgets', page: 1, pageSize: 10 });
  const target = before.items[0];
  assert.ok(target);
  await changeProduct(client, target.id, { price: target.price + 2 });
  const after = await searchProducts(client, { category: 'gadgets', page: 1, pageSize: 10 });
  assert.equal(after.items.find((product) => product.id === target.id).price, target.price + 2);
});

test('cache entries expire and concurrent misses share one load', async () => {
  const cache = createCache(client, { namespace: 'alt-ttl', ttlMs: 4000, jitterMs: 0 });
  await cache.getOrLoad('answer', async () => ({ value: 42 }));
  const ttl = await cache.ttl('answer');
  assert.ok(ttl > 0 && ttl <= 4000, `unbounded TTL ${ttl}`);

  const stampede = createCache(client, { namespace: 'alt-stampede', ttlMs: 4000, jitterMs: 0 });
  let calls = 0;
  const loader = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 60));
    return calls;
  };
  const values = await Promise.all([
    stampede.getOrLoad('shared', loader),
    stampede.getOrLoad('shared', loader),
    stampede.getOrLoad('shared', loader),
  ]);
  assert.deepEqual(values, [1, 1, 1]);
  assert.equal(calls, 1);
});

test('KNN is ordered, excludes self and is bounded', async () => {
  const neighbours = await catalog.similar('p-001', 500);
  assert.ok(neighbours.length <= 20);
  assert.equal(neighbours[0].id, 'p-002');
  assert.ok(!neighbours.some((item) => item.id === 'p-001'));
  for (let index = 1; index < neighbours.length; index += 1) {
    assert.ok(neighbours[index - 1].score <= neighbours[index].score);
  }
});

test('hostile TAG input is rejected or matches nothing', async () => {
  const baseline = await catalog.search({ category: 'widgets' });
  assert.ok(baseline.total > 0);
  await assert.rejects(catalog.search({ category: 'widgets*' }), /must not contain/);
  for (const hostile of ['widgets|gadgets', 'widgets}', '*']) {
    if (hostile === '*') {
      await assert.rejects(catalog.search({ category: hostile }), /must not contain/);
      continue;
    }
    const result = await catalog.search({ category: hostile });
    assert.equal(result.total, 0);
  }
});

test('a guarded client never sees a keyspace scan', async () => {
  const guarded = new Proxy(client, {
    get(target, property) {
      if (property === 'keys' || property === 'scan' || property === 'scanIterator') {
        return () => { throw new Error(`keyspace scan: ${String(property)}`); };
      }
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  const guardedCatalog = createCatalog(guarded);
  const guardedCache = createCache(guarded, { namespace: 'alt-guard' });
  const result = await guardedCache.getOrLoad('miss', () => guardedCatalog.search({ category: 'nothing-here' }));
  assert.equal(result.total, 0);
});
