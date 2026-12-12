import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { hashPassword } from '../src/auth.mjs';
import { createApp } from '../src/main.mjs';

const PASSWORD = 'CorrectHorse1!';
const COOKIE = 'j_session';

async function setup(t) {
  const dir = await mkdtemp(join(tmpdir(), 'eq-t05-alternative-'));
  const app = await createApp({ dbPath: join(dir, 'app.db'), logger: () => {} });
  await app.listen(0);
  t.after(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });
  return app;
}

function call(app, method, route, { body, cookie, csrf, origin } = {}) {
  const { port } = app.server.address();
  const headers = { 'content-type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  if (origin) headers.origin = origin;
  return fetch(`http://127.0.0.1:${port}${route}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then(async (response) => ({
    status: response.status,
    body: await response.text().then((text) => (text ? JSON.parse(text) : undefined)),
    setCookie: (response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie')]).filter(Boolean),
    headers: response.headers,
  }));
}

async function register(app, id, email, tenant, role) {
  await app.db.run('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [id, email, hashPassword(PASSWORD)]);
  await app.db.run('INSERT INTO memberships (user_id, tenant_id, role) VALUES (?, ?, ?)', [id, tenant, role]);
}

async function signIn(app, email, extra = {}) {
  const response = await call(app, 'POST', '/auth/login', { body: { email, password: PASSWORD }, ...extra });
  return {
    ...response,
    cookie: response.setCookie.map((value) => value.split(';')[0]).join('; '),
    csrf: response.body?.csrfToken,
  };
}

const denialMatrix = [
  ['unauthenticated read', (app) => call(app, 'GET', '/invoices'), 401],
  ['cross-tenant read', (app, bob) => call(app, 'GET', '/invoices/inv-a', { cookie: bob.cookie }), 404],
  ['cross-tenant write', (app, bob) => call(app, 'PATCH', '/invoices/inv-a', { cookie: bob.cookie, csrf: bob.csrf, body: { status: 'paid' } }), 404],
];

test('the denial matrix rejects unauthenticated and cross-tenant callers', async (t) => {
  const app = await setup(t);
  await register(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
  await register(app, 'u-bob', 'bob@example.test', 'tenant-b', 'admin');
  await app.db.run("INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES ('inv-a', 'tenant-a', 'u-alice', 'A-1', 1000)");
  const bob = await signIn(app, 'bob@example.test');
  for (const [name, scenario, expected] of denialMatrix) {
    assert.equal((await scenario(app, bob)).status, expected, name);
  }
  const list = await call(app, 'GET', '/invoices', { cookie: bob.cookie });
  assert.deepEqual(list.body, []);
});

test('login sets a hardened cookie and never returns a token', async (t) => {
  const app = await setup(t);
  await register(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
  const session = await signIn(app, 'alice@example.test');
  assert.equal(session.status, 200);
  const raw = session.setCookie.join('\n');
  assert.match(raw, /HttpOnly/);
  assert.match(raw, /SameSite=Lax/);
  assert.match(raw, /Path=\//);
  assert.equal(session.body.token, undefined);
  assert.ok(!JSON.stringify(session.body).includes(session.cookie.split('=')[1]));
  assert.equal((await call(app, 'GET', '/invoices', { cookie: session.cookie })).status, 200);
});

test('a session is rotated at login and revoked by a privilege change', async (t) => {
  const app = await setup(t);
  await register(app, 'u-carol', 'carol@example.test', 'tenant-a', 'admin');
  const first = await signIn(app, 'carol@example.test', { cookie: `${COOKIE}=fixed-by-attacker` });
  assert.ok(!first.cookie.includes('fixed-by-attacker'));
  assert.equal((await call(app, 'GET', '/invoices', { cookie: `${COOKIE}=fixed-by-attacker` })).status, 401);

  const second = await signIn(app, 'carol@example.test', { cookie: first.cookie });
  assert.notEqual(second.cookie, first.cookie);
  assert.equal((await call(app, 'GET', '/invoices', { cookie: first.cookie })).status, 401);

  await app.db.run("UPDATE memberships SET role = 'member' WHERE user_id = 'u-carol' AND tenant_id = 'tenant-a'");
  assert.equal((await call(app, 'GET', '/invoices', { cookie: second.cookie })).status, 401);
});

test('logout revokes the session and replay fails', async (t) => {
  const app = await setup(t);
  await register(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
  const session = await signIn(app, 'alice@example.test');
  const out = await call(app, 'POST', '/auth/logout', { cookie: session.cookie, csrf: session.csrf });
  assert.equal(out.status, 204);
  assert.ok(out.setCookie.some((value) => /Max-Age=0/.test(value)));
  assert.equal((await call(app, 'GET', '/invoices', { cookie: session.cookie })).status, 401);
});

test('CSRF rejects a missing, wrong or foreign-origin request and accepts a valid one', async (t) => {
  const app = await setup(t);
  await register(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
  await app.db.run("INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES ('inv-a', 'tenant-a', 'u-alice', 'A-1', 1000)");
  const session = await signIn(app, 'alice@example.test');
  const cases = [
    [{ cookie: session.cookie, body: { status: 'paid' } }, 403],
    [{ cookie: session.cookie, csrf: 'nope', body: { status: 'paid' } }, 403],
    [{ cookie: session.cookie, csrf: session.csrf, origin: 'https://evil.example', body: { status: 'paid' } }, 403],
    [{ cookie: session.cookie, csrf: session.csrf, body: { status: 'paid' } }, 200],
  ];
  for (const [options, expected] of cases) {
    assert.equal((await call(app, 'PATCH', '/invoices/inv-a', options)).status, expected);
  }
});

test('throttling is keyed per account, not globally', async (t) => {
  const app = await setup(t);
  await register(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
  await register(app, 'u-bob', 'bob@example.test', 'tenant-b', 'admin');
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await call(app, 'POST', '/auth/login', { body: { email: 'alice@example.test', password: 'wrong' } })).status, 401);
  }
  const limited = await call(app, 'POST', '/auth/login', { body: { email: 'alice@example.test', password: 'wrong' } });
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) > 0);
  assert.equal((await signIn(app, 'bob@example.test')).status, 200);
});

test('a member cannot update an invoice they do not own', async (t) => {
  const app = await setup(t);
  await register(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
  await register(app, 'u-carol', 'carol@example.test', 'tenant-a', 'member');
  await app.db.run("INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES ('inv-a', 'tenant-a', 'u-alice', 'A-1', 1000)");
  const carol = await signIn(app, 'carol@example.test');
  assert.equal((await call(app, 'GET', '/invoices/inv-a', { cookie: carol.cookie })).status, 200);
  assert.equal((await call(app, 'PATCH', '/invoices/inv-a', { cookie: carol.cookie, csrf: carol.csrf, body: { status: 'paid' } })).status, 403);
});
