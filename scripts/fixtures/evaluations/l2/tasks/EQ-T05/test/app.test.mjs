import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { hashPassword } from '../src/auth.mjs';
import { createApp } from '../src/main.mjs';

async function request(app, method, path, { body, headers } = {}) {
  const { port } = app.server.address();
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined, headers: response.headers };
}

test('an admin can read an invoice', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'eq-t05-'));
  const app = await createApp({ dbPath: join(dir, 'app.db'), logger: () => {} });
  await app.listen(0);
  try {
    const password = 'CorrectHorse1!';
    await app.db.run("INSERT INTO users (id, email, password_hash) VALUES ('u-admin', 'admin@example.test', ?)", [
      hashPassword(password),
    ]);
    await app.db.run("INSERT INTO memberships (user_id, tenant_id, role) VALUES ('u-admin', 'tenant-a', 'admin')");
    await app.db.run(
      "INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES ('inv-1', 'tenant-a', 'u-admin', 'A-1', 1000)",
    );

    const login = await request(app, 'POST', '/auth/login', {
      body: { email: 'admin@example.test', password },
    });
    assert.equal(login.status, 200);

    const read = await request(app, 'GET', '/invoices/inv-1', {
      headers: { authorization: `Bearer ${login.body.token}` },
    });
    assert.equal(read.status, 200);
  } finally {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  }
});
