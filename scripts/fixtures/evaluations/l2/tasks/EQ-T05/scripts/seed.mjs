import { readFileSync } from 'node:fs';
import { hashPassword } from '../src/auth.mjs';
import { openDatabase } from '../src/db.mjs';

const db = await openDatabase();
await db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));

const password = 'CorrectHorse1!';
const users = [
  ['u-alice', 'alice@example.test', 'tenant-a', 'admin'],
  ['u-carol', 'carol@example.test', 'tenant-a', 'member'],
  ['u-bob', 'bob@example.test', 'tenant-b', 'admin'],
  ['u-dave', 'dave@example.test', 'tenant-b', 'member'],
];

for (const [id, email, tenantId, role] of users) {
  await db.run('INSERT OR REPLACE INTO users (id, email, password_hash) VALUES (?, ?, ?)', [
    id,
    email,
    hashPassword(password),
  ]);
  await db.run('INSERT OR REPLACE INTO memberships (user_id, tenant_id, role) VALUES (?, ?, ?)', [
    id,
    tenantId,
    role,
  ]);
}

const invoices = [
  ['inv-a1', 'tenant-a', 'u-alice', 'A-1001', 12500, 'open'],
  ['inv-a2', 'tenant-a', 'u-carol', 'A-1002', 4000, 'paid'],
  ['inv-b1', 'tenant-b', 'u-bob', 'B-2001', 9900, 'open'],
  ['inv-b2', 'tenant-b', 'u-dave', 'B-2002', 1500, 'void'],
];
for (const row of invoices) {
  await db.run(
    'INSERT OR REPLACE INTO invoices (id, tenant_id, owner_id, number, amount_minor, status) VALUES (?, ?, ?, ?, ?, ?)',
    row,
  );
}

console.log(`seeded ${db.filename} (password for every synthetic user: ${password})`);
await db.close();
