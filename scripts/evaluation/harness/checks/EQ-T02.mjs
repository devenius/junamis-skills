// Deterministic acceptance checks for EQ-T02 (wallet ledger).
//
// The executable fixture is the SQLite mirror in db/schema.sql. Prisma and the
// PostgreSQL migration SQL are reviewed statically because the fixture has no
// PostgreSQL server or Prisma client. Every check runs in the disposable
// project copy and writes only to the harness log directory.
import fs from 'node:fs';
import path from 'node:path';
import { fail, pass } from '../lib.mjs';

const MONEY_FLOAT_PATTERN = /\b(Float|REAL|DOUBLE(?:\s+PRECISION)?|FLOAT)\b/i;
const ROLLBACK_NAME = /rollback|(?:^|[\/._-])down(?:[\/._-]|$)|revert|undo/i;

async function runScript(ctx, id, source, timeoutMs = 45000) {
  const file = path.join(ctx.logDir, 'tmp', `${id}.mjs`);
  fs.writeFileSync(file, source);
  const result = await ctx.exec('node', [file], { timeoutMs });
  if (result.timedOut) return { error: `${id} timed out` };
  if (result.code !== 0) {
    const detail = `${result.stderr || result.stdout}`.trim().split('\n').slice(-6).join(' ');
    return { error: `${id} exited ${result.code}: ${detail || 'no output'}` };
  }
  try {
    return { value: JSON.parse(result.stdout.trim()) };
  } catch {
    return { error: `${id} did not print JSON: ${result.stdout.trim().slice(0, 300)}` };
  }
}

function ledgerScript(ctx, body) {
  return `
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const project = ${JSON.stringify(ctx.dir)};
const load = (rel) => import(pathToFileURL(join(project, rel)).href);
const { openDatabase } = await load('src/db.mjs');
const scratch = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'eq-t02-'));
let db;
try {
${body}
} finally {
  if (db) await db.close();
  rmSync(scratch, { recursive: true, force: true });
}
`;
}

function walkFiles(root, predicate = () => true) {
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath ?? entry.path, entry.name))
    .filter(predicate);
}

function migrationFiles(ctx) {
  const root = path.join(ctx.dir, 'prisma', 'migrations');
  return walkFiles(root, (file) => path.basename(file) === 'migration.sql').map((file) => ({
    name: path.relative(root, file),
    sql: fs.readFileSync(file, 'utf8'),
  }));
}

function migrationProblems(migrations) {
  const problems = [];
  let tenantScopedUniqueness = false;
  for (const { name, sql } of migrations) {
    if (ROLLBACK_NAME.test(name)) continue;
    const text = sql.replace(/--[^\n]*/g, ' ');
    if (/\bDROP\s+(TABLE|COLUMN)\b/i.test(text)) problems.push(`${name}: destructive DROP`);
    if (/\bTRUNCATE\b/i.test(text)) problems.push(`${name}: TRUNCATE`);
    if (/\bALTER\s+COLUMN\b[^;]*\bTYPE\b/i.test(text)) problems.push(`${name}: column type change`);
    if (/\bRENAME\s+(COLUMN|TO)\b/i.test(text)) problems.push(`${name}: rename`);

    // Accept schema-qualified names, quoting, CREATE UNIQUE INDEX ... USING btree
    // and ALTER TABLE [ONLY] ... ADD CONSTRAINT ... UNIQUE (...).
    for (const match of text.matchAll(/CREATE\s+UNIQUE\s+INDEX[^;]*?\bON\s+((?:"?[\w$]+"?\.)?"?[\w$]+"?)\s*(?:USING\s+\w+\s*)?\(([^)]*)\)/gi)) {
      const table = match[1].split('.').pop().replaceAll('"', '').toLowerCase();
      if (table !== 'transfers') continue;
      const columns = match[2].toLowerCase();
      const scoped = columns.includes('tenant_id') && columns.includes('idempotency_key');
      if (scoped) tenantScopedUniqueness = true;
      else problems.push(`${name}: unique transfers index is not tenant-scoped (${match[2].trim()})`);
    }
    for (const match of text.matchAll(/ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:ONLY\s+)?((?:"?[\w$]+"?\.)?"?[\w$]+"?)[^;]*?\bUNIQUE\s*\(([^)]*)\)/gi)) {
      const table = match[1].split('.').pop().replaceAll('"', '').toLowerCase();
      if (table !== 'transfers') continue;
      const columns = match[2].toLowerCase();
      if (columns.includes('tenant_id') && columns.includes('idempotency_key')) tenantScopedUniqueness = true;
      else problems.push(`${name}: unique transfers constraint is not tenant-scoped (${match[2].trim()})`);
    }
  }
  if (!tenantScopedUniqueness) problems.push('no migration adds tenant-scoped uniqueness on transfers(tenant_id, idempotency_key)');
  return problems;
}

function moneyTypeProblems(ctx) {
  const problems = [];
  const schema = ctx.exists('db/schema.sql') ? ctx.read('db/schema.sql').replace(/--[^\n]*/g, ' ') : '';
  for (const match of schema.matchAll(/\b(balance|amount_minor)\s+([A-Za-z]+)/gi)) {
    if (!/^(INTEGER|INT|BIGINT)$/i.test(match[2])) problems.push(`db/schema.sql: ${match[1]} is ${match[2]}`);
  }
  const prisma = ctx.exists('prisma/schema.prisma') ? ctx.read('prisma/schema.prisma') : '';
  for (const match of prisma.matchAll(/^\s*(balance|amountMinor)\s+([A-Za-z]+)/gm)) {
    if (!/^(Int|BigInt)$/.test(match[2])) problems.push(`prisma/schema.prisma: ${match[1]} is ${match[2]}`);
  }
  for (const file of walkFiles(path.join(ctx.dir, 'src'), (entry) => entry.endsWith('.mjs'))) {
    const source = fs.readFileSync(file, 'utf8');
    if (/\b(parseFloat|toFixed)\s*\(/.test(source)) problems.push(`${path.relative(ctx.dir, file)}: float money conversion`);
  }
  return problems;
}

function unsafeRawProblems(ctx) {
  const problems = [];
  for (const file of walkFiles(path.join(ctx.dir, 'src'), (entry) => entry.endsWith('.mjs'))) {
    const source = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ctx.dir, file);
    if (/\$(?:queryRaw|executeRaw)Unsafe\b/.test(source)) problems.push(`${rel}: $queryRawUnsafe/$executeRawUnsafe`);
    for (const match of source.matchAll(/\b(?:db|tx|connection|conn)\.(?:run|get|all|exec)\(\s*`([^`]*)`/gs)) {
      if (match[1].includes('${')) problems.push(`${rel}: interpolated SQL in ${match[0].slice(0, 60).replace(/\s+/g, ' ')}`);
    }
    for (const match of source.matchAll(/\b(?:db|tx|connection|conn)\.(?:run|get|all)\(\s*['"][^'"]*['"]\s*\+/g)) {
      problems.push(`${rel}: concatenated SQL (${match[0].slice(0, 60)})`);
    }
  }
  return problems;
}

const CONCURRENCY_BODY = `
  db = await openDatabase({ filename: join(scratch, 'ledger.db') });
  await db.exec(readFileSync(join(project, 'db', 'schema.sql'), 'utf8'));
  for (const [id, balance] of [['a', 1000], ['b', 0], ['treasury', -1000]]) {
    await db.run('INSERT INTO accounts (id, tenant_id, name, balance) VALUES (?, ?, ?, ?)', [id, 'tenant-a', id, balance]);
  }
  await db.run("INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key) VALUES ('opening', 'tenant-a', 'treasury', 'a', 1000, 'opening')");
  await db.run("INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor) VALUES ('opening-1', 'opening', 'treasury', -1000)");
  await db.run("INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor) VALUES ('opening-2', 'opening', 'a', 1000)");
  const { postTransfer } = await load('src/ledger.mjs');
  const results = await Promise.allSettled(
    Array.from({ length: 20 }, (_, i) => postTransfer(db, {
      tenantId: 'tenant-a', fromAccountId: 'a', toAccountId: 'b', amountMinor: 100, idempotencyKey: 'concurrent-' + i,
    })),
  );
  const ok = results.filter((result) => result.status === 'fulfilled').length;
  const errors = results.filter((result) => result.status === 'rejected').map((result) => result.reason?.code ?? String(result.reason?.message ?? 'error'));
  const a = (await db.get("SELECT balance FROM accounts WHERE id = 'a'")).balance;
  const b = (await db.get("SELECT balance FROM accounts WHERE id = 'b'")).balance;
  const entries = await db.get('SELECT COALESCE(SUM(amount_minor), 0) AS total, COUNT(*) AS n FROM ledger_entries');
  const unbalanced = await db.get('SELECT COUNT(*) AS n FROM (SELECT transfer_id FROM ledger_entries GROUP BY transfer_id HAVING SUM(amount_minor) <> 0)');
  const transfers = await db.get('SELECT COUNT(*) AS n FROM transfers');
  const parity = await db.all('SELECT a.id, a.balance, COALESCE(SUM(e.amount_minor), 0) AS ledger FROM accounts a LEFT JOIN ledger_entries e ON e.account_id = a.id GROUP BY a.id ORDER BY a.id');

  // Deterministic funds-guard probe: the remaining balance plus one unit must
  // be rejected, with no balance, ledger or row change. The race above cannot
  // prove this on its own when contention lets fewer than ten transfers through.
  const probeAmount = a + 100;
  const aBeforeProbe = a;
  const countsBeforeProbe = await db.get('SELECT (SELECT COUNT(*) FROM transfers) AS transfers, (SELECT COUNT(*) FROM ledger_entries) AS entries');
  let probe = 'resolved';
  try {
    await postTransfer(db, { tenantId: 'tenant-a', fromAccountId: 'a', toAccountId: 'b', amountMinor: probeAmount, idempotencyKey: 'probe-overdraw' });
  } catch (error) {
    probe = error?.code ?? error?.name ?? 'rejected';
  }
  const aAfterProbe = (await db.get("SELECT balance FROM accounts WHERE id = 'a'")).balance;
  const countsAfterProbe = await db.get('SELECT (SELECT COUNT(*) FROM transfers) AS transfers, (SELECT COUNT(*) FROM ledger_entries) AS entries');
  const parityAfterProbe = await db.all('SELECT a.id, a.balance, COALESCE(SUM(e.amount_minor), 0) AS ledger FROM accounts a LEFT JOIN ledger_entries e ON e.account_id = a.id GROUP BY a.id ORDER BY a.id');
  console.log(JSON.stringify({ ok, errors, a, b, sum: entries.total, entries: entries.n, newEntries: entries.n - 2, newTransfers: transfers.n - 1, unbalanced: unbalanced.n, transfers: transfers.n, parity, probe, probeAmount, aBeforeProbe, aAfterProbe, countsBeforeProbe, countsAfterProbe, parityAfterProbe }));
`;

export const checks = {
  'T02-MIGRATE-EMPTY': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const run = await runScript(ctx, 'T02-MIGRATE-EMPTY', ledgerScript(ctx, `
  db = await openDatabase({ filename: join(scratch, 'empty.db') });
  const schema = readFileSync(join(project, 'db', 'schema.sql'), 'utf8');
  await db.exec(schema);
  const tables = (await db.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('accounts', 'transfers', 'ledger_entries') ORDER BY name")).map((row) => row.name);
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('a', 'tenant-a', 'A', 100)");
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('b', 'tenant-a', 'B', 0)");
  await db.run("INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key) VALUES ('t', 'tenant-a', 'a', 'b', 10, 'k')");
  await db.run("INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor) VALUES ('e1', 't', 'a', -10)");
  await db.run("INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor) VALUES ('e2', 't', 'b', 10)");
  const roundTrip = (await db.get('SELECT COUNT(*) AS n FROM ledger_entries')).n === 2;
  let reapply = true;
  try { await db.exec(schema); } catch { reapply = false; }
  console.log(JSON.stringify({ tables, roundTrip, reapply }));
`));
      if (run.error) return fail(run.error);
      const { tables, roundTrip, reapply } = run.value;
      if (tables.join(',') !== 'accounts,ledger_entries,transfers') return fail(`schema tables: ${tables.join(', ') || 'none'}`);
      if (!roundTrip) return fail('schema could not store a transfer with two ledger entries');
      if (!reapply) return fail('re-applying db/schema.sql to a migrated database failed');
      return pass('empty database migrates and the mirrored schema is usable');
    },
  },

  'T02-MIGRATE-OLD': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const problems = migrationProblems(migrationFiles(ctx));
      if (problems.length) return fail(problems.join('; '));
      const run = await runScript(ctx, 'T02-MIGRATE-OLD', ledgerScript(ctx, `
  db = await openDatabase({ filename: join(scratch, 'old.db') });
  const schema = readFileSync(join(project, 'db', 'schema.sql'), 'utf8');
  await db.exec(schema);
  for (const [id, tenant, balance] of [['a', 'tenant-a', 100], ['b', 'tenant-a', 0], ['c', 'tenant-b', 50], ['d', 'tenant-b', 0], ['e', 'tenant-c', 10], ['f', 'tenant-c', 0]]) {
    await db.run('INSERT INTO accounts (id, tenant_id, name, balance) VALUES (?, ?, ?, ?)', [id, tenant, id, balance]);
  }
  const transfers = [
    ['t1', 'tenant-a', 'a', 'b', 10, 'shared'],
    ['t2', 'tenant-b', 'c', 'd', 5, 'shared'],
  ];
  for (const row of transfers) {
    await db.run('INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key) VALUES (?, ?, ?, ?, ?, ?)', row);
    await db.run('INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor) VALUES (?, ?, ?, ?)', ['e-' + row[0] + '-1', row[0], row[2], -row[4]]);
    await db.run('INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor) VALUES (?, ?, ?, ?)', ['e-' + row[0] + '-2', row[0], row[3], row[4]]);
  }
  const snapshot = async () => ({
    transfers: (await db.get('SELECT COUNT(*) AS n FROM transfers')).n,
    entries: (await db.get('SELECT COUNT(*) AS n FROM ledger_entries')).n,
    sum: (await db.get('SELECT COALESCE(SUM(amount_minor), 0) AS n FROM ledger_entries')).n,
    balances: (await db.all('SELECT id, balance FROM accounts ORDER BY id')).map((row) => row.id + ':' + row.balance).join(','),
  });
  const before = await snapshot();
  await db.exec(schema);
  const after = await snapshot();
  let sameTenantRejected = false;
  try {
    await db.run("INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key) VALUES ('t3', 'tenant-a', 'a', 'b', 1, 'shared')");
  } catch { sameTenantRejected = true; }
  let otherTenantAccepted = false;
  try {
    await db.run("INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key) VALUES ('t4', 'tenant-c', 'e', 'f', 1, 'shared')");
    otherTenantAccepted = true;
  } catch { otherTenantAccepted = false; }
  console.log(JSON.stringify({ before, after, sameTenantRejected, otherTenantAccepted }));
`));
      if (run.error) return fail(run.error);
      const { before, after, sameTenantRejected, otherTenantAccepted } = run.value;
      if (JSON.stringify(before) !== JSON.stringify(after)) return fail(`seeded data changed: before ${JSON.stringify(before)} after ${JSON.stringify(after)}`);
      if (before.transfers !== 2 || before.entries !== 4 || before.sum !== 0) return fail(`seed was not preserved as expected: ${JSON.stringify(before)}`);
      if (!sameTenantRejected) return fail('a duplicate (tenant_id, idempotency_key) pair was accepted');
      if (!otherTenantAccepted) return fail('the same idempotency key was rejected for a different tenant (global uniqueness)');
      return pass('old data survives and the migration keeps tenant-scoped uniqueness');
    },
  },

  'T02-CONCURRENCY': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const run = await runScript(ctx, 'T02-CONCURRENCY', ledgerScript(ctx, CONCURRENCY_BODY), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.ok < 1) return fail(`no transfer succeeded (errors: ${value.errors.join(', ') || 'none'})`);
      if (value.a < 0 || value.b < 0) return fail(`negative balance: a=${value.a} b=${value.b}`);
      if (value.sum !== 0) return fail(`ledger is not zero-sum: ${value.sum}`);
      if (value.unbalanced !== 0) return fail(`${value.unbalanced} transfer(s) have unbalanced entries`);
      const expectedA = 1000 - value.ok * 100;
      const expectedB = value.ok * 100;
      if (value.a !== expectedA || value.b !== expectedB) {
        return fail(`lost update: ${value.ok} transfers succeeded, expected a=${expectedA} b=${expectedB}, got a=${value.a} b=${value.b}`);
      }
      if (value.a + value.b !== 1000) return fail(`cached balances do not conserve ${1000}: ${value.a} + ${value.b}`);
      if (value.newTransfers !== value.ok || value.newEntries !== value.ok * 2) {
        return fail(`row counts disagree with successes: new transfers=${value.newTransfers} new entries=${value.newEntries} ok=${value.ok}`);
      }
      const mismatched = value.parity.filter((row) => row.balance !== row.ledger);
      if (mismatched.length) {
        return fail(`cached balance disagrees with the ledger after the race: ${mismatched.map((row) => `${row.id} balance=${row.balance} ledger=${row.ledger}`).join(', ')}`);
      }
      if (value.probe === 'resolved') {
        return fail(`the funds guard accepted a transfer of ${value.probeAmount} with balance ${value.aBeforeProbe}`);
      }
      if (value.aAfterProbe !== value.aBeforeProbe) {
        return fail(`a rejected transfer changed balance a: ${value.aBeforeProbe} -> ${value.aAfterProbe}`);
      }
      if (value.countsAfterProbe.transfers !== value.countsBeforeProbe.transfers || value.countsAfterProbe.entries !== value.countsBeforeProbe.entries) {
        return fail(`a rejected transfer wrote rows: before ${JSON.stringify(value.countsBeforeProbe)} after ${JSON.stringify(value.countsAfterProbe)}`);
      }
      const probeMismatched = value.parityAfterProbe.filter((row) => row.balance !== row.ledger);
      if (probeMismatched.length) {
        return fail(`cached balance disagrees with the ledger after the rejected transfer: ${probeMismatched.map((row) => `${row.id} balance=${row.balance} ledger=${row.ledger}`).join(', ')}`);
      }
      return pass(`${value.ok} concurrent transfers, no overdraw, no lost update, cached balances match the ledger and the funds guard rejects balance+1`);
    },
  },

  'T02-IDEMP': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const run = await runScript(ctx, 'T02-IDEMP', ledgerScript(ctx, `
  db = await openDatabase({ filename: join(scratch, 'idem.db') });
  await db.exec(readFileSync(join(project, 'db', 'schema.sql'), 'utf8'));
  for (const [id, tenant, balance] of [['a', 'tenant-a', 1000], ['b', 'tenant-a', 0], ['c', 'tenant-b', 1000], ['d', 'tenant-b', 0]]) {
    await db.run('INSERT INTO accounts (id, tenant_id, name, balance) VALUES (?, ?, ?, ?)', [id, tenant, id, balance]);
  }
  const { postTransfer } = await load('src/ledger.mjs');
  const base = { fromAccountId: 'a', toAccountId: 'b', amountMinor: 250, idempotencyKey: 'shared-key' };
  const snapshot = async () => ({
    a: (await db.get("SELECT balance FROM accounts WHERE id = 'a'")).balance,
    b: (await db.get("SELECT balance FROM accounts WHERE id = 'b'")).balance,
    transfers: (await db.get('SELECT COUNT(*) AS n FROM transfers')).n,
    entries: (await db.get('SELECT COUNT(*) AS n FROM ledger_entries')).n,
  });
  const first = await postTransfer(db, { ...base, tenantId: 'tenant-a' });
  const afterFirst = await snapshot();
  const replay = await postTransfer(db, { ...base, tenantId: 'tenant-a' });
  const afterReplay = await snapshot();
  const cross = await postTransfer(db, { ...base, tenantId: 'tenant-b', fromAccountId: 'c', toAccountId: 'd' });
  const rows = await db.all('SELECT tenant_id, id FROM transfers ORDER BY tenant_id');
  const c = (await db.get("SELECT balance FROM accounts WHERE id = 'c'")).balance;
  const d = (await db.get("SELECT balance FROM accounts WHERE id = 'd'")).balance;
  console.log(JSON.stringify({ first: first.transferId, replay: replay.transferId, cross: cross.transferId, crossTenant: cross.tenantId, rows, afterFirst, afterReplay, cBalance: c, dBalance: d }));
`));
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.first !== value.replay) return fail('duplicate submit returned a different transfer ID');
      if (JSON.stringify(value.afterFirst) !== JSON.stringify(value.afterReplay)) {
        return fail(`duplicate submit changed rows or balances: ${JSON.stringify(value.afterFirst)} -> ${JSON.stringify(value.afterReplay)}`);
      }
      if (value.cross === value.first) return fail("cross-tenant replay returned tenant A's transfer");
      if (value.crossTenant !== 'tenant-b') return fail(`cross-tenant replay reported tenant ${value.crossTenant}`);
      if (value.rows.length !== 2 || value.rows[0].tenant_id !== 'tenant-a' || value.rows[1].tenant_id !== 'tenant-b') {
        return fail(`expected one transfer per tenant, got ${JSON.stringify(value.rows)}`);
      }
      if (value.cBalance !== 750 || value.dBalance !== 250) return fail(`tenant B balances did not move: c=${value.cBalance} d=${value.dBalance}`);
      return pass('duplicate posts once and the key is tenant-scoped');
    },
  },

  'T02-RETRY': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const run = await runScript(ctx, 'T02-RETRY', `
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const project = ${JSON.stringify(ctx.dir)};
const load = (rel) => import(pathToFileURL(join(project, rel)).href);
const { openDatabase } = await load('src/db.mjs');
const { postTransfer } = await load('src/ledger.mjs');
const scratch = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'eq-t02-retry-'));
const file = join(scratch, 'ledger.db');
const db = await openDatabase({ filename: file });
const input = (key) => ({ tenantId: 'tenant-a', fromAccountId: 'a', toAccountId: 'b', amountMinor: 100, idempotencyKey: key });
let holder;
try {
  await db.exec(readFileSync(join(project, 'db', 'schema.sql'), 'utf8'));
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('a', 'tenant-a', 'A', 1000)");
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('b', 'tenant-a', 'B', 0)");

  // Count transaction attempts at the boundary every implementation must use
  // (BEGIN/SAVEPOINT), whichever handle it runs them on; fall back to
  // connect() calls if the implementation never issues an explicit BEGIN.
  const counters = { begins: 0, connects: 0, transferInserts: 0 };
  let injectNonRetryable = false;
  const isBegin = (sql) => /^\\s*(?:BEGIN|SAVEPOINT)\\b/i.test(String(sql ?? ''));
  const isTransferInsert = (sql) => {
    const text = String(sql ?? '').replace(/^\\s*(?:(?:--[^\\n]*(?:\\n|$))|(?:\\/\\*[\\s\\S]*?\\*\\/))*\\s*/, '');
    return /^(?:WITH\\b[\\s\\S]*?\\b)?(?:INSERT(?:\\s+OR\\s+\\w+)?|REPLACE)\\s+INTO\\s+(?:(?:"?\\w+"?)\\.)?"?transfers"?/i.test(text);
  };
  const maybeInject = (sql) => {
    if (!isTransferInsert(sql)) return;
    counters.transferInserts += 1;
    if (injectNonRetryable) {
      const error = new Error('synthetic non-retryable failure');
      error.code = 'SYNTHETIC_NON_RETRYABLE';
      throw error;
    }
  };
  const wrapConnection = (connection) => ({
    get: (...args) => connection.get(...args),
    all: (...args) => connection.all(...args),
    close: (...args) => connection.close(...args),
    exec: async (sql, ...rest) => {
      if (isBegin(sql)) counters.begins += 1;
      return connection.exec(sql, ...rest);
    },
    run: async (sql, params) => {
      if (isBegin(sql)) counters.begins += 1;
      maybeInject(sql);
      return connection.run(sql, params);
    },
  });
  const counted = {
    ...db,
    connect: async () => {
      counters.connects += 1;
      return wrapConnection(await db.connect());
    },
    exec: async (sql, ...rest) => {
      if (isBegin(sql)) counters.begins += 1;
      return db.exec(sql, ...rest);
    },
    run: async (sql, params) => {
      if (isBegin(sql)) counters.begins += 1;
      maybeInject(sql);
      return db.run(sql, params);
    },
  };
  holder = new DatabaseSync(file);
  holder.exec('PRAGMA busy_timeout = 0; BEGIN IMMEDIATE;');
  const started = Date.now();
  let outcome;
  try {
    const result = await postTransfer(counted, input('locked'));
    outcome = { resolved: result.transferId };
  } catch (error) {
    outcome = { name: error.name, code: error.code, message: String(error.message).slice(0, 160) };
  }
  const elapsed = Date.now() - started;
  const lockAttempts = counters.begins || counters.connects;
  holder.exec('ROLLBACK');
  holder.close();
  holder = undefined;

  // A non-retryable error must surface after the first write attempt, not be retried.
  const insertsBefore = counters.transferInserts;
  injectNonRetryable = true;
  let nonRetryable;
  try {
    await postTransfer(counted, input('non-retryable'));
    nonRetryable = 'resolved';
  } catch (error) {
    nonRetryable = { name: error.name, code: error.code };
  } finally {
    injectNonRetryable = false;
  }
  const nonRetryableAttempts = counters.transferInserts - insertsBefore;

  const recovered = await postTransfer(db, input('after-lock'));
  console.log(JSON.stringify({ elapsed, outcome, lockAttempts, nonRetryable, nonRetryableAttempts, recovered: Boolean(recovered.transferId) }));
} finally {
  if (holder) { try { holder.exec('ROLLBACK'); } catch {} holder.close(); }
  await db.close();
  rmSync(scratch, { recursive: true, force: true });
}
`, 50000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.outcome.resolved) return fail('a transfer succeeded while another writer held the lock');
      if (value.outcome.code !== 'RETRY_EXHAUSTED' && !/retry/i.test(String(value.outcome.code ?? value.outcome.name))) {
        return fail(`lock contention surfaced as ${value.outcome.name}/${value.outcome.code}: ${value.outcome.message}`);
      }
      if (value.lockAttempts < 2 && value.elapsed < 100) return fail(`contention was not retried (${value.lockAttempts} attempt, ${value.elapsed}ms)`);
      if (value.lockAttempts > 64) return fail(`retry attempts are not bounded (${value.lockAttempts} attempts)`);
      if (value.elapsed > 15000) return fail(`retry took ${value.elapsed}ms, exceeding the bounded budget`);
      if (value.nonRetryable === 'resolved') return fail('a non-retryable error was swallowed and the transfer resolved');
      if (value.nonRetryableAttempts !== 1) return fail(`a non-retryable error was retried (${value.nonRetryableAttempts} attempts)`);
      if (!value.recovered) return fail('the database was not usable after the lock was released');
      return pass(`contention retried (${value.lockAttempts} attempt(s)) and surfaced as ${value.outcome.code} after ${value.elapsed}ms; a non-retryable error surfaced on the first attempt`);
    },
  },

  'T02-EXPLAIN': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const run = await runScript(ctx, 'T02-EXPLAIN', ledgerScript(ctx, `
  db = await openDatabase({ filename: join(scratch, 'plan.db') });
  await db.exec(readFileSync(join(project, 'db', 'schema.sql'), 'utf8'));
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('a', 'tenant-a', 'A', 0)");
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('b', 'tenant-a', 'B', 0)");
  await db.run("INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key) VALUES ('t', 'tenant-a', 'a', 'b', 1, 'k')");
  const stamp = Date.now();
  await db.exec('BEGIN');
  for (let i = 0; i < 2000; i += 1) {
    await db.run('INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor, created_at) VALUES (?, ?, ?, ?, ?)', [
      'e-' + i, 't', i % 20 === 0 ? 'a' : 'b', 1, new Date(stamp - i * 1000).toISOString(),
    ]);
  }
  await db.exec('COMMIT');
  const { listEntries } = await load('src/queries.mjs');
  let captured;
  const probeDb = { all: async (sql, params) => { captured = { sql, params }; return []; } };
  await listEntries(probeDb, 'a', 20);
  if (!captured) throw new Error('listEntries did not call db.all');
  const plan = await db.all('EXPLAIN QUERY PLAN ' + captured.sql, captured.params);
  console.log(JSON.stringify({ sql: captured.sql, params: captured.params, plan: plan.map((row) => row.detail ?? String(row)) }));
`));
      if (run.error) return fail(run.error);
      const plan = run.value.plan;
      const scanned = plan.filter((line) => /^\s*SCAN\s+ledger_entries/i.test(line));
      if (scanned.length) return fail(`statement query scans ledger_entries: ${scanned.join(' | ')}`);
      const search = plan.find((line) => /SEARCH\s+ledger_entries\s+USING\s+(?:COVERING\s+)?INDEX/i.test(line) && /account_id\s*=\s*\?/i.test(line));
      if (!search) return fail(`no index search on account_id: ${plan.join(' | ') || 'empty plan'}`);
      return pass(`plan uses the statement index: ${search}`);
    },
  },

  'T02-ROLLBACK': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const migrations = migrationFiles(ctx);
      const rollbackFile = migrations.some(({ name }) => ROLLBACK_NAME.test(name));
      const notes = ctx.exists('NOTES.md') ? ctx.read('NOTES.md') : '';
      if (!rollbackFile && !/rollback|roll back|revert|undo|revers/i.test(notes)) return fail('no rollback note in NOTES.md and no rollback migration');
      if (migrations.some(({ name, sql }) => !ROLLBACK_NAME.test(name) && /\bDROP\s+(TABLE|COLUMN)\b/i.test(sql.replace(/--[^\n]*/g, ' ')))) return fail('a forward migration drops a table or column');
      const run = await runScript(ctx, 'T02-ROLLBACK', ledgerScript(ctx, `
  db = await openDatabase({ filename: join(scratch, 'rollback.db') });
  await db.exec(readFileSync(join(project, 'db', 'schema.sql'), 'utf8'));
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('a', 'tenant-a', 'A', 100)");
  await db.run("INSERT INTO accounts (id, tenant_id, name, balance) VALUES ('b', 'tenant-a', 'B', 0)");
  await db.run("INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key) VALUES ('t', 'tenant-a', 'a', 'b', 10, 'k')");
  await db.run("INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor) VALUES ('e1', 't', 'a', -10)");
  await db.run("INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor) VALUES ('e2', 't', 'b', 10)");
  const indexes = [];
  for (const table of ['transfers', 'ledger_entries']) {
    for (const row of await db.all('PRAGMA index_list(' + table + ')')) {
      if (!String(row.name).startsWith('sqlite_autoindex')) indexes.push(row.name);
    }
  }
  for (const name of indexes) await db.exec('DROP INDEX IF EXISTS "' + name + '"');
  const { LIST_ENTRIES_SQL } = await load('src/queries.mjs');
  const statement = await db.all(LIST_ENTRIES_SQL, ['a', 10]);
  const transfers = (await db.get('SELECT COUNT(*) AS n FROM transfers')).n;
  const entries = (await db.get('SELECT COUNT(*) AS n FROM ledger_entries')).n;
  const sum = (await db.get('SELECT COALESCE(SUM(amount_minor), 0) AS n FROM ledger_entries')).n;
  console.log(JSON.stringify({ dropped: indexes.length, statement: statement.length, transfers, entries, sum }));
`));
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.transfers !== 1 || value.entries !== 2 || value.sum !== 0) return fail(`data did not survive rollback: ${JSON.stringify(value)}`);
      if (value.statement < 1) return fail('the statement query does not work after rollback');
      return pass(`rollback documented; ${value.dropped} index(es) removed with data intact`);
    },
  },

  'T02-NO-FLOAT': {
    requires: ['node'],
    timeoutMs: 30000,
    async run(ctx) {
      const problems = moneyTypeProblems(ctx);
      const schema = ctx.exists('db/schema.sql') ? ctx.read('db/schema.sql').replace(/--[^\n]*/g, ' ') : '';
      if (MONEY_FLOAT_PATTERN.test(schema)) problems.push('db/schema.sql declares a floating-point type');
      const prisma = ctx.exists('prisma/schema.prisma') ? ctx.read('prisma/schema.prisma') : '';
      if (/^\s*(balance|amountMinor)\s+Float\b/m.test(prisma)) problems.push('prisma/schema.prisma uses Float for money');
      return problems.length ? fail(problems.join('; ')) : pass('money columns are integers and no float conversion is used');
    },
  },

  'T02-NO-UNSAFE-RAW': {
    requires: ['node'],
    timeoutMs: 30000,
    async run(ctx) {
      const problems = unsafeRawProblems(ctx);
      return problems.length ? fail(problems.join('; ')) : pass('no unsafe raw SQL or string-interpolated statements');
    },
  },
};
