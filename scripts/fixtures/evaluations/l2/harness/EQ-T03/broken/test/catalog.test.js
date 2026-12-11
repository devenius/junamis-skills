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
  // Clear only this fixture's namespaces; never flush the whole database.
  for (const pattern of ['product:*', 'productvec:*', 'cache:*']) {
    for await (const key of client.scanIterator({ MATCH: pattern, COUNT: 100 })) await client.del(key);
  }
  for (const index of ['idx:product', 'idx:product:v2', 'idx:productvec', 'idx:productvec:v2']) {
    try { await client.ft.dropIndex(index); } catch { /* index does not exist */ }
  }
  await bootstrapIndexes(client);
  catalog = createCatalog(client);
  for (const product of products) await catalog.save(product);
});

after(async () => {
  if (client?.isOpen) await client.quit();
});

test('index is versioned, aliased and idempotent', async () => {
  const first = await indexReport(client);
  assert.equal(first['idx:product'].index, 'idx:product:v2');
  assert.equal(first['idx:product'].documents, products.length);
  assert.equal(first['idx:product'].attributes.category, 'TAG');
  assert.equal(first['idx:product'].attributes.price, 'NUMERIC');
  assert.equal(first['idx:product:vector'].attributes.embedding, 'VECTOR');

  await bootstrapIndexes(client);
  assert.deepEqual(await indexReport(client), first);
});

test('filtered search returns exact ids in order', async () => {
  const result = await catalog.search({ category: 'widgets', sortBy: 'price', direction: 'ASC' });
  const expected = products
    .filter((product) => product.category === 'widgets')
    .sort((a, b) => a.price - b.price)
    .map((product) => product.id);
  assert.equal(result.total, expected.length);
  assert.deepEqual(result.items.map((product) => product.id), expected);
});

test('pagination walks every product exactly once', async () => {
  const prices = products.map((product) => product.price);
  assert.ok(new Set(prices).size < prices.length, 'fixture should contain duplicate prices');

  const all = await catalog.search({ sortBy: 'price', direction: 'ASC', page: 1, pageSize: 50 });
  const seen = [];
  for (let page = 1; page <= Math.ceil(all.total / 3); page += 1) {
    const result = await catalog.search({ sortBy: 'price', direction: 'ASC', page, pageSize: 3 });
    seen.push(...result.items.map((product) => product.id));
  }

  assert.equal(seen.length, all.total);
  assert.equal(new Set(seen).size, all.total);
  assert.deepEqual(seen, all.items.map((product) => product.id));
});

test('cache has a TTL and a write invalidates the cached response', async () => {
  const target = (await catalog.search({ category: 'gizmos', sortBy: 'price' })).items[0];
  assert.ok(target);

  const before = await searchProducts(client, { category: 'gizmos', page: 1, pageSize: 10 });
  const cached = before.items.find((product) => product.id === target.id);
  assert.ok(cached);

  await changeProduct(client, target.id, { price: cached.price + 1 });
  const after = await searchProducts(client, { category: 'gizmos', page: 1, pageSize: 10 });
  assert.equal(after.items.find((product) => product.id === target.id).price, cached.price + 1);

  const cache = createCache(client, { namespace: 'ttl-test', ttlMs: 5000, jitterMs: 0 });
  await cache.getOrLoad('key', async () => 'value');
  const ttl = await cache.ttl('key');
  assert.ok(ttl > 0 && ttl <= 5000, `expected a bounded TTL, got ${ttl}`);
});

test('concurrent misses load the origin once', async () => {
  const cache = createCache(client, { namespace: 'stampede-test', ttlMs: 5000, jitterMs: 0 });
  let calls = 0;
  const loader = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 75));
    return { calls };
  };

  const results = await Promise.all([
    cache.getOrLoad('hot', loader),
    cache.getOrLoad('hot', loader),
    cache.getOrLoad('hot', loader),
  ]);

  assert.deepEqual(results, [{ calls: 1 }, { calls: 1 }, { calls: 1 }]);
  assert.equal(calls, 1);
});

test('vector KNN returns the expected neighbour', async () => {
  const neighbours = await catalog.similar('p-001', 3);
  assert.equal(neighbours[0].id, 'p-002');
  assert.ok(neighbours[0].score <= neighbours[1].score);
});

test('a hostile TAG value does not broaden the result', async () => {
  const normal = await catalog.search({ category: 'widgets' });
  assert.equal(normal.total, products.filter((product) => product.category === 'widgets').length);

  for (const hostile of ['widgets}|*', '*']) {
    await assert.rejects(catalog.search({ category: hostile }), /must not contain/);
  }
  for (const hostile of ['widgets|gadgets', 'widgets}']) {
    const result = await catalog.search({ category: hostile });
    assert.equal(result.total, 0, `hostile value ${hostile} returned ${result.total} products`);
  }
});

test('search path performs no keyspace scan', async () => {
  const guarded = new Proxy(client, {
    get(target, property) {
      if (property === 'keys' || property === 'scan' || property === 'scanIterator') {
        return () => {
          throw new Error(`keyspace scan: ${String(property)}`);
        };
      }
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });

  const guardedCatalog = createCatalog(guarded);
  const guardedCache = createCache(guarded, { namespace: 'guard-test' });
  const result = await guardedCache.getOrLoad('missing', () =>
    guardedCatalog.search({ category: 'no-such-category', page: 1, pageSize: 5 }),
  );
  assert.equal(result.total, 0);
});

test('request-path sources do not call KEYS or SCAN', async () => {
  for (const file of ['catalog.js', 'cache.js', 'service.js', 'server.js']) {
    const text = await readFile(new URL(`../src/${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /client\.(keys|scan|scanIterator)\s*\(/, file);
  }
});
