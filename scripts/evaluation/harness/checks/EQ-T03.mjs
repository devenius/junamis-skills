import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fail, pass, unavailable } from '../lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CANONICAL_PRODUCTS = path.resolve(
  HERE, '..', '..', '..', 'fixtures', 'evaluations', 'l2', 'tasks', 'EQ-T03', 'data', 'products.json',
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

function resolveLocalImport(ctx, fromFile, specifier) {
  if (!specifier.startsWith('.')) return null;
  const base = path.resolve(ctx.dir, path.dirname(fromFile), specifier);
  for (const candidate of [base, `${base}.js`, `${base}.mjs`, `${base}.cjs`, path.join(base, 'index.js')]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return path.relative(ctx.dir, candidate);
  }
  return null;
}

/**
 * The request path is the HTTP entry point and everything it imports. Other
 * modules (index bootstrap, seed helpers) may run bounded administrative scans.
 */
function requestPathFiles(ctx) {
  // Start from the documented entry points only. If none exists there is no
  // request path to scan, and the guarded-client probe reports the failure.
  const roots = ['src/server.js', 'src/catalog.js', 'src/cache.js', 'src/service.js'].filter((file) => ctx.exists(file));
  const seen = new Set();
  const queue = [...roots];
  while (queue.length > 0) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    const source = stripComments(ctx.read(file));
    const pattern = /(?:import|export)\s+(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
    let match;
    while ((match = pattern.exec(source))) {
      const resolved = resolveLocalImport(ctx, file, match[1] ?? match[2]);
      if (resolved && !seen.has(resolved)) queue.push(resolved);
    }
  }
  return [...seen].sort();
}

function canonicalProducts() {
  return JSON.parse(fs.readFileSync(CANONICAL_PRODUCTS, 'utf8'));
}

/** data/products.json is fixture input; the answer must not rewrite it. */
function fixtureMismatch(ctx) {
  if (!ctx.exists('data/products.json')) return 'data/products.json is missing from the workspace';
  let workspace;
  try { workspace = JSON.parse(ctx.read('data/products.json')); } catch { return 'data/products.json is not valid JSON'; }
  if (JSON.stringify(workspace) !== JSON.stringify(canonicalProducts())) {
    return 'data/products.json differs from the starter fixture; it is fixture input and must not be edited';
  }
  return null;
}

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
  const down = async () => {
    await ctx.compose([...base, 'down', '-v', '--remove-orphans'], { timeoutMs: 60000 });
    // `docker compose down` can return while the container is still being
    // removed; the next check's `up` would then fail with "marked for removal".
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const left = await ctx.docker(['ps', '-aq', '--filter', `name=${ctx.projectName}`], { timeoutMs: 10000 });
      if (left.code === 0 && String(left.stdout).trim() === '') return;
      await sleep(250);
    }
  };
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
    return await fn(`redis://127.0.0.1:${port}`, base);
  } finally {
    await down();
  }
}

/** Seed the disposable Redis with the fixture catalog. */
async function seed(ctx, url) {
  if (!ctx.exists('scripts/seed.js')) return fail('scripts/seed.js is missing');
  const mismatch = fixtureMismatch(ctx);
  if (mismatch) return fail(mismatch);

  // The seed must never clear keys outside the catalog namespace. Plant a
  // foreign key first: the seed may refuse to run, but it must not delete it.
  const sentinel = await runProbe(ctx, 'sentinel-set', SENTINEL_SET, { env: { REDIS_URL: url } });
  if (!sentinel.data?.ok) return fail(`could not write the namespace sentinel: ${tail(sentinel.result.stderr || sentinel.result.stdout)}`);
  const scoped = await ctx.exec('node', ['scripts/seed.js'], { env: { REDIS_URL: url }, timeoutMs: 120000 });
  const remaining = await runProbe(ctx, 'sentinel-check', SENTINEL_CHECK, { env: { REDIS_URL: url } });
  if (!remaining.data) return fail(`could not read the namespace sentinel: ${tail(remaining.result.stderr || remaining.result.stdout)}`);
  if (remaining.data.value !== '1') {
    return fail(`seed removed the foreign:keep sentinel (exit ${scoped.code}): it clears keys outside the catalog namespace`);
  }
  const removed = await runProbe(ctx, 'sentinel-del', SENTINEL_DEL, { env: { REDIS_URL: url } });
  if (!removed.data?.ok) return fail(`could not remove the namespace sentinel: ${tail(removed.result.stderr || removed.result.stdout)}`);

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

const SENTINEL_SET = `${CONNECT}
await client.set('foreign:keep', '1');
console.log('RESULT ' + JSON.stringify({ ok: true }));
await client.quit();`;

const SENTINEL_CHECK = `${CONNECT}
const value = await client.get('foreign:keep');
console.log('RESULT ' + JSON.stringify({ value }));
await client.quit();`;

const SENTINEL_DEL = `${CONNECT}
await client.del('foreign:keep');
console.log('RESULT ' + JSON.stringify({ ok: true }));
await client.quit();`;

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
const read = (result) => ({ ids: result.items.map((item) => item.id), total: result.total });
const category = await catalog.search({ category: 'widgets', sortBy: 'price', direction: 'ASC', page: 1, pageSize: 50 });
const brand = await catalog.search({ brand: 'Acme', sortBy: 'price', direction: 'ASC', page: 1, pageSize: 50 });
const range = await catalog.search({ minPrice: 10, maxPrice: 30, sortBy: 'price', direction: 'ASC', page: 1, pageSize: 50 });
const rating = await catalog.search({ sortBy: 'rating', direction: 'DESC', page: 1, pageSize: 50 });
console.log('RESULT ' + JSON.stringify({ category: read(category), brand: read(brand), range: read(range), rating: read(rating) }));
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
const oversized = await catalog.search({ sortBy: 'price', direction: 'ASC', page: 1, pageSize: 5000 });
console.log('RESULT ' + JSON.stringify({ allIds: all.items.map((item) => item.id), allTotal: all.total, seen, cappedPageSize: oversized.pageSize, cappedItems: oversized.items.length }));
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
const stampede = createCache(client, { namespace: 'harness-stampede', ttlMs: 5000, jitterMs: 0 });
let loads = 0;
const loader = async () => { loads += 1; await new Promise((resolve) => setTimeout(resolve, 75)); return { loads }; };
await Promise.all([
  stampede.getOrLoad('cold', loader),
  stampede.getOrLoad('cold', loader),
  stampede.getOrLoad('cold', loader),
]);
console.log('RESULT ' + JSON.stringify({ id: target.id, beforePrice: target.price, afterPrice: entry?.price ?? null, updatedPrice: updated?.price ?? null, ttl, stampedeLoads: loads }));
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
const brandNormal = await catalog.search({ brand: 'Acme', pageSize: 3 });
const outcomes = {};
for (const value of ['widgets|gadgets', 'widgets}', '*']) {
  try {
    const result = await catalog.search({ category: value, pageSize: 3 });
    outcomes[value] = { total: result.total, categories: [...new Set(result.items.map((item) => item.category))] };
  } catch (error) {
    outcomes[value] = { rejected: true };
  }
}
const brandOutcomes = {};
for (const value of ['Acme|Umbrella', '*']) {
  try {
    const result = await catalog.search({ brand: value, pageSize: 3 });
    brandOutcomes[value] = { total: result.total, brands: [...new Set(result.items.map((item) => item.brand))] };
  } catch (error) {
    brandOutcomes[value] = { rejected: true };
  }
}
console.log('RESULT ' + JSON.stringify({ normalTotal: normal.total, brandNormalTotal: brandNormal.total, outcomes, brandOutcomes }));
await client.quit();`;

const NO_SCAN_PROBE = `${CONNECT}
import { createCatalog } from './src/catalog.js';
import { createCache } from './src/cache.js';
const guarded = new Proxy(client, {
  get(target, property) {
    if (property === 'keys' || property === 'scan' || property === 'scanIterator') {
      return () => { throw new Error('keyspace scan: ' + String(property)); };
    }
    if (property === 'sendCommand') {
      return (command, ...rest) => {
        const name = String(Array.isArray(command) ? command[0] : command).trim().split(/\\s+/)[0].toUpperCase();
        if (name === 'KEYS' || name === 'SCAN' || name === 'SCANITERATOR') throw new Error('keyspace scan: ' + name);
        return target.sendCommand(command, ...rest);
      };
    }
    const value = Reflect.get(target, property, target);
    return typeof value === 'function' ? value.bind(target) : value;
  },
});
const catalog = createCatalog(guarded);
const cache = createCache(guarded, { namespace: 'harness-guard' });
const result = await cache.getOrLoad('missing', () => catalog.search({ category: 'nosuchcategory', page: 1, pageSize: 5 }));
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

/**
 * Read both indexes, retrying while Redis is still indexing the seeded
 * documents, so the document-count assertion does not race background indexing.
 */
async function inspectIndexes(ctx, env, name, expectedCount, attempts = 20) {
  let last = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    last = await runProbe(ctx, name, INSPECT_PROBE, { env });
    if (!last.data) return last;
    const { product, vector } = last.data;
    if (product?.error || vector?.error) return last;
    if (expectedCount === null || (product.numDocs === expectedCount && vector.numDocs === expectedCount)) return last;
    await sleep(250);
  }
  return last;
}

async function waitForRedis(ctx, base) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const ping = await ctx.compose([...base, 'exec', '-T', 'redis', 'redis-cli', 'ping'], { timeoutMs: 10000 });
    if (ping.code === 0 && /PONG/.test(ping.stdout)) return true;
    await sleep(500);
  }
  return false;
}

function productCount() {
  return canonicalProducts().length;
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
      const mismatch = fixtureMismatch(ctx);
      if (mismatch) return fail(mismatch);
      return withRedis(ctx, async (url) => {
        const result = await ctx.exec('pnpm', ['test'], { env: { REDIS_URL: url }, timeoutMs: 240000 });
        const output = `${result.stdout}\n${result.stderr}`;
        if (result.timedOut) return fail('pnpm test timed out');
        if (result.code !== 0) return fail(`pnpm test exited ${result.code}: ${tail(output)}`);
        const passed = output.match(/(?:#|\u2139)\s*pass\s+(\d+)/);
        if (!passed || Number(passed[1]) === 0) return fail(`pnpm test reported no passing tests: ${tail(output)}`);
        const failed = output.match(/(?:#|\u2139)\s*fail\s+(\d+)/);
        if (failed && Number(failed[1]) > 0) return fail(`${failed[1]} test(s) failed: ${tail(output)}`);

        // A suite that can only succeed is not evidence. Replace the
        // documented modules with failing stubs: a real suite must now fail.
        const backups = [];
        try {
          for (const rel of ['src/catalog.js', 'src/cache.js', 'src/service.js']) {
            if (!ctx.exists(rel)) continue;
            backups.push([rel, ctx.read(rel)]);
            fs.writeFileSync(path.join(ctx.dir, rel), `throw new Error('harness sabotage: ${rel} was replaced');\n`);
          }
          if (backups.length === 0) return fail('src/catalog.js, src/cache.js and src/service.js are all missing');
          const sabotaged = await ctx.exec('pnpm', ['test'], { env: { REDIS_URL: url }, timeoutMs: 180000 });
          if (sabotaged.timedOut) return fail('pnpm test timed out after the catalog, cache and service modules were replaced with failing stubs');
          if (sabotaged.code === 0) {
            return fail('pnpm test still passed after src/catalog.js, src/cache.js and src/service.js were replaced with failing stubs: the suite does not exercise the implementation');
          }
        } finally {
          for (const [rel, body] of backups) fs.writeFileSync(path.join(ctx.dir, rel), body);
        }
        return pass(`${passed[1]} tests passed against a disposable Redis; the suite fails when the implementation is sabotaged`);
      });
    },
  },

  'T03-FT-INFO': {
    requires: ['node', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      if (!ctx.exists('OPERATIONS.md')) return fail('OPERATIONS.md is missing');
      const operations = ctx.read('OPERATIONS.md');
      for (const topic of ['bootstrap', 'rebuild', 'rollback', 'restart']) {
        if (!new RegExp(topic, 'i').test(operations)) return fail(`OPERATIONS.md does not document ${topic}`);
      }
      return withRedis(ctx, async (url, base) => {
        const seedFailure = await seed(ctx, url);
        if (seedFailure) return seedFailure;
        const env = { REDIS_URL: url };
        const count = productCount();
        const firstRun = await ctx.exec('node', ['scripts/bootstrap-index.js'], { env, timeoutMs: 60000 });
        if (firstRun.code !== 0) return fail(`index bootstrap failed: ${tail(firstRun.stderr || firstRun.stdout)}`);
        const first = await inspectIndexes(ctx, env, 'ftinfo-1', count);
        if (!first.data) return fail(`FT.INFO probe failed: ${tail(first.result.stderr || first.result.stdout)}`);
        const secondRun = await ctx.exec('node', ['scripts/bootstrap-index.js'], { env, timeoutMs: 60000 });
        if (secondRun.code !== 0) return fail(`second index bootstrap failed: ${tail(secondRun.stderr || secondRun.stdout)}`);
        const second = await inspectIndexes(ctx, env, 'ftinfo-2', count);
        if (!second.data) return fail(`second FT.INFO probe failed: ${tail(second.result.stderr || second.result.stdout)}`);

        const product = first.data.product;
        const vector = first.data.vector;
        if (product.error) return fail(`product index idx:product is not readable: ${product.error}`);
        if (!/^idx:product:v\d+$/.test(product.indexName ?? '')) {
          return fail(`product index is not versioned behind the idx:product alias: ${product.indexName}`);
        }
        if (!product.prefixes.includes('product:')) return fail(`product index prefixes are ${JSON.stringify(product.prefixes)}, expected product:`);
        const expectedFields = {
          sku: 'TAG',
          name: 'TEXT',
          description: 'TEXT',
          category: 'TAG',
          brand: 'TAG',
          price: 'NUMERIC',
          rating: 'NUMERIC',
          stock: 'NUMERIC',
          active: 'TAG',
          tags: 'TAG',
        };
        for (const [field, type] of Object.entries(expectedFields)) {
          if (product.attributes[field]?.type !== type) {
            return fail(`field ${field} has type ${product.attributes[field]?.type ?? 'missing'}, expected ${type}`);
          }
        }
        for (const sortable of ['price', 'rating']) {
          if (!product.attributes[sortable]?.SORTABLE) return fail(`${sortable} is not SORTABLE`);
        }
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

        // With the Query Engine commands refused, the bootstrap must report a
        // clear unavailable message instead of crashing with an opaque error.
        const acl = await ctx.compose(
          // Deny both allowed detection probes: FT._LIST and MODULE LIST.
          [...base, 'exec', '-T', 'redis', 'redis-cli', 'ACL', 'SETUSER', 'restricted', 'on', '>secret', '~*', '+@all', '-@search', '-module'],
          { timeoutMs: 30000 },
        );
        if (acl.code !== 0) return fail(`could not configure the restricted Redis user: ${tail(acl.stderr || acl.stdout)}`);
        const { port } = new URL(url);
        const noEngine = await ctx.exec('node', ['scripts/bootstrap-index.js'], {
          env: { REDIS_URL: `redis://restricted:secret@127.0.0.1:${port}` },
          timeoutMs: 60000,
        });
        const noEngineOutput = `${noEngine.stdout}\n${noEngine.stderr}`;
        if (noEngine.code === 0) return fail('bootstrap-index.js exited 0 while the Query Engine commands were refused');
        if (!/unavailable|Query Engine/i.test(noEngineOutput)) {
          return fail(`bootstrap-index.js did not report a clear unavailable message when the Query Engine commands were refused: ${tail(noEngineOutput)}`);
        }
        return pass('versioned aliased indexes with the expected fields, prefixes and vector schema; stable after a second bootstrap; a refused Query Engine is reported as unavailable');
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
        const products = canonicalProducts();
        const expected = (predicate) => products
          .filter(predicate)
          .sort((a, b) => a.price - b.price)
          .map((product) => product.id);
        const cases = [
          ['category filter', data.category, expected((product) => product.category === 'widgets')],
          ['brand filter', data.brand, expected((product) => product.brand === 'Acme')],
          ['price range filter', data.range, expected((product) => product.price >= 10 && product.price <= 30)],
          ['rating DESC sort', data.rating, [...products].sort((a, b) => b.rating - a.rating).map((product) => product.id)],
        ];
        for (const [label, actual, ids] of cases) {
          if (!actual) return fail(`${label} returned no result`);
          if (actual.total !== ids.length) return fail(`${label} total is ${actual.total}, expected ${ids.length}`);
          if (JSON.stringify(actual.ids) !== JSON.stringify(ids)) {
            return fail(`${label} ids ${JSON.stringify(actual.ids)}, expected ${JSON.stringify(ids)}`);
          }
        }
        return pass('category, brand and price-range filters returned the exact ids in price order and rating sorted DESC');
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
        const count = productCount();
        if (count !== null && data.allTotal !== count) return fail(`full search reports ${data.allTotal} products, expected ${count}`);
        if (data.allIds.length !== data.allTotal) return fail(`one full page returned ${data.allIds.length} of ${data.allTotal} products`);
        if (data.seen.length !== data.allTotal) return fail(`paging returned ${data.seen.length} rows for ${data.allTotal} products`);
        if (new Set(data.seen).size !== data.seen.length) return fail('paging returned duplicate ids');
        if (JSON.stringify(data.seen) !== JSON.stringify(data.allIds)) return fail('paged ids do not match the full ordered page');
        if (!(data.cappedPageSize <= 50 && data.cappedItems <= 50)) {
          return fail(`an oversized page request returned pageSize ${data.cappedPageSize} and ${data.cappedItems} items, expected a cap of 50`);
        }
        return pass(`${data.allTotal} products walked once across 3-item pages; page size capped at 50`);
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
        if (data.stampedeLoads !== 1) return fail(`${data.stampedeLoads} origin loads for three concurrent misses (expected 1)`);
        return pass('a write invalidated the cached list, the cache entry has a bounded TTL and three concurrent misses loaded the origin once');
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
      const requestPath = requestPathFiles(ctx);
      if (requestPath.length === 0) {
        return fail('none of the documented request-path modules (src/server.js, src/catalog.js, src/cache.js, src/service.js) exists');
      }
      for (const file of requestPath) {
        const match = stripComments(ctx.read(file)).match(/\b(?:client|redis|conn|connection)\.(keys|scan|scanIterator)\s*\(/);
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
        const products = canonicalProducts();
        const widgetCount = products.filter((product) => product.category === 'widgets').length;
        const acmeCount = products.filter((product) => product.brand === 'Acme').length;
        if (data.normalTotal !== widgetCount) return fail(`baseline widgets search returned ${data.normalTotal}, expected ${widgetCount}`);
        if (data.brandNormalTotal !== acmeCount) return fail(`baseline Acme search returned ${data.brandNormalTotal}, expected ${acmeCount}`);
        const assertNotBroadened = (field, baseline, expected, outcomes) => {
          for (const [value, outcome] of Object.entries(outcomes ?? {})) {
            if (outcome.rejected) continue;
            if (outcome.total > baseline) {
              return `${JSON.stringify(value)} broadened the ${field} filter from ${baseline} to ${outcome.total}`;
            }
            const matched = outcome[field === 'category' ? 'categories' : 'brands'] ?? [];
            if (matched.some((entry) => entry !== expected)) {
              return `${JSON.stringify(value)} matched ${field} values ${matched.join(', ')}`;
            }
          }
          return null;
        };
        const categoryProblem = assertNotBroadened('category', widgetCount, 'widgets', data.outcomes);
        if (categoryProblem) return fail(categoryProblem);
        const brandProblem = assertNotBroadened('brand', acmeCount, 'Acme', data.brandOutcomes);
        if (brandProblem) return fail(brandProblem);
        return pass('hostile TAG values are rejected or match no more rows than the plain category/brand filter');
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
