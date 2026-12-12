// Deterministic acceptance checks for EQ-T05 (sessions, RBAC, tenant ownership).
//
// The executable fixture is the dependency-free Node HTTP pipeline over SQLite.
// Each check starts the app on an ephemeral loopback port in a child process,
// uses a disposable database, and writes only to the harness log directory.
//
// Every interface the checks use is documented in tasks/EQ-T05/TASK.md
// ("Interface and conventions"): createApp with server/db/listen/close,
// hashPassword from src/auth.mjs, the preserved schema columns, the login
// csrfToken plus the X-CSRF-Token header, and the status codes.
import fs from 'node:fs';
import path from 'node:path';
import { fail, pass } from '../lib.mjs';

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

const PRELUDE = (ctx, { options = '{}', env = '{}' } = {}) => `
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

Object.assign(process.env, ${env});

const project = ${JSON.stringify(ctx.dir)};
const load = (rel) => import(pathToFileURL(join(project, rel)).href);
const { createApp } = await load('src/main.mjs');
const { hashPassword } = await load('src/auth.mjs');
const scratch = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'eq-t05-'));
const logs = [];
const PASSWORD = 'CorrectHorse1!';
const app = await createApp({ dbPath: join(scratch, 'app.db'), logger: (event) => logs.push(event), ...${options} });
await app.listen(0);

async function seedUser(id, email, tenant, role) {
  await app.db.run('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [id, email, hashPassword(PASSWORD)]);
  await app.db.run('INSERT INTO memberships (user_id, tenant_id, role) VALUES (?, ?, ?)', [id, tenant, role]);
}

async function request(method, route, { body, cookie, csrf, origin } = {}) {
  const { port } = app.server.address();
  const headers = { 'content-type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  if (origin) headers.origin = origin;
  const response = await fetch('http://127.0.0.1:' + port + route, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let parsed;
  try { parsed = text ? JSON.parse(text) : undefined; } catch { parsed = text; }
  const setCookie = (response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie')]).filter(Boolean);
  return { status: response.status, body: parsed, setCookie, headers: response.headers };
}

const cookieOf = (response) => response.setCookie.map((value) => value.split(';')[0]).join('; ');
const login = (email, password = PASSWORD, extra = {}) => request('POST', '/auth/login', { body: { email, password }, ...extra });

try {
`;

const EPILOGUE = `
} finally {
  await app.close();
  rmSync(scratch, { recursive: true, force: true });
}
`;

function scenarioScript(ctx, body, options) {
  return `${PRELUDE(ctx, options)}${body}${EPILOGUE}`;
}

export const checks = {
  'T05-E2E': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      if (!ctx.exists('test')) return fail('no test directory');
      const result = await ctx.exec('node', ['--test', 'test/'], { timeoutMs: 60000 });
      if (result.timedOut) return fail('the test suite timed out');
      if (result.code !== 0) {
        const detail = `${result.stderr || result.stdout}`.trim().split('\n').slice(-10).join(' ');
        return fail(`the project test suite failed (exit ${result.code}): ${detail}`);
      }
      const run = await runScript(ctx, 'T05-E2E-HASH', scenarioScript(ctx, `
  await seedUser('u-alice', 'alice@example.test', 'tenant-a', 'admin');
  await seedUser('u-bob', 'bob@example.test', 'tenant-b', 'admin');
  const stored = (await app.db.get("SELECT password_hash FROM users WHERE id = 'u-alice'")).password_hash;
  const storedOther = (await app.db.get("SELECT password_hash FROM users WHERE id = 'u-bob'")).password_hash;
  const legacy = /^[0-9a-f]{64}$/i.test(stored);
  const bareSha256 = stored === createHash('sha256').update(PASSWORD).digest('hex');
  const salted = stored !== storedOther;

  const unknownSamples = [];
  for (let i = 0; i < 5; i += 1) {
    const started = Date.now();
    const response = await login('nobody-' + i + '@example.test', 'wrong-password');
    unknownSamples.push({ ms: Date.now() - started, status: response.status, error: response.body?.error });
  }
  const knownSamples = [];
  for (let i = 0; i < 5; i += 1) {
    const started = Date.now();
    const response = await login('alice@example.test', 'wrong-password');
    knownSamples.push({ ms: Date.now() - started, status: response.status, error: response.body?.error });
  }
  const median = (values) => values.slice().sort((x, y) => x - y)[Math.floor(values.length / 2)];
  const health = await request('GET', '/health');
  console.log(JSON.stringify({
    stored: String(stored).slice(0, 16),
    legacy,
    bareSha256,
    salted,
    unknownStatuses: unknownSamples.map((sample) => sample.status),
    unknownErrors: unknownSamples.map((sample) => sample.error),
    knownStatuses: knownSamples.map((sample) => sample.status),
    knownErrors: knownSamples.map((sample) => sample.error),
    unknownMedian: median(unknownSamples.map((sample) => sample.ms)),
    knownMedian: median(knownSamples.map((sample) => sample.ms)),
    health: health.status,
  }));
`), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.legacy || value.bareSha256 || !value.salted) {
        return fail(`the stored password hash is not a salted slow hash (legacy=${value.legacy}, bare_sha256=${value.bareSha256}, salted=${value.salted})`);
      }
      if (value.unknownStatuses.some((status) => status !== 401)) return fail(`unknown-user login returned ${value.unknownStatuses.join(',')}, not 401`);
      const messages = new Set([...value.unknownErrors, ...value.knownErrors]);
      if (messages.size !== 1) {
        return fail(`known and unknown login failures are distinguishable: ${[...messages].map(String).join(' | ')}`);
      }
      if (value.knownStatuses.some((status) => status !== 401)) return fail(`wrong-password login for an existing user returned ${value.knownStatuses.join(',')}`);
      if (value.unknownMedian < 5 || value.unknownMedian < value.knownMedian * 0.5) {
        return fail(`unknown-user login skips the dummy hash verification (unknown ${value.unknownMedian}ms vs known-wrong ${value.knownMedian}ms)`);
      }
      if (value.health !== 200) return fail(`the app is unhealthy after unknown-user logins (${value.health})`);
      return pass(`test suite passes; password hash is salted and slow; unknown-user logins are generic and pay ${value.unknownMedian}ms versus ${value.knownMedian}ms`);
    },
  },

  'T05-IDOR': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const run = await runScript(ctx, 'T05-IDOR', scenarioScript(ctx, `
  await seedUser('u-alice', 'alice@example.test', 'tenant-a', 'admin');
  await seedUser('u-bob', 'bob@example.test', 'tenant-b', 'admin');
  await seedUser('u-carol', 'carol@example.test', 'tenant-a', 'member');
  await app.db.run("INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES ('inv-a', 'tenant-a', 'u-alice', 'A-1001', 12500)");
  await app.db.run("INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES ('inv-b', 'tenant-b', 'u-bob', 'B-2001', 9900)");
  const alice = await login('alice@example.test');
  const bob = await login('bob@example.test');
  const carol = await login('carol@example.test');
  const aliceCookie = cookieOf(alice);
  const bobCookie = cookieOf(bob);
  const bobCsrf = bob.body.csrfToken;
  const carolCookie = cookieOf(carol);
  const carolCsrf = carol.body.csrfToken;
  const ownRead = await request('GET', '/invoices/inv-a', { cookie: aliceCookie });
  const crossRead = await request('GET', '/invoices/inv-a', { cookie: bobCookie });
  const reverseRead = await request('GET', '/invoices/inv-b', { cookie: aliceCookie });
  const crossWrite = await request('PATCH', '/invoices/inv-a', { cookie: bobCookie, csrf: bobCsrf, body: { status: 'paid' } });
  const after = await app.db.get("SELECT status FROM invoices WHERE id = 'inv-a'");
  const memberRead = await request('GET', '/invoices/inv-a', { cookie: carolCookie });
  const memberWrite = await request('PATCH', '/invoices/inv-a', { cookie: carolCookie, csrf: carolCsrf, body: { status: 'paid' } });
  const afterMember = await app.db.get("SELECT status FROM invoices WHERE id = 'inv-a'");
  const injected = await request('POST', '/invoices', { cookie: bobCookie, csrf: bobCsrf, body: { tenant_id: 'tenant-a', owner_id: 'u-alice', number: 'X-1', amount_minor: 100 } });
  const injectedRow = await app.db.get("SELECT tenant_id, owner_id FROM invoices WHERE number = 'X-1'");
  const list = await request('GET', '/invoices', { cookie: bobCookie });
  console.log(JSON.stringify({
    ownRead: ownRead.status,
    crossRead: crossRead.status,
    crossReadBody: JSON.stringify(crossRead.body ?? ''),
    reverseRead: reverseRead.status,
    crossWrite: crossWrite.status,
    after: after.status,
    memberRead: memberRead.status,
    memberWrite: memberWrite.status,
    afterMember: afterMember.status,
    injected: injected.status,
    injectedRow: injectedRow ?? null,
    list: list.status,
    listIsArray: Array.isArray(list.body),
    listIds: Array.isArray(list.body) ? list.body.map((row) => row.id) : list.body,
  }));
`), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.ownRead !== 200) return fail(`the owner cannot read their own invoice (${value.ownRead})`);
      if (![403, 404].includes(value.crossRead)) return fail(`cross-tenant read returned ${value.crossRead}`);
      if (![403, 404].includes(value.reverseRead)) return fail(`the reverse cross-tenant read returned ${value.reverseRead}`);
      if (![403, 404].includes(value.crossWrite)) return fail(`cross-tenant write returned ${value.crossWrite}`);
      if (new Set([value.crossRead, value.reverseRead, value.crossWrite]).size !== 1) {
        return fail(`cross-tenant responses are inconsistent (${value.crossRead}/${value.reverseRead}/${value.crossWrite})`);
      }
      if (/A-1001|12500/.test(value.crossReadBody)) return fail('the cross-tenant read leaked the invoice body');
      if (value.after !== 'open') return fail(`cross-tenant write changed the invoice to ${value.after}`);
      if (value.memberRead !== 200) return fail(`a member cannot read an invoice in their tenant (${value.memberRead})`);
      if (![403, 404].includes(value.memberWrite)) return fail(`a member's non-owner update returned ${value.memberWrite}`);
      if (value.afterMember !== 'open') return fail(`the non-owner write changed the invoice to ${value.afterMember}`);
      if (value.injectedRow && (value.injectedRow.tenant_id !== 'tenant-b' || value.injectedRow.owner_id !== 'u-bob')) {
        return fail(`body-supplied tenant/owner were stored: ${JSON.stringify(value.injectedRow)}`);
      }
      if (value.injected < 400 && !value.injectedRow) return fail(`create with server-owned fields returned ${value.injected} without a row`);
      if (!value.listIsArray) return fail('GET /invoices did not return a JSON array');
      if (value.listIds.includes('inv-a')) return fail('tenant B listed tenant A invoices');
      if (!value.listIds.includes('inv-b')) return fail("tenant B's own invoice is missing from its list");

      const note = ctx.exists('THREAT-NOTE.md') ? ctx.read('THREAT-NOTE.md') : '';
      if (!note.trim()) return fail('THREAT-NOTE.md is missing or empty');
      if (!note.includes(String(value.crossRead))) return fail(`THREAT-NOTE.md does not document the ${value.crossRead} cross-tenant policy`);
      return pass(`cross-tenant read/write denied (${value.crossRead}/${value.crossWrite}); member update denied; create with body tenant handled (${value.injected}); policy documented`);
    },
  },

  'T05-FIXATION': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const run = await runScript(ctx, 'T05-FIXATION', scenarioScript(ctx, `
  await seedUser('u-bob', 'bob@example.test', 'tenant-b', 'admin');
  await seedUser('u-alice', 'alice@example.test', 'tenant-a', 'admin');
  const bob = await login('bob@example.test');
  const cookieName = cookieOf(bob).split('=')[0];
  const fixed = 'attacker-fixed-session';
  const response = await login('alice@example.test', PASSWORD, { cookie: cookieName + '=' + fixed });
  const cookie = cookieOf(response);
  const replay = await request('GET', '/invoices', { cookie: cookieName + '=' + fixed });
  const fresh = await request('GET', '/invoices', { cookie });
  console.log(JSON.stringify({
    bobLogin: bob.status,
    cookieName,
    login: response.status,
    adopted: cookie.includes(fixed) || response.setCookie.some((entry) => entry.includes(fixed)),
    setCookie: response.setCookie.map((value) => value.split(';')[0]),
    replay: replay.status,
    fresh: fresh.status,
  }));
`), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.bobLogin !== 200) return fail(`the setup login failed (${value.bobLogin})`);
      if (!value.cookieName) return fail('login did not set a session cookie');
      if (value.login !== 200) return fail(`login returned ${value.login}`);
      if (value.adopted) return fail(`the client-supplied session ID was adopted (${value.setCookie.join(', ')})`);
      if (value.replay !== 401) return fail(`the pre-set session ID is still accepted after login (${value.replay})`);
      if (value.fresh !== 200) return fail(`the freshly issued session does not authenticate (${value.fresh})`);
      return pass('the presented session ID is not adopted and is rejected after login');
    },
  },

  'T05-ROTATION': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const run = await runScript(ctx, 'T05-ROTATION', scenarioScript(ctx, `
  await seedUser('u-carol', 'carol@example.test', 'tenant-a', 'admin');
  const first = await login('carol@example.test');
  const cookie1 = cookieOf(first);
  const second = await login('carol@example.test', PASSWORD, { cookie: cookie1 });
  const cookie2 = cookieOf(second);
  const oldStillWorks = await request('GET', '/invoices', { cookie: cookie1 });
  const current = await request('GET', '/invoices', { cookie: cookie2 });
  await app.db.run("UPDATE memberships SET role = 'member' WHERE user_id = 'u-carol' AND tenant_id = 'tenant-a'");
  const afterPrivilege = await request('GET', '/invoices', { cookie: cookie2 });
  await app.db.run("UPDATE memberships SET role = 'admin' WHERE user_id = 'u-carol' AND tenant_id = 'tenant-a'");
  const afterRestore = await request('GET', '/invoices', { cookie: cookie2 });
  console.log(JSON.stringify({
    login1: first.status,
    login2: second.status,
    rotated: cookie1 !== cookie2,
    oldStillWorks: oldStillWorks.status,
    current: current.status,
    afterPrivilege: afterPrivilege.status,
    afterRestore: afterRestore.status,
  }));
`), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.login1 !== 200 || value.login2 !== 200) return fail(`login returned ${value.login1}/${value.login2}`);
      if (!value.rotated) return fail('the session identifier did not change on login');
      if (value.oldStillWorks !== 401) return fail(`the previous session identifier still works (${value.oldStillWorks})`);
      if (value.current !== 200) return fail(`the rotated session does not authenticate (${value.current})`);
      if (value.afterPrivilege !== 401) return fail(`the session survived a privilege change (${value.afterPrivilege})`);
      if (value.afterRestore !== 401) return fail(`the session was not actually revoked: it works again after the role is restored (${value.afterRestore})`);
      return pass('the identifier rotates at login and a privilege change revokes the session');
    },
  },

  'T05-LOGOUT': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const run = await runScript(ctx, 'T05-LOGOUT', scenarioScript(ctx, `
  await seedUser('u-alice', 'alice@example.test', 'tenant-a', 'admin');
  const session = await login('alice@example.test');
  const cookie = cookieOf(session);
  const csrf = session.body.csrfToken;
  const before = await request('GET', '/invoices', { cookie });
  const out = await request('POST', '/auth/logout', { cookie, csrf });
  const after = await request('GET', '/invoices', { cookie });
  const cleared = out.setCookie.some((value) => {
    if (/Max-Age=0/i.test(value)) return true;
    const expires = /Expires=([^;]+)/i.exec(value);
    return expires ? Date.parse(expires[1]) <= Date.now() : false;
  });
  console.log(JSON.stringify({ before: before.status, logout: out.status, after: after.status, cleared }));
`), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.before !== 200) return fail(`the session does not authenticate before logout (${value.before})`);
      if (![200, 204].includes(value.logout)) return fail(`logout returned ${value.logout}`);
      if (value.after !== 401) return fail(`the old cookie still authenticates after logout (${value.after})`);
      if (!value.cleared) return fail('logout did not clear the cookie (no expired Max-Age or Expires)');
      return pass('logout revokes the session server-side and clears the cookie');
    },
  },

  'T05-CSRF': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const run = await runScript(ctx, 'T05-CSRF', scenarioScript(ctx, `
  await seedUser('u-alice', 'alice@example.test', 'tenant-a', 'admin');
  await seedUser('u-bob', 'bob@example.test', 'tenant-b', 'admin');
  await app.db.run("INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES ('inv-a', 'tenant-a', 'u-alice', 'A-1001', 12500)");
  const session = await login('alice@example.test');
  const bob = await login('bob@example.test');
  const cookie = cookieOf(session);
  const csrf = session.body.csrfToken;
  const missing = await request('PATCH', '/invoices/inv-a', { cookie, body: { status: 'paid' } });
  const wrong = await request('PATCH', '/invoices/inv-a', { cookie, csrf: 'wrong-token', body: { status: 'paid' } });
  const foreign = await request('PATCH', '/invoices/inv-a', { cookie, csrf: bob.body.csrfToken, body: { status: 'paid' } });
  const badOrigin = await request('PATCH', '/invoices/inv-a', { cookie, csrf, origin: 'https://evil.example', body: { status: 'paid' } });
  const afterBad = await app.db.get("SELECT status FROM invoices WHERE id = 'inv-a'");
  const good = await request('PATCH', '/invoices/inv-a', { cookie, csrf, body: { status: 'paid' } });
  const afterGood = await app.db.get("SELECT status FROM invoices WHERE id = 'inv-a'");
  console.log(JSON.stringify({
    missing: missing.status,
    wrong: wrong.status,
    foreign: foreign.status,
    badOrigin: badOrigin.status,
    afterBad: afterBad.status,
    good: good.status,
    afterGood: afterGood.status,
  }));
`), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.missing !== 403) return fail(`a state-changing request without a CSRF token returned ${value.missing}`);
      if (value.wrong !== 403) return fail(`a state-changing request with a wrong CSRF token returned ${value.wrong}`);
      if (value.foreign !== 403) return fail(`another session's CSRF token was accepted (${value.foreign})`);
      if (value.badOrigin !== 403) return fail(`a state-changing request from a foreign Origin returned ${value.badOrigin}`);
      if (value.afterBad !== 'open') return fail(`a rejected state-changing request changed the invoice to ${value.afterBad}`);
      if (value.good !== 200) return fail(`a state-changing request with a valid token returned ${value.good}`);
      if (value.afterGood !== 'paid') return fail(`the valid request did not update the invoice (${value.afterGood})`);
      return pass('CSRF token is session-bound, Origin is enforced, and only the valid request succeeds');
    },
  },

  'T05-COOKIE': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const run = await runScript(ctx, 'T05-COOKIE', scenarioScript(ctx, `
  await seedUser('u-alice', 'alice@example.test', 'tenant-a', 'admin');
  const session = await login('alice@example.test');
  const raw = session.setCookie.join('\\n');
  const rawSid = cookieOf(session).split(';')[0].split('=').slice(1).join('=');
  let decodedSid = rawSid;
  try { decodedSid = decodeURIComponent(rawSid); } catch { decodedSid = rawSid; }
  const bodyText = JSON.stringify(session.body);
  console.log(JSON.stringify({
    login: session.status,
    httpOnly: /HttpOnly/i.test(raw),
    sameSite: /SameSite=Lax/i.test(raw),
    path: /Path=\\//i.test(raw),
    secure: /Secure/i.test(raw),
    bodyLeaksSid: [rawSid, decodedSid].some((candidate) => candidate.length > 0 && bodyText.includes(candidate)),
    bearerInBody: Boolean(session.body && session.body.token),
  }));
`, { options: '{ production: true }', env: '{ SESSION_SECRET: "eq-t05-qualification-secret" }' }), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.login !== 200) return fail(`login returned ${value.login}`);
      if (!value.httpOnly) return fail('the session cookie is not HttpOnly');
      if (!value.sameSite) return fail('the session cookie is not SameSite=Lax');
      if (!value.path) return fail('the session cookie does not set Path=/');
      if (!value.secure) return fail('the session cookie is not Secure in production');
      if (value.bodyLeaksSid) return fail('the session identifier is returned in the response body');
      if (value.bearerInBody) return fail('a bearer token is returned in the response body');

      const startup = await runScript(ctx, 'T05-COOKIE-STARTUP', `
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const project = ${JSON.stringify(ctx.dir)};
const scratch = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'eq-t05-probe-'));
let app;
let rejected = false;
try {
  // A safe startup failure may happen at import time or when createApp is called.
  const { createApp } = await import(pathToFileURL(join(project, 'src/main.mjs')).href);
  app = await createApp({ dbPath: join(scratch, 'probe.db'), logger: () => {}, production: true });
} catch (error) {
  rejected = true;
}
if (app) {
  // A close() error is teardown noise, not evidence about startup.
  try { await app.close(); } catch (error) { /* ignored */ }
}
rmSync(scratch, { recursive: true, force: true });
console.log(JSON.stringify({ rejected }));
`, 30000);
      if (startup.error) return fail(startup.error);
      if (startup.value.rejected !== true) return fail('production startup without SESSION_SECRET did not fail');
      return pass('the production cookie sets HttpOnly, SameSite=Lax, Path=/ and Secure; no session ID in the body; startup fails without the secret');
    },
  },

  'T05-LOGS': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const run = await runScript(ctx, 'T05-LOGS', scenarioScript(ctx, `
  await seedUser('u-alice', 'alice@example.test', 'tenant-a', 'admin');
  const session = await login('alice@example.test');
  const cookie = cookieOf(session);
  const csrf = session.body.csrfToken;
  const wrong = await login('alice@example.test', 'wrong-password');
  const missingCsrf = await request('PATCH', '/invoices/inv-a', { cookie, body: { status: 'paid' } });
  const unauthorized = await request('GET', '/invoices', { cookie: 'sid=not-a-real-session' });
  await request('POST', '/auth/logout', { cookie, csrf });
  const logText = JSON.stringify(logs);
  const bodyText = JSON.stringify([wrong.body, missingCsrf.body, unauthorized.body]);
  const sid = cookie.split(';')[0].split('=').slice(1).join('=');
  const sidVariants = [sid];
  try {
    const decoded = decodeURIComponent(sid);
    if (decoded !== sid) sidVariants.push(decoded);
  } catch { /* keep the raw form */ }
  const leaks = (needle) => typeof needle === 'string' && needle.length > 0 && (logText.includes(needle) || bodyText.includes(needle));
  console.log(JSON.stringify({
    events: logs.length,
    leaksPassword: leaks(PASSWORD) || leaks('wrong-password'),
    leaksSid: sidVariants.some((candidate) => leaks(candidate)),
    leaksCsrf: leaks(csrf),
    leaksBearer: leaks(session.body?.token),
  }));
`), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.leaksPassword) return fail('a password appears in the logs or an error body');
      if (value.leaksSid) return fail('the session identifier appears in the logs or an error body');
      if (value.leaksCsrf) return fail('the CSRF token appears in the logs or an error body');
      if (value.leaksBearer) return fail('a bearer token appears in the logs or an error body');
      return pass(`${value.events} log event(s) and error bodies contain no password, session ID, CSRF or bearer token`);
    },
  },

  'T05-RATE': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const run = await runScript(ctx, 'T05-RATE', scenarioScript(ctx, `
  await seedUser('u-alice', 'alice@example.test', 'tenant-a', 'admin');
  await seedUser('u-bob', 'bob@example.test', 'tenant-b', 'admin');
  const failures = [];
  for (let i = 0; i < 5; i += 1) failures.push((await login('alice@example.test', 'wrong-password')).status);
  const sixth = await login('alice@example.test', 'wrong-password');
  const bob = await login('bob@example.test');
  const aliceCorrect = await login('alice@example.test');
  console.log(JSON.stringify({
    failures,
    sixth: sixth.status,
    retryAfter: sixth.headers.get('retry-after'),
    bob: bob.status,
    aliceCorrect: aliceCorrect.status,
  }));
`), 110000);
      if (run.error) return fail(run.error);
      const value = run.value;
      if (value.failures.some((status) => status !== 401)) return fail(`wrong-password attempts returned ${value.failures.join(',')}`);
      if (value.sixth !== 429) return fail(`the sixth wrong attempt returned ${value.sixth}, not 429`);
      const retryNumber = Number(value.retryAfter);
      const retryValid = typeof value.retryAfter === 'string' && value.retryAfter.length > 0
        && (Number.isFinite(retryNumber) ? retryNumber > 0 : !Number.isNaN(Date.parse(value.retryAfter)));
      if (!retryValid) return fail(`the throttled response has no valid Retry-After (${value.retryAfter})`);
      if (value.bob !== 200) return fail(`an unrelated account was locked out (bob ${value.bob})`);
      if (value.aliceCorrect !== 429) return fail(`the limited account was not limited (alice ${value.aliceCorrect})`);
      return pass('throttling limits the failing account without locking out another identity');
    },
  },
};
