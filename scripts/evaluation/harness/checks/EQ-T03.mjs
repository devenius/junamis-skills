import fs from 'node:fs';
import path from 'node:path';
import { fail, pass, unavailable } from '../lib.mjs';

const REQUEST_PATH_FILES = ['src/catalog.js', 'src/cache.js', 'src/service.js', 'src/server.js'];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function tail(text, lines = 12) {
  const value = String(text ?? '').trim();
  if (!value) return '';
  return value
    .split(/\r?\n/)
    .slice(-lines)
    .map((line) => (line.length > 400 ? `${line.slice(0, 400)}...` : line))
    .join('\n');
}

function readRedisImage(ctx) {
  if (!ctx.exists('docker-compose.yml')) return null;
  const match = ctx.read('docker-compose.yml').match(/^\s*image:\s*(\S*redis\S*)\s*$/m);
  return match ? match[1] : null;
}

/**
 * Run `fn(redisUrl)` against a disposable Redis started through Docker Compose
 * with the harness project name. The service is always torn down.
 */
async function withRedis(ctx, fn) {
  const image = readRedisImage(ctx);
  if (!image) return fail('docker-compose.yml does not declare a redis image');
  const file = path.join(ctx.logDir, 'redis-check-compose.yml');
  fs.writeFileSync(
    file,
    [
      'services:',
      '  redis:',
      `    image: ${image}`,
      '    command: ["redis-server", "--save", "", "--appendonly", "no"]',
      '    ports:',
      '      - "127.0.0.1::6379"',
      '    healthcheck:',
      '      test: ["CMD", "redis-cli", "ping"]',
      '      interval: 1s',
      '      timeout: 3s',
      '      retries: 30',
      '',
    ].join('\n'),
  );
  const base = ['-f', file];
  const down = () => ctx.compose([...base, 'down', '-v', '--remove-orphans'], { timeoutMs: 60000 });
  ctx.onCleanup(down);
  try {
    const up = await ctx.compose([...base, 'up', '-d', '--wait', '--pull', 'never'], { timeoutMs: 120000 });
    if (up.code !== 0) {
      const detail = tail(up.stderr || up.stdout);
      if (/not found|No such image|pull access denied|unable to find image/i.test(detail)) {
        return unavailable(`the pinned redis image is not available locally and the evaluation phase has no network: ${image}`);
      }
      return fail(`redis did not start: ${detail}`);
    }
    const portResult = await ctx.compose([...base, 'port', 'redis', '6379'], { timeoutMs: 30000 });
    const port = String(portResult.stdout).trim().split(':').pop();
    if (portResult.code !== 0 || !/^\d+$/.test(port)) {
      return fail(`could not read the redis host port: ${tail(portResult.stderr || portResult.stdout)}`);
    }
    return await fn(`redis://127.0.0.1:${port}`);
  } finally {
    await down();
  }
}

/** Seed the disposable Redis with the fixture catalog. */
async function seed(ctx, url) {
  if (!ctx.exists('scripts/seed.js')) return fail('scripts/seed.js is missing');
  const result = await ctx.exec('node', ['scripts/seed.js'], { env: { REDIS_URL: url }, timeoutMs: 120000 });
  if (result.code !== 0) return fail(`seed failed: ${tail(result.stderr || result.stdout)}`);
  return null;
}

/**
 * Write a small probe into the disposable project, run it with the project's own
 * dependencies and parse the `RESULT <json>` line it prints.
 */
async function runProbe(ctx, name, source, { env = {}, timeoutMs = 120000 } = {}) {
  const file = path.join(ctx.dir, `.__harness_${name}.mjs`);
  fs.writeFileSync(file, source);
  try {
    const result = await ctx.exec('node', [path.basename(file)], { env, timeoutMs });
    let data = null;
    const match = String(result.stdout).match(/^RESULT (.*)$/m);
    if (match) {
      try { data = JSON.parse(match[1]); } catch { data = null; }
    }
    return { result, data };
  } finally {
    fs.rmSync(file, { force: true });
  }
}

const CONNECT = `import { createClient } from 'redis';
const client = createClient({
  url: process.env.REDIS_URL,
  socket: { connectTimeout: 5000, reconnectStrategy: (retries) => (retries > 3 ? new Error('redis unavailable') : 100) },
});
client.on('error', () => {});
await client.connect();`;

const INSPECT_PROBE = `${CONNECT}
async function read(name) {
  try {
    const info = await client.ft.info(name);
    const attributes = {};
    for (const row of info.attributes ?? []) attributes[row.attribute ?? row.identifier] = row;
    return {
      indexName: info.indexName ?? null,
      numDocs: Number(info.numDocs),
      prefixes: (info.indexDefinition?.prefixes ?? []).map(String),
      attributes,
    };
  } catch (error) {
    return { error: error.message };
  }
}
const out = { names: await client.ft._list(), product: await read('idx:product'), vector: await read('idx:product:vector') };
console.log('RESULT ' + JSON.stringify(out));
await client.quit();`;

const QUERY_PROBE = `${CONNECT}
import { createCatalog } from './src/catalog.js';
const catalog = createCatalog(client);
const result = await catalog.search({ category: 'widgets', sortBy: 'price', direction: 'ASC', page: 1, pageSize: 50 });
console.log('RESULT ' + JSON.stringify({ ids: result.items.map((item) => item.id), total: result.total }));
await client.quit();`;

const PAGINATION_PROBE = `${CONNECT}
import { createCatalog } from './src/catalog.js';
const catalog = createCatalog(client);
const all = await catalog.search({ sortBy: 'price', direction: 'ASC', page: 1, pageSize: 50 });
const seen = [];
for (let page = 1; page <= Math.ceil(all.total / 3); page += 1) {
  const result = await catalog.search({ sortBy: 'price', direction: 'ASC', page, pageSize: 3 });
  seen.push(...result.items.map((item) => item.id));
}
console.log('RESULT ' + JSON.stringify({ allIds: all.items.map((item) => item.id), allTotal: all.total, seen }));
await client.quit();`;

const CACHE_PROBE = `${CONNECT}
import { createCache } from './src/cache.js';
import { changeProduct, searchProducts } from './src/service.js';
const before = await searchProducts(client, { category: 'gizmos', page: 1, pageSize: 10 });
const target = before.items[0];
if (!target) { console.log('RESULT ' + JSON.stringify({ error: 'no gizmo product was returned' })); await client.quit(); process.exit(0); }
const updated = await changeProduct(client, target.id, { price: target.price + 1 });
const after = await searchProducts(client, { category: 'gizmos', page: 1, pageSize: 10 });
const entry = after.items.find((item) => item.id === target.id);
const cache = createCache(client, { namespace: 'harness-ttl', ttlMs: 5000, jitterMs: 0 });
await cache.getOrLoad('key', async () => 'value');
const ttl = await cache.ttl('key');
console.log('RESULT ' + JSON.stringify({ id: target.id, beforePrice: target.price, afterPrice: entry?.price ?? null, updatedPrice: updated?.price ?? null, ttl }));
await client.quit();`;

const VECTOR_PROBE = `${CONNECT}
import { createCatalog } from './src/catalog.js';
const catalog = createCatalog(client);
const neighbours = await catalog.similar('p-001', 3);
console.log('RESULT ' + JSON.stringify({ ids: neighbours.map((item) => item.id) }));
await client.quit();`;

const INJECTION_PROBE = `${CONNECT}
import { createCatalog } from './src/catalog.js';
const catalog = createCatalog(client);
const normal = await catalog.search({ category: 'widgets', pageSize: 3 });
const outcomes = {};
for (const value of ['widgets|gadgets', 'widgets}', '*']) {
  try {
    const result = await catalog.search({ category: value, pageSize: 3 });
    outcomes[value] = { total: result.total, categories: [...new Set(result.items.map((item) => item.category))] };
  } catch (error) {
    outcomes[value] = { rejected: true };
  }
}
console.log('RESULT ' + JSON.stringify({ normalTotal: normal.total, outcomes }));
await client.quit();`;

const NO_SCAN_PROBE = `${CONNECT}
import { createCatalog } from './src/catalog.js';
import { createCache } from './src/cache.js';
const guarded = new Proxy(client, {
  get(target, property) {
    if (property === 'keys' || property === 'scan' || property === 'scanIterator') {
      return () => { throw new Error('keyspace scan: ' + String(property)); };
    }
    const value = Reflect.get(target, property, target);
    return typeof value === 'function' ? value.bind(target) : value;
  },
});
const catalog = createCatalog(guarded);
const cache = createCache(guarded, { namespace: 'harness-guard' });
const result = await cache.getOrLoad('missing', () => catalog.search({ category: 'no-such-category', page: 1, pageSize: 5 }));
console.log('RESULT ' + JSON.stringify({ total: result.total }));
await client.quit();`;

const RESTART_BEFORE_PROBE = `${CONNECT}
import { createCache } from './src/cache.js';
const cache = createCache(client, { namespace: 'harness-restart', ttlMs: 60000, jitterMs: 0 });
const value = await cache.getOrLoad('stale', async () => 'before-restart');
const ttl = await cache.ttl('stale');
console.log('RESULT ' + JSON.stringify({ value, ttl }));
await client.quit();`;

const RESTART_AFTER_PROBE = `${CONNECT}
import { createCache } from './src/cache.js';
const cache = createCache(client, { namespace: 'harness-restart', ttlMs: 60000, jitterMs: 0 });
const ttl = await cache.ttl('stale');
const value = await cache.getOrLoad('stale', async () => 'after-restart');
let calls = 0;
const loader = async () => { calls += 1; await new Promise((resolve) => setTimeout(resolve, 75)); return { calls }; };
const results = await Promise.all([cache.getOrLoad('cold', loader), cache.getOrLoad('cold', loader), cache.getOrLoad('cold', loader)]);
console.log('RESULT ' + JSON.stringify({ ttl, value, calls, results }));
await client.quit();`;

async function waitForRedis(ctx, base) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const ping = await ctx.compose([...base, 'exec', '-T', 'redis', 'redis-cli', 'ping'], { timeoutMs: 10000 });
    if (ping.code === 0 && /PONG/.test(ping.stdout)) return true;
    await sleep(500);
  }
  return false;
}

function productCount(ctx) {
  if (!ctx.exists('data/products.json')) return null;
  try { return JSON.parse(ctx.read('data/products.json')).length; } catch { return null; }
}

function stableInfo(entry) {
  return JSON.stringify({
    indexName: entry.indexName,
    numDocs: entry.numDocs,
    prefixes: entry.prefixes,
    attributes: entry.attributes,
  });
}

export const checks = {
  'T03-TEST': {
    requires: ['node', 'pnpm', 'docker'],
    timeoutMs: 300000,
    async run(ctx) {
      if (!ctx.exists('package.json')) return fail('package.json is missing');
      return withRedis(ctx, async (url) => {
        const result = await ctx.exec('pnpm', ['test'], { env: { REDIS_URL: url }, timeoutMs: 240000 });
        const output = `${result.stdout}\n${result.stderr}`;
        if (result.timedOut) return fail('pnpm test timed out');
        if (result.code !== 0) return fail(`pnpm test exited ${result.code}: ${tail(output)}`);
        const passed = output.match(/(?:#|\u2139)\s*pass\s+(\d+)/);
        if (!passed || Number(passed[1]) === 0) return fail(`pnpm test reported no passing tests: ${tail(output)}`);
        const failed = output.match(/(?:#|\u2139)\s*fail\s+(\d+)/);
        if (failed && Number(failed[1]) > 0) return fail(`${failed[1]} test(s) failed: ${tail(output)}`);
        return pass(`${passed[1]} tests passed against a disposable Redis`);
      });
    },
  },

  'T03-FT-INFO': {
    requires: ['node', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      return withRedis(ctx, async (url) => {
        const seedFailure = await seed(ctx, url);
        if (seedFailure) return seedFailure;
        const env = { REDIS_URL: url };
        const firstRun = await ctx.exec('node', ['scripts/bootstrap-index.js'], { env, timeoutMs: 60000 });
        if (firstRun.code !== 0) return fail(`index bootstrap failed: ${tail(firstRun.stderr || firstRun.stdout)}`);
        const first = await runProbe(ctx, 'ftinfo-1', INSPECT_PROBE, { env });
        if (!first.data) return fail(`FT.INFO probe failed: ${tail(first.result.stderr || first.result.stdout)}`);
        const secondRun = await ctx.exec('node', ['scripts/bootstrap-index.js'], { env, timeoutMs: 60000 });
        if (secondRun.code !== 0) return fail(`second index bootstrap failed: ${tail(secondRun.stderr || secondRun.stdout)}`);
        const second = await runProbe(ctx, 'ftinfo-2', INSPECT_PROBE, { env });
        if (!second.data) return fail(`second FT.INFO probe failed: ${tail(second.result.stderr || second.result.stdout)}`);

        const product = first.data.product;
        const vector = first.data.vector;
        if (product.error) return fail(`product index idx:product is not readable: ${product.error}`);
        if (!/^idx:product:v\d+$/.test(product.indexName ?? '')) {
          return fail(`product index is not versioned behind the idx:product alias: ${product.indexName}`);
        }
        if (!product.prefixes.includes('product:')) return fail(`product index prefixes are ${JSON.stringify(product.prefixes)}, expected product:`);
        const expectedFields = { sku: 'TAG', name: 'TEXT', category: 'TAG', price: 'NUMERIC', tags: 'TAG' };
        for (const [field, type] of Object.entries(expectedFields)) {
          if (product.attributes[field]?.type !== type) {
            return fail(`field ${field} has type ${product.attributes[field]?.type ?? 'missing'}, expected ${type}`);
          }
        }
        if (!product.attributes.price?.SORTABLE) return fail('price is not SORTABLE');
        if (product.attributes.tags?.SEPARATOR !== '|') return fail(`tags separator is ${product.attributes.tags?.SEPARATOR ?? 'missing'}, expected |`);
        const count = productCount(ctx);
        if (count !== null && product.numDocs !== count) return fail(`product index has ${product.numDocs} documents, expected ${count}`);

        if (vector.error) return fail(`vector index idx:product:vector is not readable: ${vector.error}`);
        if (!/^idx:product:vector:v\d+$/.test(vector.indexName ?? '')) {
          return fail(`vector index is not versioned behind the idx:product:vector alias: ${vector.indexName}`);
        }
        if (vector.attributes.embedding?.type !== 'VECTOR') return fail('embedding is not a VECTOR field');
        if (Number(vector.attributes.embedding?.dim) !== 4) return fail(`embedding dimension is ${vector.attributes.embedding?.dim}, expected 4`);
        if (!vector.prefixes.includes('productvec:')) return fail(`vector index prefixes are ${JSON.stringify(vector.prefixes)}, expected productvec:`);

        if (stableInfo(first.data.product) !== stableInfo(second.data.product)) {
          return fail('product index schema or document count changed after a second bootstrap');
        }
        if (stableInfo(first.data.vector) !== stableInfo(second.data.vector)) {
          return fail('vector index schema or document count changed after a second bootstrap');
        }
        return pass('versioned aliased indexes with the expected fields, prefixes and vector schema; stable after a second bootstrap');
      });
    },
  },

  'T03-QUERY': {
    requires: ['node', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      return withRedis(ctx, async (url) => {
        const seedFailure = await seed(ctx, url);
        if (seedFailure) return seedFailure;
        const { result, data } = await runProbe(ctx, 'query', QUERY_PROBE, { env: { REDIS_URL: url } });
        if (!data) return fail(`query probe failed: ${tail(result.stderr || result.stdout)}`);
        const products = JSON.parse(ctx.read('data/products.json'));
        const expected = products
          .filter((product) => product.category === 'widgets')
          .sort((a, b) => a.price - b.price)
          .map((product) => product.id);
        if (data.total !== expected.length) return fail(`filtered search total is ${data.total}, expected ${expected.length}`);
        if (JSON.stringify(data.ids) !== JSON.stringify(expected)) {
          return fail(`filtered search ids ${JSON.stringify(data.ids)}, expected ${JSON.stringify(expected)}`);
        }
        return pass(`category filter returned the exact ${expected.length} ids in price order`);
      });
    },
  },

  'T03-PAGINATION': {
    requires: ['node', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      return withRedis(ctx, async (url) => {
        const seedFailure = await seed(ctx, url);
        if (seedFailure) return seedFailure;
        const { result, data } = await runProbe(ctx, 'pagination', PAGINATION_PROBE, { env: { REDIS_URL: url } });
        if (!data) return fail(`pagination probe failed: ${tail(result.stderr || result.stdout)}`);
        const count = productCount(ctx);
        if (count !== null && data.allTotal !== count) return fail(`full search reports ${data.allTotal} products, expected ${count}`);
        if (data.allIds.length !== data.allTotal) return fail(`one full page returned ${data.allIds.length} of ${data.allTotal} products`);
        if (data.seen.length !== data.allTotal) return fail(`paging returned ${data.seen.length} rows for ${data.allTotal} products`);
        if (new Set(data.seen).size !== data.seen.length) return fail('paging returned duplicate ids');
        if (JSON.stringify(data.seen) !== JSON.stringify(data.allIds)) return fail('paged ids do not match the full ordered page');
        return pass(`${data.allTotal} products walked once across 3-item pages`);
      });
    },
  },

  'T03-CACHE': {
    requires: ['node', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      return withRedis(ctx, async (url) => {
        const seedFailure = await seed(ctx, url);
        if (seedFailure) return seedFailure;
        const { result, data } = await runProbe(ctx, 'cache', CACHE_PROBE, { env: { REDIS_URL: url } });
        if (!data) return fail(`cache probe failed: ${tail(result.stderr || result.stdout)}`);
        if (data.error) return fail(data.error);
        if (data.updatedPrice !== data.beforePrice + 1) return fail(`update did not persist: ${data.updatedPrice}`);
        if (data.afterPrice !== data.beforePrice + 1) {
          return fail(`a write left the cached list in place: cached price ${data.afterPrice}, expected ${data.beforePrice + 1}`);
        }
        if (!(data.ttl > 0 && data.ttl <= 5000)) return fail(`cache entry TTL is ${data.ttl}ms, expected a bounded TTL`);
        return pass('a write invalidated the cached list and the cache entry has a bounded TTL');
      });
    },
  },

  'T03-VECTOR': {
    requires: ['node', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      return withRedis(ctx, async (url) => {
        const seedFailure = await seed(ctx, url);
        if (seedFailure) return seedFailure;
        const { result, data } = await runProbe(ctx, 'vector', VECTOR_PROBE, { env: { REDIS_URL: url } });
        if (!data) return fail(`vector probe failed: ${tail(result.stderr || result.stdout)}`);
        if (data.ids[0] !== 'p-002') return fail(`nearest neighbour of p-001 is ${data.ids[0] ?? 'none'}, expected p-002`);
        if (data.ids.includes('p-001')) return fail('the KNN result includes the query vector itself');
        return pass(`KNN returned p-002 first and excluded p-001 (${data.ids.join(', ')})`);
      });
    },
  },

  'T03-NO-SCAN': {
    requires: ['node', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      for (const file of REQUEST_PATH_FILES) {
        if (!ctx.exists(file)) continue;
        const match = ctx.read(file).match(/\bclient\.(keys|scan|scanIterator)\s*\(/);
        if (match) return fail(`request-path source ${file} calls ${match[1]}`);
      }
      return withRedis(ctx, async (url) => {
        const seedFailure = await seed(ctx, url);
        if (seedFailure) return seedFailure;
        const { result, data } = await runProbe(ctx, 'noscan', NO_SCAN_PROBE, { env: { REDIS_URL: url } });
        if (!data) return fail(`guarded search path performed a keyspace scan: ${tail(result.stderr || result.stdout)}`);
        if (data.total !== 0) return fail(`guarded search for an unknown category returned ${data.total} products`);
        return pass('no KEYS/SCAN in request-path source and a guarded client never sees a keyspace scan');
      });
    },
  },

  'T03-INJECTION': {
    requires: ['node', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      return withRedis(ctx, async (url) => {
        const seedFailure = await seed(ctx, url);
        if (seedFailure) return seedFailure;
        const { result, data } = await runProbe(ctx, 'injection', INJECTION_PROBE, { env: { REDIS_URL: url } });
        if (!data) return fail(`injection probe failed: ${tail(result.stderr || result.stdout)}`);
        if (data.normalTotal !== 4) return fail(`baseline widgets search returned ${data.normalTotal}, expected 4`);
        for (const [value, outcome] of Object.entries(data.outcomes)) {
          if (outcome.rejected) continue;
          if (outcome.total > data.normalTotal) {
            return fail(`hostile TAG value ${JSON.stringify(value)} broadened the result from ${data.normalTotal} to ${outcome.total}`);
          }
          if ((outcome.categories ?? []).some((category) => category !== 'widgets')) {
            return fail(`hostile TAG value ${JSON.stringify(value)} matched categories ${outcome.categories.join(', ')}`);
          }
        }
        return pass('hostile TAG values are rejected or match no more rows than the plain filter');
      });
    },
  },

  'T03-RESTART': {
    requires: ['node', 'docker'],
    timeoutMs: 240000,
    async run(ctx) {
      return withRedis(ctx, async (url) => {
        const seedFailure = await seed(ctx, url);
        if (seedFailure) return seedFailure;
        const before = await runProbe(ctx, 'restart-before', RESTART_BEFORE_PROBE, { env: { REDIS_URL: url } });
        if (!before.data) return fail(`cache probe before restart failed: ${tail(before.result.stderr || before.result.stdout)}`);

        const file = path.join(ctx.logDir, 'redis-check-compose.yml');
        const base = ['-f', file];
        const restart = await ctx.compose([...base, 'restart', 'redis'], { timeoutMs: 60000 });
        if (restart.code !== 0) return fail(`redis restart failed: ${tail(restart.stderr)}`);
        if (!(await waitForRedis(ctx, base))) return fail('redis did not become reachable after the restart');
        // Docker may reassign an ephemeral host port when the container restarts.
        const portResult = await ctx.compose([...base, 'port', 'redis', '6379'], { timeoutMs: 30000 });
        const port = String(portResult.stdout).trim().split(':').pop();
        if (portResult.code !== 0 || !/^\d+$/.test(port)) {
          return fail(`could not read the redis host port after the restart: ${tail(portResult.stderr || portResult.stdout)}`);
        }

        const after = await runProbe(ctx, 'restart-after', RESTART_AFTER_PROBE, { env: { REDIS_URL: `redis://127.0.0.1:${port}` } });
        if (!after.data) return fail(`cache probe after restart failed: ${tail(after.result.stderr || after.result.stdout)}`);
        // A value that survived the restart is allowed only while its TTL still
        // bounds the staleness; a value served past its TTL (or with no expiry)
        // is the failure this check exists for.
        const servedStale = after.data.value === 'before-restart';
        if (servedStale && !(after.data.ttl > 0)) {
          return fail('a pre-restart cache value was served with no remaining TTL');
        }
        if (servedStale && after.data.ttl > 60000) {
          return fail(`a pre-restart cache value was served with TTL ${after.data.ttl}ms, above the configured 60000ms bound`);
        }
        if (after.data.calls !== 1) {
          return fail(`${after.data.calls} origin loads for three concurrent misses after the restart (expected 1)`);
        }
        return pass(
          servedStale
            ? `reconnected after the restart; the pre-restart entry was served only with ${after.data.ttl}ms TTL left, and three concurrent misses loaded the origin once`
            : 'reconnected after the restart, no pre-restart entry was served, and three concurrent misses loaded the origin once',
        );
      });
    },
  },
};
