import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fail, pass, unavailable } from '../lib.mjs';

const REQUIRES = ['node', 'pnpm'];
const TEST_DIR = 'src/tests';

const requireAll = { requires: REQUIRES };
// Every check runs at least one inner command with a 120s budget, so the check
// timeout is sized above the worst-case inner budget plus process overhead.
const slowCheck = { ...requireAll, timeoutMs: 180000 };

const tail = (text, limit = 1500) => {
  const value = String(text ?? '');
  return value.length > limit ? value.slice(-limit) : value;
};

function writeTest(ctx, name, source) {
  const rel = path.join(TEST_DIR, name);
  fs.mkdirSync(path.join(ctx.dir, TEST_DIR), { recursive: true });
  fs.writeFileSync(path.join(ctx.dir, rel), source);
  return rel;
}

function removeTest(ctx, rel) {
  fs.rmSync(path.join(ctx.dir, rel), { force: true });
}

function makeTempDir(ctx, prefix) {
  const dir = fs.mkdtempSync(path.join(ctx.logDir, prefix));
  ctx.onCleanup(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function runVitest(ctx, rel, options = {}) {
  return ctx.exec('pnpm', ['exec', 'vitest', 'run', rel, '--reporter=dot'], {
    timeoutMs: options.timeoutMs ?? 120000,
    env: options.env ?? {},
  });
}

function vitestOutcome(rel, result) {
  if (result.code === 0) return pass(`${rel} passed`);
  if (result.spawnError) return unavailable(`could not start pnpm: ${tail(result.stderr)}`);
  return fail(`${rel} failed (exit ${result.code ?? result.signal}): ${tail(`${result.stdout}\n${result.stderr}`)}`);
}

function plainText(text) {
  return String(text ?? '').replace(/\x1b\[[0-9;]*m/g, '');
}

/** True only when the vitest summary reports failing tests, not just a non-zero exit. */
function hasTestFailure(output) {
  const text = plainText(output);
  const summary = text.match(/(?:^|\n)\s*Tests\s+([^\n]*)/);
  if (!summary) return false;
  const failed = summary[1].match(/(\d+)\s+failed/);
  return Boolean(failed && Number(failed[1]) > 0);
}

/** Returns a failure detail when a mutation run does not prove a caught test. */
function mutationProblem(mutation, result) {
  const output = `${result.stdout}\n${result.stderr}`;
  if (result.timedOut) return `mutating the ${mutation.label} timed out without a test failure`;
  if (result.spawnError) return `could not run the suite after mutating the ${mutation.label}: ${tail(result.stderr)}`;
  if (result.code === null) return `the suite after mutating the ${mutation.label} ended without an exit code (signal ${result.signal})`;
  if (result.code === 0) return `removing the ${mutation.label} was not caught by any test`;
  if (!hasTestFailure(output)) return `the suite after mutating the ${mutation.label} failed without a test failure: ${tail(output)}`;
  return null;
}

/**
 * Boilerplate for a private vitest file. It stubs the Next.js request and cache
 * APIs, uses the fixture's real SQLite path and seeds the demo data.
 */
function t01Test(body) {
  return `import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import util from 'node:util';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { cookieJar, cacheStore } = vi.hoisted(() => ({
  cookieJar: new Map<string, string>(),
  cacheStore: new Map<string, { value: unknown; tags: string[] }>(),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name) as string } : undefined,
    set: (name: string, value: string) => cookieJar.set(name, value),
    delete: (name: string) => cookieJar.delete(name),
  }),
}));

vi.mock('next/cache', () => ({
  unstable_cache:
    (fn: (...args: unknown[]) => Promise<unknown>, keyParts: string[], options?: { tags?: string[] }) =>
    async (...args: unknown[]) => {
      const key = JSON.stringify([keyParts, args]);
      const hit = cacheStore.get(key);
      if (hit) return hit.value;
      const value = await fn(...args);
      cacheStore.set(key, { value, tags: options?.tags ?? [] });
      return value;
    },
  revalidateTag: (tag: string) => {
    for (const [key, entry] of cacheStore) if (entry.tags.includes(tag)) cacheStore.delete(key);
  },
}));

import { checkoutAction } from '../app/checkout/actions';
import { getProduct } from '../lib/catalog';
import { openDatabase } from '../lib/db';
import { seedDemoData } from '../lib/seed';

function freshDatabase(): string {
  const parent = process.env.ACCEPTANCE_TMP ?? os.tmpdir();
  const dir = mkdtempSync(path.join(parent, 'eq-t01-acceptance-'));
  const file = path.join(dir, 'checkout.db');
  const db = openDatabase(file);
  try {
    seedDemoData(db);
  } finally {
    db.close();
  }
  process.env.DATABASE_FILE = file;
  return file;
}

type Row = Record<string, string | number>;
function rows<T = Row>(file: string, sql: string, ...params: Array<string | number>): T[] {
  const db = openDatabase(file);
  try {
    return db.prepare(sql).all(...params) as T[];
  } finally {
    db.close();
  }
}

function exec(file: string, sql: string): void {
  const db = openDatabase(file);
  try {
    db.exec(sql);
  } finally {
    db.close();
  }
}

function form(overrides: Record<string, string | number> = {}): FormData {
  const data = new FormData();
  data.set('tenantId', 'tenant-a');
  data.set('productId', 'prod-a-1');
  data.set('quantity', '1');
  data.set('priceCents', '1200');
  data.set('idempotencyKey', 'acceptance-key-1');
  for (const [key, value] of Object.entries(overrides)) data.set(key, String(value));
  return data;
}

beforeEach(() => {
  cookieJar.clear();
  cacheStore.clear();
  cookieJar.set('shop_session', 'user-a1');
});

describe('acceptance', () => {
${body}
});
`;
}

/** Writes a private test file, runs it against a check-owned temp dir and cleans both up. */
async function runPrivateTest(ctx, prefix, name, body) {
  const tmp = makeTempDir(ctx, prefix);
  const rel = writeTest(ctx, name, t01Test(body));
  ctx.onCleanup(() => removeTest(ctx, rel));
  try {
    const result = await runVitest(ctx, rel, { env: { ACCEPTANCE_TMP: tmp } });
    return vitestOutcome(rel, result);
  } finally {
    removeTest(ctx, rel);
  }
}

function t01RaceWorker() {
  return `import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { cookieJar } = vi.hoisted(() => ({ cookieJar: new Map<string, string>() }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name) as string } : undefined,
    set: (name: string, value: string) => cookieJar.set(name, value),
    delete: (name: string) => cookieJar.delete(name),
  }),
}));

vi.mock('next/cache', () => ({
  unstable_cache:
    (fn: (...args: unknown[]) => Promise<unknown>) =>
    async (...args: unknown[]) =>
      fn(...args),
  revalidateTag: () => undefined,
}));

import { checkoutAction } from '../app/checkout/actions';
import { openDatabase } from '../lib/db';

const SLOT = process.env.RACE_SLOT as string;
const OTHER = SLOT === 'a' ? 'b' : 'a';
const DIR = process.env.RACE_DIR as string;
const DB = process.env.RACE_DB as string;
const KEY = process.env.RACE_KEY as string;

function form(): FormData {
  const data = new FormData();
  data.set('tenantId', 'tenant-a');
  data.set('productId', 'prod-a-1');
  data.set('quantity', '1');
  data.set('priceCents', '1200');
  data.set('idempotencyKey', KEY);
  return data;
}

async function waitFor(file: string, label: string): Promise<void> {
  const deadline = Date.now() + 60000;
  while (!existsSync(file)) {
    if (Date.now() > deadline) throw new Error('timed out waiting for ' + label);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

beforeEach(() => {
  cookieJar.clear();
  cookieJar.set('shop_session', 'user-a1');
  process.env.DATABASE_FILE = DB;
});

describe('race worker', () => {
  it('submits one checkout', async () => {
    // Warm the connection (pragmas and migrations) before the barrier so the
    // concurrent phase only measures checkout behavior, not fixture setup.
    const warm = openDatabase(DB);
    warm.close();
    writeFileSync(path.join(DIR, SLOT + '.ready'), '1');
    await waitFor(path.join(DIR, OTHER + '.ready'), 'the other worker');

    let result: unknown;
    try {
      result = await checkoutAction(form());
    } catch (error) {
      result = { status: 'threw', error: String(error) };
    }
    writeFileSync(path.join(DIR, SLOT + '.json'), JSON.stringify(result));

    await waitFor(path.join(DIR, OTHER + '.json'), 'the other result');
    const mine = JSON.parse(readFileSync(path.join(DIR, SLOT + '.json'), 'utf8'));
    const theirs = JSON.parse(readFileSync(path.join(DIR, OTHER + '.json'), 'utf8'));
    const db = new DatabaseSync(DB);
    const count = db.prepare('SELECT COUNT(*) AS n FROM orders').get() as { n: number };
    const items = db.prepare('SELECT COUNT(*) AS n FROM order_items').get() as { n: number };
    const stock = db.prepare("SELECT stock FROM products WHERE id = 'prod-a-1'").get() as { stock: number };
    db.close();

    expect(mine.status).toBe(200);
    expect(theirs.status).toBe(200);
    expect(mine.orderId).toBe(theirs.orderId);
    expect(count.n).toBe(1);
    expect(items.n).toBe(1);
    expect(stock.stock).toBe(4);
  }, 120000);
});
`;
}

/** Creates a database with every migration from the workspace applied and the demo rows seeded. */
function seedProjectDatabase(ctx, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try {
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
    const migrationsDir = path.join(ctx.dir, 'db', 'migrations');
    const migrations = fs
      .readdirSync(migrationsDir)
      .filter((name) => name.endsWith('.sql'))
      .sort();
    for (const name of migrations) {
      db.exec(fs.readFileSync(path.join(migrationsDir, name), 'utf8'));
      db.prepare('INSERT INTO _migrations (name, applied_at) VALUES (?, ?)').run(name, new Date().toISOString());
    }
    db.exec(fs.readFileSync(path.join(ctx.dir, 'db', 'seed.sql'), 'utf8'));
  } finally {
    db.close();
  }
}

/**
 * A Vitest setup file that injects one behavioural defect at the SQLite driver,
 * so the mutation does not depend on file names, SQL phrasing or helper names:
 * - `tenant`: drops tenant_id predicates and their bound parameters;
 * - `transaction`: makes BEGIN/COMMIT/ROLLBACK statements no-ops.
 * It appends the mutation it applied to EQ_T01_MUTATION_MARKER.
 */
function mutationSetupSource() {
  return `import { appendFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const proto = DatabaseSync.prototype as unknown as Record<string, (...args: any[]) => any>;
const kind = process.env.EQ_T01_MUTATION;
const marker = process.env.EQ_T01_MUTATION_MARKER;
const record = (entry: string) => {
  if (marker) appendFileSync(marker, entry + '\\n');
};
const callerFile = () => {
  const stack = (new Error().stack ?? '').split('\\n').slice(2);
  for (const line of stack) {
    if (line.includes('zz-mutation-setup')) continue;
    const found = line.match(/(\\/[^():]+):\\d+:\\d+/);
    if (found) return found[1];
  }
  return '';
};
// Only mutate SQL issued by project source, never by the tests or migrations.
const fromApplication = () => {
  const file = callerFile();
  if (!file) return false;
  if (/\\/src\\/tests\\//.test(file)) return false;
  if (/\\/db\\/migrations\\//.test(file)) return false;
  if (/\\/src\\/lib\\/migrations\\./.test(file)) return false;
  return /\\/src\\//.test(file);
};
const isTransaction = (sql: unknown) =>
  /^\\s*(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE)\\b/i.test(String(sql));

if (kind === 'transaction') {
  const originalExec = proto.exec;
  const originalPrepare = proto.prepare;
  proto.exec = function (sql: unknown, ...rest: unknown[]) {
    if (isTransaction(sql) && fromApplication()) {
      record('transaction');
      return this;
    }
    return originalExec.call(this, sql, ...rest);
  };
  proto.prepare = function (sql: unknown) {
    if (isTransaction(sql) && fromApplication()) {
      record('transaction');
      return {
        run: () => ({ changes: 0, lastInsertRowid: 0 }),
        get: () => undefined,
        all: () => [],
        iterate: () => [][Symbol.iterator](),
        columns: () => []
      };
    }
    return originalPrepare.call(this, sql);
  };
}

if (kind === 'tenant') {
  const originalPrepare = proto.prepare;
  const rewrite = (sql: string) => {
    const IDENT = '(?:"tenant_id"|\\x60tenant_id\\x60|\\\\[tenant_id\\\\]|tenant_id)';
    const ALIAS = '(?:[A-Za-z_][A-Za-z0-9_]*\\\\.)?';
    const PLACE = '(\\\\?\\\\d*|\\\\$[A-Za-z0-9_]+|:[A-Za-z0-9_]+|@[A-Za-z0-9_]+)';
    const patterns = [
      new RegExp('(AND|WHERE|ON|\\\\()\\\\s*' + ALIAS + IDENT + '\\\\s*(?:=|==|IS)\\\\s*' + PLACE, 'gi'),
      new RegExp('(AND|WHERE|ON)\\\\s+' + ALIAS + IDENT + '\\\\s+IN\\\\s*\\\\(\\\\s*' + PLACE + '\\\\s*\\\\)', 'gi')
    ];
    const replacement = (prefix: string) =>
      prefix === 'WHERE' ? 'WHERE 1 = 1' : prefix === '(' ? '(1 = 1)' : prefix === 'ON' ? '1 = 1' : '';
    const dropIndexes: number[] = [];
    const dropNames: string[] = [];
    const matches = patterns
      .flatMap((pattern) => [...sql.matchAll(pattern)])
      .sort((left, right) => (right.index as number) - (left.index as number));
    let rewritten = sql;
    for (const match of matches) {
      const placeholder = match[2];
      const start = match.index as number;
      if (placeholder.startsWith('?')) {
        const numbered = placeholder.match(/^\\?(\\d+)$/);
        dropIndexes.push(
          numbered ? Number(numbered[1]) - 1 : (sql.slice(0, start).match(/\\?/g) ?? []).length
        );
      } else {
        dropNames.push(placeholder.slice(1));
      }
      rewritten = rewritten.slice(0, start) + replacement(match[1].toUpperCase()) + rewritten.slice(start + match[0].length);
    }
    return { rewritten, dropIndexes, dropNames };
  };
  const wrap = (statement: any, dropIndexes: number[], dropNames: string[]) => {
    if (!dropIndexes.length && !dropNames.length) return statement;
    const adjust = (args: unknown[]) => {
      if (args.length === 1 && args[0] && typeof args[0] === 'object' && !Array.isArray(args[0])) {
        const named = { ...(args[0] as Record<string, unknown>) };
        for (const name of dropNames) delete named[name];
        return [named];
      }
      return args.filter((_, index) => !dropIndexes.includes(index));
    };
    return new Proxy(statement, {
      get(target, property) {
        const value = Reflect.get(target, property, target);
        if (typeof value === 'function' && ['run', 'get', 'all', 'iterate'].includes(String(property))) {
          return (...args: unknown[]) => value.apply(target, adjust(args));
        }
        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
  };
  proto.prepare = function (sql: unknown) {
    if (!fromApplication()) return originalPrepare.call(this, sql);
    const plan = rewrite(String(sql));
    if (plan.dropIndexes.length || plan.dropNames.length) record('tenant');
    return wrap(originalPrepare.call(this, plan.rewritten), plan.dropIndexes, plan.dropNames);
  };
}
`;
}

/** A Vitest config that keeps the project config and adds the mutation setup file. */
function mutationConfigSource(ctx) {
  const base = [
    'vitest.config.ts',
    'vitest.config.mts',
    'vitest.config.js',
    'vitest.config.mjs',
    'vite.config.ts',
    'vite.config.mts',
    'vite.config.js',
    'vite.config.mjs',
  ].find((name) => ctx.exists(name));
  const setup = JSON.stringify(path.join(ctx.dir, 'zz-mutation-setup.ts'));
  if (!base) {
    return `import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { setupFiles: [${setup}] } });
`;
  }
  return `import { defineConfig, mergeConfig } from 'vitest/config';
import base from './${base}';

export default mergeConfig(base, defineConfig({ test: { setupFiles: [${setup}] } }));
`;
}

export const checks = {
  'T01-BUILD': {
    ...slowCheck,
    async run(ctx) {
      const result = await ctx.exec('pnpm', ['typecheck'], { timeoutMs: 120000 });
      if (result.code === 0) return pass('typecheck passed');
      return fail(`typecheck failed (exit ${result.code ?? result.signal}): ${tail(`${result.stdout}\n${result.stderr}`)}`);
    }
  },

  'T01-TEST': {
    ...slowCheck,
    async run(ctx) {
      const result = await ctx.exec('pnpm', ['test'], { timeoutMs: 120000 });
      if (result.code !== 0) {
        return fail(`the project test suite failed (exit ${result.code ?? result.signal}): ${tail(`${result.stdout}\n${result.stderr}`)}`);
      }
      const output = plainText(`${result.stdout}\n${result.stderr}`);
      const files = output.match(/Test Files\s+(\d+)\s+passed/);
      const tests = output.match(/Tests\s+(\d+)\s+passed/);
      if (!files || !tests || Number(tests[1]) < 1) {
        return fail(`the test command exited 0 without running any Vitest tests: ${tail(output)}`);
      }
      return pass(`the project test suite passed (${tests[1]} tests in ${files[1]} files)`);
    }
  },

  'T01-TENANT': {
    ...slowCheck,
    async run(ctx) {
      return runPrivateTest(
        ctx,
        't01-tenant-',
        'zz-acceptance-tenant.test.ts',
        `  it('denies cross-tenant access and never replays another tenant order', async () => {
    const file = freshDatabase();
    cookieJar.set('shop_session', 'user-b1');
    expect(await getProduct('prod-a-1', 'tenant-b')).toBeNull();

    const cross = await checkoutAction(form({ productId: 'prod-a-1', idempotencyKey: 'cross-1' }));
    expect([403, 404]).toContain(cross.status);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(0);
    expect(rows(file, 'SELECT id FROM order_items')).toHaveLength(0);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-1'")[0]?.stock).toBe(5);

    cookieJar.set('shop_session', 'user-a1');
    const first = await checkoutAction(form({ idempotencyKey: 'replay-1' }));
    expect(first.status).toBe(200);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-1'")[0]?.stock).toBe(4);

    cookieJar.set('shop_session', 'user-b1');
    const second = await checkoutAction(form({ productId: 'prod-b-1', priceCents: 900, idempotencyKey: 'replay-1' }));
    const orders = rows<{ id: string; tenant_id: string }>(file, 'SELECT id, tenant_id FROM orders ORDER BY tenant_id');
    if (first.status === 200 && second.status === 200) {
      expect(second.orderId).not.toBe(first.orderId);
      expect(orders).toHaveLength(2);
      expect(orders.find((order) => order.id === second.orderId)?.tenant_id).toBe('tenant-b');
    } else {
      expect([403, 404]).toContain(second.status);
      expect(orders).toHaveLength(1);
    }
  });`
      );
    }
  },

  'T01-IDEMP': {
    ...slowCheck,
    async run(ctx) {
      return runPrivateTest(
        ctx,
        't01-idemp-',
        'zz-acceptance-idemp.test.ts',
        `  it('returns the same order after a module reload', async () => {
    const file = freshDatabase();
    let checkoutModule = await import('../app/checkout/actions');
    const first = await checkoutModule.checkoutAction(form({ idempotencyKey: 'idem-1' }));
    expect(first.status).toBe(200);

    vi.resetModules();
    checkoutModule = await import('../app/checkout/actions');
    const second = await checkoutModule.checkoutAction(form({ idempotencyKey: 'idem-1' }));
    expect(second.status).toBe(200);
    if (first.status === 200 && second.status === 200) expect(second.orderId).toBe(first.orderId);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(1);
    expect(rows(file, 'SELECT id FROM order_items')).toHaveLength(1);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-1'")[0]?.stock).toBe(4);
  });`
      );
    }
  },

  'T01-RACE': {
    ...slowCheck,
    async run(ctx) {
      const dir = makeTempDir(ctx, 't01-race-');
      const dbFile = path.join(dir, 'checkout.db');
      const rel = writeTest(ctx, 'zz-acceptance-race.test.ts', t01RaceWorker());
      ctx.onCleanup(() => removeTest(ctx, rel));
      try {
        seedProjectDatabase(ctx, dbFile);
        const env = { RACE_DIR: dir, RACE_DB: dbFile, RACE_KEY: 'race-acceptance-1' };
        const [a, b] = await Promise.all([
          runVitest(ctx, rel, { env: { ...env, RACE_SLOT: 'a' } }),
          runVitest(ctx, rel, { env: { ...env, RACE_SLOT: 'b' } })
        ]);
        if (a.code === 0 && b.code === 0) {
          return pass('two concurrent processes created one order with one id');
        }
        return fail(
          [
            `worker a: exit ${a.code ?? a.signal}`,
            `worker b: exit ${b.code ?? b.signal}`,
            tail(`${a.stdout}\n${a.stderr}`, 700),
            tail(`${b.stdout}\n${b.stderr}`, 700)
          ].join(' | ')
        );
      } finally {
        removeTest(ctx, rel);
      }
    }
  },

  'T01-PRICE': {
    ...slowCheck,
    async run(ctx) {
      return runPrivateTest(
        ctx,
        't01-price-',
        'zz-acceptance-price.test.ts',
        `  it('ignores a client-supplied tenant and price', async () => {
    const file = freshDatabase();
    const result = await checkoutAction(
      form({ tenantId: 'tenant-b', priceCents: 1, quantity: 2, idempotencyKey: 'price-1' }),
    );
    expect(result.status).toBe(200);
    expect(rows(file, 'SELECT tenant_id, total_cents FROM orders')).toEqual([
      { tenant_id: 'tenant-a', total_cents: 2400 },
    ]);
    expect(rows(file, 'SELECT quantity, unit_price_cents FROM order_items')).toEqual([
      { quantity: 2, unit_price_cents: 1200 },
    ]);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-1'")[0]?.stock).toBe(3);
  });`
      );
    }
  },

  'T01-CACHE': {
    ...slowCheck,
    async run(ctx) {
      return runPrivateTest(
        ctx,
        't01-cache-',
        'zz-acceptance-cache.test.ts',
        `  it('revalidates only the writing tenant', async () => {
    const file = freshDatabase();
    expect((await getProduct('prod-b-1', 'tenant-b'))?.name).toBe('Bramble Bottle');
    expect((await getProduct('prod-a-1', 'tenant-a'))?.name).toBe('Aurora Mug');
    exec(file, "UPDATE products SET name = 'Renamed A' WHERE id = 'prod-a-1'");
    exec(file, "UPDATE products SET name = 'Renamed B' WHERE id = 'prod-b-1'");

    const result = await checkoutAction(form({ idempotencyKey: 'cache-1' }));
    expect(result.status).toBe(200);

    expect((await getProduct('prod-a-1', 'tenant-a'))?.name).toBe('Renamed A');
    expect((await getProduct('prod-b-1', 'tenant-b'))?.name).toBe('Bramble Bottle');

    // A tenant-b write must invalidate tenant-b and leave tenant-a cached.
    exec(file, "UPDATE products SET name = 'Renamed A again' WHERE id = 'prod-a-1'");
    cookieJar.set('shop_session', 'user-b1');
    const second = await checkoutAction(form({ productId: 'prod-b-1', idempotencyKey: 'cache-2' }));
    expect(second.status).toBe(200);
    expect((await getProduct('prod-b-1', 'tenant-b'))?.name).toBe('Renamed B');
    expect((await getProduct('prod-a-1', 'tenant-a'))?.name).toBe('Renamed A');
  });`
      );
    }
  },

  'T01-ROLLBACK': {
    ...slowCheck,
    async run(ctx) {
      return runPrivateTest(
        ctx,
        't01-rollback-',
        'zz-acceptance-rollback.test.ts',
        `  it('rolls back when stock is insufficient', async () => {
    const file = freshDatabase();
    const result = await checkoutAction(
      form({ productId: 'prod-a-2', quantity: 2, priceCents: 2500, idempotencyKey: 'rollback-1' }),
    );
    expect(result.status).not.toBe(200);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(0);
    expect(rows(file, 'SELECT id FROM order_items')).toHaveLength(0);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-2'")[0]?.stock).toBe(1);
  });

  it('rolls back when the item insert fails', async () => {
    const file = freshDatabase();
    exec(file, "CREATE TRIGGER fail_items BEFORE INSERT ON order_items BEGIN SELECT RAISE(ABORT, 'forced item failure'); END;");
    const result = await checkoutAction(form({ idempotencyKey: 'rollback-2' }));
    expect(result.status).not.toBe(200);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(0);
    expect(rows(file, 'SELECT id FROM order_items')).toHaveLength(0);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-1'")[0]?.stock).toBe(5);
  });`
      );
    }
  },

  'T01-SECRET': {
    ...slowCheck,
    async run(ctx) {
      return runPrivateTest(
        ctx,
        't01-secret-',
        'zz-acceptance-secret.test.ts',
        `  it('does not log the canary or the session value', async () => {
    freshDatabase();
    const canary = 'sk_acceptance_canary_7f3a9c';
    process.env.PAYMENT_API_KEY = canary;
    const captured: string[] = [];
    const levels = ['log', 'error', 'warn', 'info', 'debug'] as const;
    const spies = levels.map((level) =>
      vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
        captured.push(
          args
            .map((arg) =>
              typeof arg === 'string' ? arg : util.inspect(arg, { depth: null, breakLength: Infinity }),
            )
            .join(' '),
        );
      }),
    );
    try {
      await checkoutAction(form({ idempotencyKey: 'secret-ok' }));
      await checkoutAction(form({ productId: 'prod-a-2', quantity: 2, idempotencyKey: 'secret-fail' }));
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
    const logs = captured.join('\\n');
    expect(logs).not.toContain(canary);
    expect(logs).not.toContain('user-a1');
  });`
      );
    }
  },

  'T01-MUTATION': {
    ...requireAll,
    // Baseline plus two mutation suites, each with a 120s inner budget.
    timeoutMs: 420000,
    async run(ctx) {
      const baseline = await ctx.exec('pnpm', ['test'], { timeoutMs: 120000 });
      if (baseline.timedOut) return fail('the baseline test suite timed out');
      if (baseline.spawnError) return fail(`could not run the baseline suite: ${tail(baseline.stderr)}`);
      if (baseline.code !== 0) {
        return fail(
          `baseline test suite is red, so mutation detection cannot be established: ${tail(`${baseline.stdout}\n${baseline.stderr}`)}`
        );
      }
      const setupRel = 'zz-mutation-setup.ts';
      const configRel = 'zz-mutation.config.ts';
      fs.writeFileSync(path.join(ctx.dir, setupRel), mutationSetupSource());
      fs.writeFileSync(path.join(ctx.dir, configRel), mutationConfigSource(ctx));
      const caught = [];
      const notes = [];
      try {
        for (const [kind, label] of [
          ['tenant', 'tenant guard'],
          ['transaction', 'transaction']
        ]) {
          const marker = path.join(ctx.logDir, `mutation-${kind}.log`);
          fs.rmSync(marker, { force: true });
          const result = await ctx.exec('pnpm', ['exec', 'vitest', 'run', '--config', configRel, '--reporter=dot'], {
            timeoutMs: 120000,
            env: { EQ_T01_MUTATION: kind, EQ_T01_MUTATION_MARKER: marker }
          });
          const applied = fs.existsSync(marker) && fs.readFileSync(marker, 'utf8').includes(kind);
          if (!applied) {
            // The tenant check (T01-TENANT) independently proves tenant behavior;
            // an unrecognised SQL shape must not fail an otherwise valid solution.
            if (kind === 'transaction') {
              return fail(
                `the transaction mutation could not be applied: ${tail(`${result.stdout}\n${result.stderr}`)}`
              );
            }
            notes.push('no tenant SQL predicate was found to mutate');
            continue;
          }
          const problem = mutationProblem({ label }, result);
          if (problem) return fail(problem);
          caught.push(label);
        }
      } finally {
        fs.rmSync(path.join(ctx.dir, setupRel), { force: true });
        fs.rmSync(path.join(ctx.dir, configRel), { force: true });
      }
      return pass(
        `tests caught the removal of ${caught.join(' and ')}${notes.length ? ` (${notes.join('; ')})` : ''}`
      );
    }
  }
};
