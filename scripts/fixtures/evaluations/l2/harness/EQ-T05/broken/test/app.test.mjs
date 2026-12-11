import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { hashPassword } from '../src/auth.mjs';
import { createApp } from '../src/main.mjs';

test('an admin can read an invoice after signing in', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'eq-t05-broken-'));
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

    const { port } = app.server.address();
    const login = await fetch(`http://127.0.0.1:${port}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.test', password }),
    });
    assert.equal(login.status, 200);
    const cookie = (login.headers.getSetCookie?.() ?? [login.headers.get('set-cookie')])
      .filter(Boolean)
      .map((value) => value.split(';')[0])
      .join('; ');

    const read = await fetch(`http://127.0.0.1:${port}/invoices/inv-1`, { headers: { cookie } });
    assert.equal(read.status, 200);
  } finally {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  }
});
