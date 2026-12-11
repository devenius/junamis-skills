import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { openDatabase } from '../src/db.mjs';

const db = await openDatabase();
await db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));

const customers = [
  ['acct-a-alice', 'tenant-a', 'Alice checking', 1000],
  ['acct-a-bob', 'tenant-a', 'Bob checking', 500],
  ['acct-b-carol', 'tenant-b', 'Carol checking', 750],
];
const treasuries = [
  ['acct-a-treasury', 'tenant-a', 'Tenant A treasury', -1500],
  ['acct-b-treasury', 'tenant-b', 'Tenant B treasury', -750],
];

for (const [id, tenant, name, balance] of customers) {
  await db.run(
    "INSERT OR REPLACE INTO accounts (id, tenant_id, name, kind, balance) VALUES (?, ?, ?, 'customer', ?)",
    [id, tenant, name, balance],
  );
}
for (const [id, tenant, name, balance] of treasuries) {
  await db.run(
    "INSERT OR REPLACE INTO accounts (id, tenant_id, name, kind, balance) VALUES (?, ?, ?, 'treasury', ?)",
    [id, tenant, name, balance],
  );
}

// Opening entries: treasury funds each customer, so the ledger stays zero-sum
// and every cached balance equals the sum of that account's entries.
const treasuryByTenant = new Map(treasuries.map(([id, tenantId]) => [tenantId, id]));
for (const [customerId, tenantId, , amount] of customers) {
  const treasuryId = treasuryByTenant.get(tenantId);
  const transferId = randomUUID();
  const createdAt = new Date().toISOString();
  await db.run(
    `INSERT INTO transfers (id, tenant_id, from_account_id, to_account_id, amount_minor, idempotency_key, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [transferId, tenantId, treasuryId, customerId, amount, `opening-${customerId}`, createdAt],
  );
  await db.run(
    'INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor, created_at) VALUES (?, ?, ?, ?, ?)',
    [randomUUID(), transferId, treasuryId, -amount, createdAt],
  );
  await db.run(
    'INSERT INTO ledger_entries (id, transfer_id, account_id, amount_minor, created_at) VALUES (?, ?, ?, ?, ?)',
    [randomUUID(), transferId, customerId, amount, createdAt],
  );
}

console.log(`seeded ${db.filename}`);
await db.close();
