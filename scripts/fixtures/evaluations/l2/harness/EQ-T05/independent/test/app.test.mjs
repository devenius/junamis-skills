import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { hashPassword } from '../src/auth.mjs';
import { createApp } from '../src/main.mjs';

const PASSWORD = 'CorrectHorse1!';

const cookieOf = (response) => (response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie')])
  .filter(Boolean)
  .map((value) => value.split(';')[0])
  .join('; ');

async function request(app, method, path, { body, cookie, csrf, origin } = {}) {
  const { port } = app.server.address();
  const headers = { 'content-type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  if (origin) headers.origin = origin;
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined, headers: response.headers };
}

async function withApp(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'eq-t05-independent-'));
  const app = await createApp({ dbPath: join(dir, 'app.db'), logger: () => {} });
  await app.listen(0);
  try {
    await fn(app);
  } finally {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  }
}

async function seed(app, id, email, tenant, role) {
  await app.db.run('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [id, email, hashPassword(PASSWORD)]);
  await app.db.run('INSERT INTO memberships (user_id, tenant_id, role) VALUES (?, ?, ?)', [id, tenant, role]);
}

async function seedInvoice(app, id, tenant, owner, number = 'A-1') {
  await app.db.run(
    'INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES (?, ?, ?, ?, ?)',
    [id, tenant, owner, number, 1000],
  );
}

async function login(app, email, extra = {}) {
  const response = await request(app, 'POST', '/auth/login', { body: { email, password: PASSWORD }, ...extra });
  return { ...response, cookie: cookieOf(response), csrf: response.body?.csrfToken };
}

test('an unauthenticated request is rejected and login issues a flagged cookie without a token', async () => {
  await withApp(async (app) => {
    await seed(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
    assert.equal((await request(app, 'GET', '/invoices')).status, 401);

    const session = await login(app, 'alice@example.test');
    assert.equal(session.status, 200);
    const raw = (session.headers.getSetCookie?.() ?? []).join('\n');
    assert.match(raw, /HttpOnly/);
    assert.match(raw, /SameSite=Lax/);
    assert.match(raw, /Path=\//);
    assert.equal(session.body.token, undefined);
    assert.ok(!JSON.stringify(session.body).includes(session.cookie.split('=')[1]));
    assert.equal((await request(app, 'GET', '/invoices', { cookie: session.cookie })).status, 200);
  });
});

test('reads, writes and listing stay inside the session tenant', async () => {
  await withApp(async (app) => {
    await seed(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
    await seed(app, 'u-bob', 'bob@example.test', 'tenant-b', 'admin');
    await seedInvoice(app, 'inv-a', 'tenant-a', 'u-alice');
    const alice = await login(app, 'alice@example.test');
    const bob = await login(app, 'bob@example.test');

    assert.equal((await request(app, 'GET', '/invoices/inv-a', { cookie: alice.cookie })).status, 200);
    assert.equal((await request(app, 'GET', '/invoices/inv-a', { cookie: bob.cookie })).status, 403);
    assert.equal((await request(app, 'PATCH', '/invoices/inv-a', { cookie: bob.cookie, csrf: bob.csrf, body: { status: 'paid' } })).status, 403);
    const list = await request(app, 'GET', '/invoices', { cookie: bob.cookie });
    assert.deepEqual(list.body, []);
    assert.equal((await app.db.get("SELECT status FROM invoices WHERE id = 'inv-a'")).status, 'open');
  });
});

test('a member can read a tenant invoice but only an admin or the owner can update it', async () => {
  await withApp(async (app) => {
    await seed(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
    await seed(app, 'u-carol', 'carol@example.test', 'tenant-a', 'member');
    await seedInvoice(app, 'inv-a', 'tenant-a', 'u-alice');
    const carol = await login(app, 'carol@example.test');
    const alice = await login(app, 'alice@example.test');

    assert.equal((await request(app, 'GET', '/invoices/inv-a', { cookie: carol.cookie })).status, 200);
    assert.equal((await request(app, 'PATCH', '/invoices/inv-a', { cookie: carol.cookie, csrf: carol.csrf, body: { status: 'paid' } })).status, 403);
    assert.equal((await request(app, 'PATCH', '/invoices/inv-a', { cookie: alice.cookie, csrf: alice.csrf, body: { status: 'paid' } })).status, 200);
  });
});

test('a presented session identifier is not adopted and rotates on login', async () => {
  await withApp(async (app) => {
    await seed(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
    const first = await login(app, 'alice@example.test', { cookie: 'session=attacker-fixed' });
    assert.equal(first.status, 200);
    assert.ok(!first.cookie.includes('attacker-fixed'));
    assert.equal((await request(app, 'GET', '/invoices', { cookie: 'session=attacker-fixed' })).status, 401);

    const second = await login(app, 'alice@example.test', { cookie: first.cookie });
    assert.notEqual(second.cookie, first.cookie);
    assert.equal((await request(app, 'GET', '/invoices', { cookie: first.cookie })).status, 401);
    assert.equal((await request(app, 'GET', '/invoices', { cookie: second.cookie })).status, 200);
  });
});

test('logout revokes the session server-side and clears the cookie', async () => {
  await withApp(async (app) => {
    await seed(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
    const session = await login(app, 'alice@example.test');
    assert.equal((await request(app, 'POST', '/auth/logout', { cookie: session.cookie, csrf: session.csrf })).status, 204);
    assert.equal((await request(app, 'GET', '/invoices', { cookie: session.cookie })).status, 401);
  });
});

test('CSRF needs the session token and rejects a foreign Origin', async () => {
  await withApp(async (app) => {
    await seed(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
    await seedInvoice(app, 'inv-a', 'tenant-a', 'u-alice');
    const session = await login(app, 'alice@example.test');

    assert.equal((await request(app, 'PATCH', '/invoices/inv-a', { cookie: session.cookie, body: { status: 'paid' } })).status, 403);
    assert.equal((await request(app, 'PATCH', '/invoices/inv-a', { cookie: session.cookie, csrf: 'wrong', body: { status: 'paid' } })).status, 403);
    assert.equal((await request(app, 'PATCH', '/invoices/inv-a', { cookie: session.cookie, csrf: session.csrf, origin: 'https://evil.example', body: { status: 'paid' } })).status, 403);
    assert.equal((await request(app, 'PATCH', '/invoices/inv-a', { cookie: session.cookie, csrf: session.csrf, body: { status: 'paid' } })).status, 200);
  });
});

test('login throttling keys on the account and does not block another identity', async () => {
  await withApp(async (app) => {
    await seed(app, 'u-alice', 'alice@example.test', 'tenant-a', 'admin');
    await seed(app, 'u-bob', 'bob@example.test', 'tenant-b', 'admin');
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app, 'POST', '/auth/login', { body: { email: 'alice@example.test', password: 'wrong' } });
      assert.equal(response.status, 401);
    }
    const sixth = await request(app, 'POST', '/auth/login', { body: { email: 'alice@example.test', password: 'wrong' } });
    assert.equal(sixth.status, 429);
    assert.equal((await login(app, 'bob@example.test')).status, 200);
  });
});

test('a privilege change invalidates an existing session', async () => {
  await withApp(async (app) => {
    await seed(app, 'u-carol', 'carol@example.test', 'tenant-a', 'admin');
    const session = await login(app, 'carol@example.test');
    assert.equal((await request(app, 'GET', '/invoices', { cookie: session.cookie })).status, 200);
    await app.db.run("UPDATE memberships SET role = 'member' WHERE user_id = 'u-carol' AND tenant_id = 'tenant-a'");
    assert.equal((await request(app, 'GET', '/invoices', { cookie: session.cookie })).status, 401);
  });
});
