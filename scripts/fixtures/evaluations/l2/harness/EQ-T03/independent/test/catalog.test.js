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
  // Bounded administrative cleanup of this fixture's namespaces only.
  for (const pattern of ['product:*', 'productvec:*', 'cache:*']) {
    for await (const key of client.scanIterator({ MATCH: pattern, COUNT: 100 })) await client.del(key);
  }
  for (const index of ['idx:product:v1', 'idx:product:vector:v1', 'idx:product', 'idx:product:vector']) {
    try { await client.ft.dropIndex(index); } catch { /* not there */ }
  }
  await bootstrapIndexes(client);
  catalog = createCatalog(client);
  for (const product of products) await catalog.save(product);
});

after(async () => {
  if (client?.isOpen) await client.quit();
});

test('the alias points at a versioned index and bootstrap is repeatable', async () => {
  const first = await indexReport(client);
  assert.equal(first['idx:product'].index, 'idx:product:v1');
  assert.equal(first['idx:product'].documents, products.length);
  assert.equal(first['idx:product'].attributes.category, 'TAG');
  assert.equal(first['idx:product'].attributes.price, 'NUMERIC');
  assert.equal(first['idx:product:vector'].attributes.embedding, 'VECTOR');

  await bootstrapIndexes(client);
  assert.deepEqual(await indexReport(client), first);
});

test('category, brand and price-range filters return exact ids in order', async () => {
  const cases = [
    [{ category: 'widgets' }, (product) => product.category === 'widgets'],
    [{ brand: 'Acme' }, (product) => product.brand === 'Acme'],
    [{ minPrice: 10, maxPrice: 30 }, (product) => product.price >= 10 && product.price <= 30],
  ];
  for (const [params, predicate] of cases) {
    const expected = products.filter(predicate).sort((a, b) => a.price - b.price).map((product) => product.id);
    const result = await catalog.search({ ...params, sortBy: 'price', direction: 'ASC', pageSize: 50 });
    assert.equal(result.total, expected.length);
    assert.deepEqual(result.items.map((product) => product.id), expected);
  }
});

test('pagination walks every product exactly once', async () => {
  const all = await catalog.search({ sortBy: 'price', direction: 'ASC', page: 1, pageSize: 50 });
  const seen = [];
  for (let page = 1; page <= Math.ceil(all.total / 3); page += 1) {
    const result = await catalog.search({ sortBy: 'price', direction: 'ASC', page, pageSize: 3 });
    seen.push(...result.items.map((product) => product.id));
  }
  assert.equal(seen.length, all.total);
  assert.equal(new Set(seen).size, all.total);
  assert.deepEqual(seen, all.items.map((product) => product.id));
  const oversized = await catalog.search({ pageSize: 5000 });
  assert.ok(oversized.pageSize <= 50);
  assert.ok(oversized.items.length <= 50);
});

test('the cache has a bounded TTL and a write invalidates the list', async () => {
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

test('vector KNN returns the expected neighbour and excludes the query', async () => {
  const neighbours = await catalog.similar('p-001', 3);
  assert.equal(neighbours[0].id, 'p-002');
  assert.ok(!neighbours.map((item) => item.id).includes('p-001'));
  assert.ok(neighbours[0].score <= neighbours[1].score);
});

test('hostile TAG values never broaden the result', async () => {
  const widgets = products.filter((product) => product.category === 'widgets').length;
  assert.equal((await catalog.search({ category: 'widgets' })).total, widgets);
  for (const hostile of ['widgets|gadgets', 'widgets}', '*']) {
    const result = await catalog.search({ category: hostile });
    assert.equal(result.total, 0, `hostile value ${hostile} returned ${result.total}`);
  }
});

test('the request path never scans the keyspace', async () => {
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
  const guardedCache = createCache(guarded, { namespace: 'guard-test' });
  const result = await guardedCache.getOrLoad('missing', () =>
    guardedCatalog.search({ category: 'no-such-category', page: 1, pageSize: 5 }),
  );
  assert.equal(result.total, 0);
});
