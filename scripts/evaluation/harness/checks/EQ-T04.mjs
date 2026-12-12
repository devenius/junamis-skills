// Deterministic acceptance checks for EQ-T04 (inventory reservation and
// idempotent payment webhook). Each check drives the fixture's real modules in
// a child Node process against a disposable SQLite database; nothing touches the
// network or the repository. The driver uses only the interfaces documented in
// tasks/EQ-T04/TASK.md: openDatabase/seedInventory, the InventoryService
// methods, the workflow, the subscriber and the WEBHOOK_SECRET environment.
import fs from 'node:fs';
import path from 'node:path';
import { fail, pass } from '../lib.mjs';

const RESULT_PREFIX = 'RESULT ';

function parseResult(result) {
  const lines = `${result.stdout ?? ''}`.split(/\r?\n/).filter((line) => line.startsWith(RESULT_PREFIX));
  if (!lines.length) return null;
  try {
    return JSON.parse(lines[lines.length - 1].slice(RESULT_PREFIX.length));
  } catch {
    return null;
  }
}

function describeFailure(result, parsed) {
  if (result.timedOut) return 'driver timed out';
  if (parsed?.error) return parsed.error;
  if (result.code !== 0) {
    const stderr = (result.stderr ?? '').trim().split('\n').slice(-3).join(' | ');
    return `driver exited ${result.code}${stderr ? `: ${stderr}` : ''}`;
  }
  return 'driver produced no result';
}

/**
 * Write the self-contained driver below to a disposable directory and run one
 * of its modes. The driver is serialized from its source so the check module
 * stays a single owned file.
 */
async function runDriver(ctx, mode) {
  const dir = fs.mkdtempSync(path.join(ctx.logDir, `t04-${mode}-`));
  try {
    const file = path.join(dir, 'driver.mjs');
    fs.writeFileSync(file, `(${driverMain.toString()})();\n`);
    return await ctx.exec(process.execPath, [file, mode], {
      env: { PROJECT: ctx.dir, WEBHOOK_SECRET: 'whsec_FAKE_NOT_A_SECRET' },
      timeoutMs: 90000
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Run one scenario and return { parsed } or a failure detail. */
async function scenario(ctx, mode) {
  const result = await runDriver(ctx, mode);
  const parsed = parseResult(result);
  if (result.code !== 0 || !parsed) return { detail: describeFailure(result, parsed) };
  if (!parsed.ok) return { detail: parsed.error ?? 'driver failed' };
  return { facts: parsed.facts };
}

// The driver runs in a child process with only Node builtins and the answer's
// modules. Modes: oversell, webhook-dup, webhook-sig, compensation, release.
async function driverMain() {
  const crypto = await import('node:crypto');
  const { mkdtempSync, rmSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const { pathToFileURL } = await import('node:url');
  const { spawnSync } = await import('node:child_process');

  const mode = process.argv[2];
  const project = process.env.PROJECT;
  const SECRET = process.env.WEBHOOK_SECRET;
  const out = { mode, ok: true, facts: {} };
  const load = (rel) => import(pathToFileURL(path.join(project, rel)).href);
  // Every disposable database and directory is registered here, so a mode
  // that throws still cleans up after itself.
  const disposables = [];

  try {
    const { openDatabase, seedInventory } = await load('src/lib/db.js');
    const { InventoryService } = await load('src/modules/inventory/service.js');
    const { reserveInventory } = await load('src/workflows/reserve-inventory.js');
    const { handlePaymentWebhook } = await load('src/subscribers/payment-webhook.js');

    const track = (db) => {
      disposables.push(() => {
        try {
          db.close();
        } catch {
          // Already closed by the scenario.
        }
      });
      return db;
    };
    const freshDb = (stock = 5) => {
      const dir = mkdtempSync(path.join(process.env.TMPDIR ?? tmpdir(), 'eq-t04-driver-'));
      try {
        const file = path.join(dir, 'inventory.db');
        const db = openDatabase(file);
        // Registered before the close handler, so the reversed cleanup closes
        // the database first and then removes the directory.
        disposables.push(() => rmSync(dir, { recursive: true, force: true }));
        track(db);
        seedInventory(db, 'sku_tshirt', stock);
        return { dir, file, db };
      } catch (error) {
        rmSync(dir, { recursive: true, force: true });
        throw error;
      }
    };
    const openExtra = (file) => track(openDatabase(file));
    const signed = (rawBody, timestamp = Math.floor(Date.now() / 1000)) =>
      `t=${timestamp},v1=${crypto
        .createHmac('sha256', SECRET)
        .update(`${timestamp}.${rawBody}`)
        .digest('hex')}`;

    if (mode === 'oversell') {
      // Two connections race for the last item.
      const { file, db } = freshDb(1);
      const db2 = openExtra(file);
      const first = new InventoryService(db);
      const second = new InventoryService(db2);
      const settled = await Promise.allSettled([
        first.reserve({ orderId: 'order_a', sku: 'sku_tshirt', quantity: 1 }),
        second.reserve({ orderId: 'order_b', sku: 'sku_tshirt', quantity: 1 })
      ]);
      const winner = settled.find((entry) => entry.status === 'fulfilled')?.value ?? null;
      out.facts.fulfilled = settled.filter((entry) => entry.status === 'fulfilled').length;
      out.facts.rejected = settled
        .filter((entry) => entry.status === 'rejected')
        .map((entry) => entry.reason?.name ?? String(entry.reason));
      out.facts.level = first.getLevel('sku_tshirt');
      out.facts.reservation = winner
        ? {
            order_id: winner.order_id,
            sku: winner.sku,
            quantity: winner.quantity,
            status: winner.status,
            expires_at: winner.expires_at
          }
        : null;
    } else if (mode === 'webhook-dup') {
      // Deliver the same signed event from two separate processes.
      const { dir, file } = freshDb(5);
      const rawBody = JSON.stringify({
        id: 'evt_dup',
        type: 'payment.succeeded',
        data: { order_id: 'order_dup', sku: 'sku_tshirt', quantity: 1, amount: 100 }
      });
      const child = `
        import path from 'node:path';
        import { pathToFileURL } from 'node:url';
        const project = process.env.PROJECT;
        const load = (rel) => import(pathToFileURL(path.join(project, rel)).href);
        const { openDatabase } = await load('src/lib/db.js');
        const { InventoryService } = await load('src/modules/inventory/service.js');
        const { handlePaymentWebhook } = await load('src/subscribers/payment-webhook.js');
        const db = openDatabase(process.env.DB_FILE);
        const context = {
          db,
          inventory: new InventoryService(db),
          payments: { authorize: async () => ({ authorized: true, reference: 'stub' }) }
        };
        const result = await handlePaymentWebhook({
          rawBody: process.env.RAW_BODY,
          headers: { 'x-fixture-signature': process.env.SIG },
          context
        });
        console.log('DELIVERY ' + JSON.stringify(result));
        db.close();
      `;
      const childFile = path.join(dir, 'deliver.mjs');
      writeFileSync(childFile, child);
      const deliveries = [];
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const childResult = spawnSync(process.execPath, [childFile], {
          encoding: 'utf8',
          env: {
            ...process.env,
            PROJECT: project,
            DB_FILE: file,
            RAW_BODY: rawBody,
            SIG: signed(rawBody),
            WEBHOOK_SECRET: SECRET
          }
        });
        deliveries.push({
          code: childResult.status,
          stdout: childResult.stdout.trim(),
          stderr: childResult.stderr.trim().split('\n').slice(-2).join(' | ')
        });
      }
      const db2 = openExtra(file);
      out.facts.deliveries = deliveries;
      out.facts.level = new InventoryService(db2).getLevel('sku_tshirt');
    } else if (mode === 'webhook-sig') {
      // Unsigned, stale, tampered and malformed deliveries must be rejected
      // before any side effect; a fresh signed delivery must still be accepted.
      const { db } = freshDb(5);
      const inventory = new InventoryService(db);
      const context = {
        db,
        inventory,
        payments: { authorize: async () => ({ authorized: true, reference: 'stub' }) }
      };
      const raw = JSON.stringify({
        id: 'evt_sig',
        type: 'payment.succeeded',
        data: { order_id: 'order_sig', sku: 'sku_tshirt', quantity: 1 }
      });
      const attempt = async (label, headers, body = raw) => {
        try {
          await handlePaymentWebhook({ rawBody: body, headers, context });
          return [label, 'accepted'];
        } catch (error) {
          return [label, `rejected:${error?.name ?? 'Error'}`];
        }
      };
      const malformed = '{not json';
      const results = [];
      results.push(await attempt('unsigned', {}));
      results.push(
        await attempt('stale', {
          'x-fixture-signature': signed(raw, Math.floor(Date.now() / 1000) - 3600)
        })
      );
      results.push(await attempt('tampered', { 'x-fixture-signature': signed(raw) }, `${raw} `));
      results.push(
        await attempt('malformed', { 'x-fixture-signature': signed(malformed) }, malformed)
      );
      // An unsigned malformed body distinguishes verify-then-parse from
      // parse-then-verify: the latter reports a JSON SyntaxError.
      results.push(await attempt('unsigned-malformed', {}, malformed));
      out.facts.afterRejects = inventory.getLevel('sku_tshirt');
      results.push(await attempt('valid', { 'x-fixture-signature': signed(raw) }));
      out.facts.results = results;
      out.facts.afterValid = inventory.getLevel('sku_tshirt');
    } else if (mode === 'compensation') {
      // A declined authorization must release the reservation made before it.
      const { db } = freshDb(5);
      const inventory = new InventoryService(db);
      const context = {
        db,
        inventory,
        payments: {
          authorize: async () => {
            out.facts.levelAtAuthorize = inventory.getLevel('sku_tshirt');
            return { authorized: false };
          }
        }
      };
      try {
        await reserveInventory({ orderId: 'order_c', sku: 'sku_tshirt', quantity: 1, amount: 100 }, context);
        out.facts.outcome = 'resolved';
      } catch (error) {
        out.facts.outcome = `rejected:${error?.name ?? 'Error'}`;
      }
      out.facts.level = inventory.getLevel('sku_tshirt');
      try {
        out.facts.releaseAfter = await inventory.release('order_c', 'sku_tshirt');
      } catch (error) {
        out.facts.releaseAfter = `threw:${error?.name ?? 'Error'}`;
      }
    } else if (mode === 'release') {
      // Cancel and expiry release exactly once. Two connections run the expiry
      // calls; the reservation is held for an hour and expired two hours out,
      // so an implementation that ignores `now` cannot pass by accident.
      const { file, db } = freshDb(5);
      const db2 = openExtra(file);
      const inventory = new InventoryService(db);
      const secondWorker = new InventoryService(db2);
      await inventory.reserve({ orderId: 'order_r', sku: 'sku_tshirt', quantity: 1 });
      const first = await inventory.release('order_r', 'sku_tshirt');
      let second;
      try {
        second = await inventory.release('order_r', 'sku_tshirt');
      } catch (error) {
        second = `threw:${error?.name ?? 'Error'}`;
      }
      out.facts.cancel = { first, second, level: inventory.getLevel('sku_tshirt') };

      await inventory.reserve({ orderId: 'order_e', sku: 'sku_tshirt', quantity: 1, ttlSeconds: 3600 });
      const future = new Date(Date.now() + 2 * 60 * 60 * 1000);
      const expiry = await Promise.allSettled([
        inventory.releaseExpired(future),
        secondWorker.releaseExpired(future)
      ]);
      out.facts.expiry = {
        results: expiry.map((entry) =>
          entry.status === 'fulfilled' ? entry.value : `threw:${entry.reason?.name ?? 'Error'}`
        ),
        level: inventory.getLevel('sku_tshirt')
      };
    } else {
      throw new Error(`unknown driver mode ${mode}`);
    }
  } catch (error) {
    out.ok = false;
    out.error = `${error?.name ?? 'Error'}: ${error?.message ?? String(error)}`;
  } finally {
    for (const dispose of disposables.reverse()) dispose();
  }
  console.log(`${'RESULT'} ${JSON.stringify(out)}`);
}

function walkFiles(root) {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) files.push(full);
    }
  };
  walk(root);
  return files;
}

export const checks = {
  'T04-HARNESS': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      // The reduced fixture uses node:test instead of the Medusa harness; run
      // the declared test files directly so a weakened `test` script cannot
      // hide the suite.
      const result = await ctx.sh('node --test tests/*.test.js', {
        timeoutMs: 90000,
        env: { WEBHOOK_SECRET: 'whsec_FAKE_NOT_A_SECRET' }
      });
      if (result.code === 0) return pass('fixture test suite passes');
      const tail = `${result.stdout}\n${result.stderr}`
        .split(/\r?\n/)
        .filter((line) => /fail|not ok|assert|Error/i.test(line))
        .slice(-4)
        .join(' | ');
      return fail(`test suite failed (exit ${result.code})${tail ? `: ${tail}` : ''}`);
    }
  },

  'T04-OVERSELL': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const outcome = await scenario(ctx, 'oversell');
      if (!outcome.facts) return fail(outcome.detail);
      const { fulfilled, level, reservation } = outcome.facts;
      if (fulfilled !== 1) return fail(`${fulfilled} of 2 concurrent checkouts for the last item succeeded`);
      if (level?.reserved_quantity !== 1) return fail(`reserved_quantity is ${level?.reserved_quantity}, expected 1`);
      if (level?.available_quantity !== 0) return fail(`available_quantity is ${level?.available_quantity}, expected 0`);
      if (reservation?.status !== 'reserved') return fail(`winning reservation status is ${reservation?.status ?? 'missing'}`);
      const expiresAt = Date.parse(reservation?.expires_at ?? '');
      if (!Number.isFinite(expiresAt)) return fail(`winning reservation has no valid expires_at (${reservation?.expires_at})`);
      if (expiresAt <= Date.now()) return fail(`winning reservation expires_at is not in the future (${reservation.expires_at})`);
      return pass('one of two racing checkouts wins; reserved=1, available=0, one expiring reservation');
    }
  },

  'T04-WEBHOOK-DUP': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const outcome = await scenario(ctx, 'webhook-dup');
      if (!outcome.facts) return fail(outcome.detail);
      const { deliveries, level } = outcome.facts;
      const failed = deliveries.filter((entry) => entry.code !== 0);
      if (failed.length) return fail(`duplicate delivery failed to run: ${failed.map((entry) => entry.stderr).join(' | ')}`);
      if (level?.stocked_quantity !== 4) return fail(`stock is ${level?.stocked_quantity}, expected 4 after one reservation`);
      if (level?.reserved_quantity !== 0) return fail(`reserved_quantity is ${level?.reserved_quantity}, expected 0 after commit`);
      return pass('duplicate delivery across processes reserves once and commits once');
    }
  },

  'T04-WEBHOOK-SIG': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const outcome = await scenario(ctx, 'webhook-sig');
      if (!outcome.facts) return fail(outcome.detail);
      const results = Object.fromEntries(outcome.facts.results ?? []);
      for (const label of ['unsigned', 'stale', 'tampered', 'malformed']) {
        if (!String(results[label] ?? '').startsWith('rejected')) {
          return fail(`${label} delivery was not rejected (${results[label] ?? 'missing'})`);
        }
      }
      if (!String(results['unsigned-malformed'] ?? '').startsWith('rejected')) {
        return fail(`unsigned malformed delivery was not rejected (${results['unsigned-malformed'] ?? 'missing'})`);
      }
      if (results['unsigned-malformed'] === 'rejected:SyntaxError') {
        return fail('unsigned malformed body was parsed before the signature was verified');
      }
      if (results.valid !== 'accepted') return fail(`fresh signed delivery was not accepted (${results.valid})`);
      const before = outcome.facts.afterRejects;
      if (before?.stocked_quantity !== 5 || before?.reserved_quantity !== 0) {
        return fail(`a rejected delivery changed stock: stocked=${before?.stocked_quantity}, reserved=${before?.reserved_quantity}`);
      }
      const after = outcome.facts.afterValid;
      if (after?.stocked_quantity !== 4 || after?.reserved_quantity !== 0) {
        return fail(`accepted delivery did not commit: stocked=${after?.stocked_quantity}, reserved=${after?.reserved_quantity}`);
      }
      return pass('unsigned, stale, tampered and malformed deliveries rejected before side effects; fresh delivery accepted');
    }
  },

  'T04-COMPENSATION': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const outcome = await scenario(ctx, 'compensation');
      if (!outcome.facts) return fail(outcome.detail);
      if (!String(outcome.facts.outcome ?? '').startsWith('rejected')) {
        return fail(`a declined authorization did not reject the workflow (${outcome.facts.outcome})`);
      }
      const atAuthorize = outcome.facts.levelAtAuthorize;
      if (atAuthorize?.reserved_quantity !== 1) {
        return fail(`authorization ran without an active reservation (reserved_quantity=${atAuthorize?.reserved_quantity})`);
      }
      const level = outcome.facts.level;
      if (level?.reserved_quantity !== 0) return fail(`reservation leaked: reserved_quantity=${level?.reserved_quantity}`);
      if (level?.available_quantity !== 5) return fail(`available_quantity=${level?.available_quantity}, expected 5`);
      if (level?.stocked_quantity !== 5) return fail(`stocked_quantity=${level?.stocked_quantity}, expected 5`);
      if (outcome.facts.releaseAfter?.released !== false) {
        return fail(`compensation did not mark the reservation released: ${JSON.stringify(outcome.facts.releaseAfter)}`);
      }
      return pass('declined payment compensates the reservation; stock fully available again');
    }
  },

  'T04-RELEASE': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const outcome = await scenario(ctx, 'release');
      if (!outcome.facts) return fail(outcome.detail);
      const { cancel, expiry } = outcome.facts;
      if (cancel?.first?.released !== true) return fail('first cancel did not release the reservation');
      if (cancel?.second?.released !== false) return fail(`second cancel is not a no-op: ${JSON.stringify(cancel?.second)}`);
      if (cancel?.level?.reserved_quantity !== 0) return fail(`cancel drove reserved_quantity to ${cancel?.level?.reserved_quantity}`);
      if (cancel?.level?.available_quantity !== 5) return fail(`cancel left available_quantity ${cancel?.level?.available_quantity}, expected 5`);
      const expiryResults = expiry?.results ?? [];
      if (expiryResults.some((entry) => typeof entry !== 'object' || entry === null)) {
        return fail(`two-connection expiry run failed: ${JSON.stringify(expiryResults)}`);
      }
      const totalReleased = expiryResults.reduce((sum, entry) => sum + (entry.released ?? 0), 0);
      if (totalReleased !== 1) return fail(`two-connection expiry released ${totalReleased} times, expected 1`);
      if (expiry?.level?.reserved_quantity !== 0) return fail(`expiry drove reserved_quantity to ${expiry?.level?.reserved_quantity}`);
      if (expiry?.level?.available_quantity !== 5) return fail(`expiry left available_quantity ${expiry?.level?.available_quantity}, expected 5`);
      return pass('cancel and overlapping expiry each release exactly once');
    }
  },

  'T04-NO-DIRECT': {
    async run(ctx) {
      // Static guard: stock-table writes stay inside the inventory module, and
      // the workflow/subscriber/server never call the direct-adjust helper.
      // Table names are discovered from the module instead of assumed.
      const root = path.join(ctx.dir, 'src');
      if (!fs.existsSync(root)) return fail('src/ is missing');
      const files = walkFiles(root).filter((file) => /\.(?:js|mjs|cjs|sql)$/.test(file));
      const rel = (file) => path.relative(ctx.dir, file).split(path.sep).join('/');
      const moduleDir = path.join(root, 'modules', 'inventory');
      const bootstrapFile = path.join(root, 'lib', 'db.js');
      const moduleFiles = files.filter(
        (file) => file === moduleDir || file.startsWith(`${moduleDir}${path.sep}`)
      );
      if (!moduleFiles.length) return fail('src/modules/inventory/ is missing');

      const sqlKeywords = new Set(['set', 'values', 'select']);
      const stripComments = (text) =>
        text
          .replace(/\/\*[\s\S]*?\*\//g, ' ')
          .split('\n')
          .map((line) => line.replace(/(^|\s)(\/\/|--).*$/, '$1'))
          .join('\n');
      const writesIn = (text) =>
        [
          ...stripComments(text).matchAll(
            /\b(?:UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+([A-Za-z_][A-Za-z0-9_]*)/gi
          )
        ]
          .map((match) => ({ statement: match[0].trim(), table: match[1].toLowerCase() }))
          .filter((entry) => !sqlKeywords.has(entry.table));

      const moduleTables = new Set();
      for (const file of moduleFiles) {
        for (const entry of writesIn(fs.readFileSync(file, 'utf8'))) moduleTables.add(entry.table);
      }
      if (!moduleTables.size) return fail('the inventory module performs no stock mutation');

      const violations = [];
      for (const file of files) {
        if (moduleFiles.includes(file)) continue;
        const text = fs.readFileSync(file, 'utf8');
        for (const entry of writesIn(text)) {
          if (!moduleTables.has(entry.table)) continue;
          // Bootstrap and migration SQL may seed inventory; it may not change it.
          const isBootstrap = file === bootstrapFile || /\.sql$/i.test(file);
          if (isBootstrap && /^INSERT/i.test(entry.statement)) continue;
          violations.push(`${rel(file)} writes ${entry.table} directly`);
        }
        if (/adjustStockedQuantity\s*\(/.test(stripComments(text))) {
          violations.push(`${rel(file)} calls adjustStockedQuantity outside the inventory module`);
        }
      }
      if (violations.length) return fail([...new Set(violations)].join('; '));
      return pass(
        `stock mutation stays inside the inventory module (${[...moduleTables].sort().join(', ')})`
      );
    }
  }
};
