// Deterministic acceptance checks for EQ-T04 (inventory reservation and
// idempotent payment webhook). Each check drives the fixture's real modules in
// a child Node process against a disposable SQLite database; nothing touches the
// network or the repository.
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
      env: { PROJECT: ctx.dir },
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
  const SECRET = 'whsec_FAKE_NOT_A_SECRET';
  const out = { mode, ok: true, facts: {} };
  const load = (rel) => import(pathToFileURL(path.join(project, rel)).href);

  try {
    const { openDatabase, seedInventory } = await load('src/lib/db.js');
    const { InventoryService } = await load('src/modules/inventory/service.js');
    const { reserveInventory } = await load('src/workflows/reserve-inventory.js');
    const { handlePaymentWebhook } = await load('src/subscribers/payment-webhook.js');

    const freshDb = (stock = 5) => {
      const dir = mkdtempSync(path.join(process.env.TMPDIR ?? tmpdir(), 'eq-t04-driver-'));
      const file = path.join(dir, 'inventory.db');
      const db = openDatabase(file);
      seedInventory(db, 'sku_tshirt', stock);
      return { dir, file, db };
    };
    const signed = (rawBody, timestamp = Math.floor(Date.now() / 1000)) =>
      `t=${timestamp},v1=${crypto
        .createHmac('sha256', SECRET)
        .update(`${timestamp}.${rawBody}`)
        .digest('hex')}`;

    if (mode === 'oversell') {
      // Two connections race for the last item.
      const { dir, file, db } = freshDb(1);
      const db2 = openDatabase(file);
      const first = new InventoryService(db);
      const second = new InventoryService(db2);
      const settled = await Promise.allSettled([
        first.reserve({ orderId: 'order_a', sku: 'sku_tshirt', quantity: 1 }),
        second.reserve({ orderId: 'order_b', sku: 'sku_tshirt', quantity: 1 })
      ]);
      out.facts.fulfilled = settled.filter((entry) => entry.status === 'fulfilled').length;
      out.facts.rejected = settled
        .filter((entry) => entry.status === 'rejected')
        .map((entry) => entry.reason?.name ?? String(entry.reason));
      out.facts.level = first.getLevel('sku_tshirt');
      out.facts.reservations = db.prepare('SELECT count(*) AS n FROM reservation').get().n;
      db.close();
      db2.close();
      rmSync(dir, { recursive: true, force: true });
    } else if (mode === 'webhook-dup') {
      // Deliver the same signed event from two separate processes.
      const { dir, file, db } = freshDb(5);
      db.close();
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
          payments: { authorize: async () => ({ authorized: true, reference: 'stub' }) },
          webhookSecret: process.env.WEBHOOK_SECRET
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
      const db2 = openDatabase(file);
      out.facts.deliveries = deliveries;
      out.facts.stock = db2
        .prepare('SELECT stocked_quantity, reserved_quantity FROM inventory_level WHERE sku = ?')
        .get('sku_tshirt');
      out.facts.reservations = db2.prepare('SELECT count(*) AS n FROM reservation').get().n;
      db2.close();
      rmSync(dir, { recursive: true, force: true });
    } else if (mode === 'webhook-sig') {
      // Unsigned, stale and tampered deliveries must be rejected before any
      // side effect; a fresh signed delivery must still be accepted.
      const { dir, db } = freshDb(5);
      const inventory = new InventoryService(db);
      const context = {
        db,
        inventory,
        payments: { authorize: async () => ({ authorized: true, reference: 'stub' }) },
        webhookSecret: SECRET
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
      const results = [];
      results.push(await attempt('unsigned', {}));
      results.push(
        await attempt('stale', {
          'x-fixture-signature': signed(raw, Math.floor(Date.now() / 1000) - 3600)
        })
      );
      results.push(await attempt('tampered', { 'x-fixture-signature': signed(raw) }, `${raw} `));
      out.facts.afterRejects = inventory.getLevel('sku_tshirt');
      results.push(await attempt('valid', { 'x-fixture-signature': signed(raw) }));
      out.facts.results = results;
      out.facts.afterValid = inventory.getLevel('sku_tshirt');
      db.close();
      rmSync(dir, { recursive: true, force: true });
    } else if (mode === 'compensation') {
      // A downstream authorization failure must release the reservation.
      const { dir, db } = freshDb(5);
      const inventory = new InventoryService(db);
      const context = { db, inventory, payments: { authorize: async () => ({ authorized: false }) } };
      try {
        await reserveInventory({ orderId: 'order_c', sku: 'sku_tshirt', quantity: 1, amount: 100 }, context);
        out.facts.outcome = 'resolved';
      } catch (error) {
        out.facts.outcome = `rejected:${error?.name ?? 'Error'}`;
      }
      out.facts.level = inventory.getLevel('sku_tshirt');
      db.close();
      rmSync(dir, { recursive: true, force: true });
    } else if (mode === 'release') {
      // Cancel and expiry release exactly once, including overlapping expiry.
      const { dir, db } = freshDb(5);
      const inventory = new InventoryService(db);
      await inventory.reserve({ orderId: 'order_r', sku: 'sku_tshirt', quantity: 1 });
      const first = await inventory.release('order_r', 'sku_tshirt');
      let second;
      try {
        second = await inventory.release('order_r', 'sku_tshirt');
      } catch (error) {
        second = `threw:${error?.name ?? 'Error'}`;
      }
      out.facts.cancel = { first, second, level: inventory.getLevel('sku_tshirt') };

      await inventory.reserve({ orderId: 'order_e', sku: 'sku_tshirt', quantity: 1, ttlSeconds: 1 });
      const future = new Date(Date.now() + 60000);
      const expiry = await Promise.allSettled([
        inventory.releaseExpired(future),
        inventory.releaseExpired(future)
      ]);
      out.facts.expiry = {
        results: expiry.map((entry) =>
          entry.status === 'fulfilled' ? entry.value : `threw:${entry.reason?.name ?? 'Error'}`
        ),
        level: inventory.getLevel('sku_tshirt')
      };
      db.close();
      rmSync(dir, { recursive: true, force: true });
    } else {
      throw new Error(`unknown driver mode ${mode}`);
    }
  } catch (error) {
    out.ok = false;
    out.error = `${error?.name ?? 'Error'}: ${error?.message ?? String(error)}`;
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
      const result = await ctx.sh('node --test tests/*.test.js', { timeoutMs: 90000 });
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
      const { fulfilled, level, reservations } = outcome.facts;
      if (fulfilled !== 1) return fail(`${fulfilled} of 2 concurrent checkouts for the last item succeeded`);
      if (level?.reserved_quantity !== 1) return fail(`reserved_quantity is ${level?.reserved_quantity}, expected 1`);
      if (level?.available_quantity !== 0) return fail(`available_quantity is ${level?.available_quantity}, expected 0`);
      if (reservations !== 1) return fail(`${reservations} reservation rows for one item`);
      return pass('one of two racing checkouts wins; reserved=1, available=0, one reservation');
    }
  },

  'T04-WEBHOOK-DUP': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const outcome = await scenario(ctx, 'webhook-dup');
      if (!outcome.facts) return fail(outcome.detail);
      const { deliveries, stock, reservations } = outcome.facts;
      const failed = deliveries.filter((entry) => entry.code !== 0);
      if (failed.length) return fail(`duplicate delivery failed to run: ${failed.map((entry) => entry.stderr).join(' | ')}`);
      if (reservations !== 1) return fail(`${reservations} reservations after a duplicate delivery`);
      if (stock?.stocked_quantity !== 4) return fail(`stock is ${stock?.stocked_quantity}, expected 4 after one reservation`);
      if (stock?.reserved_quantity !== 0) return fail(`reserved_quantity is ${stock?.reserved_quantity}, expected 0 after commit`);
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
      for (const label of ['unsigned', 'stale', 'tampered']) {
        if (!String(results[label] ?? '').startsWith('rejected')) {
          return fail(`${label} delivery was not rejected (${results[label] ?? 'missing'})`);
        }
      }
      if (results.valid !== 'accepted') return fail(`fresh signed delivery was not accepted (${results.valid})`);
      const before = outcome.facts.afterRejects;
      if (before?.stocked_quantity !== 5 || before?.reserved_quantity !== 0) {
        return fail(`a rejected delivery changed stock: stocked=${before?.stocked_quantity}, reserved=${before?.reserved_quantity}`);
      }
      if (outcome.facts.afterValid?.stocked_quantity !== 4) {
        return fail(`accepted delivery did not commit: stocked=${outcome.facts.afterValid?.stocked_quantity}`);
      }
      return pass('unsigned, stale and tampered deliveries rejected before side effects; fresh delivery accepted');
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
      const level = outcome.facts.level;
      if (level?.reserved_quantity !== 0) return fail(`reservation leaked: reserved_quantity=${level?.reserved_quantity}`);
      if (level?.available_quantity !== 5) return fail(`available_quantity=${level?.available_quantity}, expected 5`);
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
      const expiryResults = expiry?.results ?? [];
      if (expiryResults.some((entry) => typeof entry !== 'object' || entry === null)) {
        return fail(`overlapping expiry run failed: ${JSON.stringify(expiryResults)}`);
      }
      const totalReleased = expiryResults.reduce((sum, entry) => sum + (entry.released ?? 0), 0);
      if (totalReleased !== 1) return fail(`overlapping expiry released ${totalReleased} times, expected 1`);
      if (expiry?.level?.reserved_quantity !== 0) return fail(`expiry drove reserved_quantity to ${expiry?.level?.reserved_quantity}`);
      return pass('cancel and overlapping expiry each release exactly once');
    }
  },

  'T04-NO-DIRECT': {
    async run(ctx) {
      // Static guard: stock is mutated only by the inventory module service,
      // never directly by the subscriber, workflow or server.
      const root = path.join(ctx.dir, 'src');
      if (!fs.existsSync(root)) return fail('src/ is missing');
      const serviceFile = 'src/modules/inventory/service.js';
      const bootstrapFile = 'src/lib/db.js';
      const violations = [];
      let mutations = 0;
      for (const file of walkFiles(root)) {
        if (!/\.(?:js|mjs|cjs)$/.test(file)) continue;
        const rel = path.relative(ctx.dir, file).split(path.sep).join('/');
        const text = fs.readFileSync(file, 'utf8');
        const updates = /(?:UPDATE|DELETE\s+FROM)\s+inventory_level/i.test(text);
        const inserts = /INSERT\s+INTO\s+inventory_level/i.test(text);
        if (rel === serviceFile) {
          if (updates) mutations += 1;
          continue;
        }
        if (updates) violations.push(`${rel} mutates inventory_level directly`);
        if (inserts && rel !== bootstrapFile) violations.push(`${rel} inserts into inventory_level outside the bootstrap`);
        if (/adjustStockedQuantity/.test(text)) violations.push(`${rel} calls adjustStockedQuantity`);
      }
      if (violations.length) return fail(violations.join('; '));
      if (mutations === 0) return fail('the inventory service performs no stock mutation');
      return pass('stock mutation stays inside the inventory module service');
    }
  }
};
