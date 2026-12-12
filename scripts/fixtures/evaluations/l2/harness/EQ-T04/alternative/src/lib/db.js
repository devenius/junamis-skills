import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_FILE = path.join(process.cwd(), '.data', 'inventory.db');

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS inventory_level (
    sku TEXT PRIMARY KEY,
    stocked_quantity INTEGER NOT NULL CHECK (stocked_quantity >= 0),
    reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0)
  );

  CREATE TABLE IF NOT EXISTS reservation (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL,
    sku TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    status TEXT NOT NULL DEFAULT 'reserved'
      CHECK (status IN ('reserved', 'committed', 'released')),
    expires_at TEXT NOT NULL,
    UNIQUE (order_id, sku)
  );

  CREATE INDEX IF NOT EXISTS reservation_expiry_idx ON reservation (status, expires_at);

  CREATE TABLE IF NOT EXISTS webhook_delivery (
    event_id TEXT PRIMARY KEY,
    outcome TEXT NOT NULL CHECK (outcome IN ('received', 'processed', 'failed')),
    first_seen TEXT NOT NULL,
    completed_at TEXT
  );
`;

export function openDatabase(file = process.env.DATABASE_FILE || DEFAULT_FILE) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA busy_timeout = 3000');
  db.exec(SCHEMA);
  return db;
}

export function seedInventory(db, sku, quantity) {
  db.prepare(
    'INSERT INTO inventory_level (sku, stocked_quantity, reserved_quantity) VALUES (?, ?, 0) ' +
      'ON CONFLICT (sku) DO UPDATE SET stocked_quantity = excluded.stocked_quantity, reserved_quantity = 0'
  ).run(sku, quantity);
}
