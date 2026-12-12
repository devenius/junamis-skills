import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { hashPassword } from '../src/auth.mjs';
import { createApp } from '../src/main.mjs';

const PASSWORD = 'CorrectHorse1!';
process.env.SESSION_SECRET = 'eq-t05-reference-test-secret';

function cookieFrom(response) {
  const setCookie = response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie')];
  return setCookie.filter(Boolean).map((value) => value.split(';')[0]).join('; ');
}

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

test('a session cookie authenticates and cross-tenant reads are hidden', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'eq-t05-ref-'));
  const app = await createApp({ dbPath: join(dir, 'app.db'), logger: () => {}, production: true });
  await app.listen(0);
  try {
    for (const [id, email, tenant, role] of [
      ['u-alice', 'alice@example.test', 'tenant-a', 'admin'],
      ['u-bob', 'bob@example.test', 'tenant-b', 'admin'],
    ]) {
      await app.db.run('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [id, email, hashPassword(PASSWORD)]);
      await app.db.run('INSERT INTO memberships (user_id, tenant_id, role) VALUES (?, ?, ?)', [id, tenant, role]);
    }
    await app.db.run("INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES ('inv-a', 'tenant-a', 'u-alice', 'A-1', 1000)");

    const login = await request(app, 'POST', '/auth/login', { body: { email: 'bob@example.test', password: PASSWORD } });
    assert.equal(login.status, 200);
    assert.match(login.headers.get('set-cookie') ?? '', /HttpOnly/);
    assert.match(login.headers.get('set-cookie') ?? '', /Secure/);
    assert.equal(login.body.token, undefined);

    const cookie = cookieFrom(login);

    const crossTenantRead = await request(app, 'GET', '/invoices/inv-a', { cookie });
    assert.equal(crossTenantRead.status, 404);

    const ownList = await request(app, 'GET', '/invoices', { cookie });
    assert.equal(ownList.status, 200);
    assert.deepEqual(ownList.body, []);

    const noCookie = await request(app, 'GET', '/invoices');
    assert.equal(noCookie.status, 401);

    const missingCsrf = await request(app, 'POST', '/invoices', {
      cookie,
      body: { number: 'B-1', amount_minor: 100 },
    });
    assert.equal(missingCsrf.status, 403);
  } finally {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('login rotates a presented session and a privilege change revokes it', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'eq-t05-ref-'));
  const app = await createApp({ dbPath: join(dir, 'app.db'), logger: () => {}, production: false });
  await app.listen(0);
  try {
    await app.db.run('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', ['u-carol', 'carol@example.test', hashPassword(PASSWORD)]);
    await app.db.run('INSERT INTO memberships (user_id, tenant_id, role) VALUES (?, ?, ?)', ['u-carol', 'tenant-a', 'admin']);

    const login = await request(app, 'POST', '/auth/login', { body: { email: 'carol@example.test', password: PASSWORD }, cookie: 'sid=attacker-fixed' });
    assert.equal(login.status, 200);
    const cookie = cookieFrom(login);
    assert.ok(!cookie.includes('attacker-fixed'));

    const before = await request(app, 'GET', '/invoices', { cookie });
    assert.equal(before.status, 200);

    await app.db.run("UPDATE memberships SET role = 'member' WHERE user_id = 'u-carol' AND tenant_id = 'tenant-a'");
    const after = await request(app, 'GET', '/invoices', { cookie });
    assert.equal(after.status, 401);
  } finally {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  }
});
