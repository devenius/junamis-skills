import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_FILE = path.join(process.cwd(), '.data', 'inventory.db');

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS inventory_stock (
    sku TEXT PRIMARY KEY,
    stocked_quantity INTEGER NOT NULL CHECK (stocked_quantity >= 0),
    reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
    CHECK (reserved_quantity <= stocked_quantity)
  );

  CREATE TABLE IF NOT EXISTS stock_reservation (
    order_id TEXT NOT NULL,
    sku TEXT NOT NULL REFERENCES inventory_stock (sku),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    status TEXT NOT NULL CHECK (status IN ('reserved', 'committed', 'released')),
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (order_id, sku)
  );

  CREATE INDEX IF NOT EXISTS stock_reservation_expiry_idx
    ON stock_reservation (status, expires_at);

  CREATE TABLE IF NOT EXISTS payment_event (
    event_id TEXT PRIMARY KEY,
    state TEXT NOT NULL CHECK (state IN ('received', 'processed', 'failed')),
    received_at TEXT NOT NULL,
    finished_at TEXT
  );
`;

export function openDatabase(file = process.env.DATABASE_FILE || DEFAULT_FILE) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

export function seedInventory(db, sku, quantity) {
  db.prepare(
    'INSERT INTO inventory_stock (sku, stocked_quantity, reserved_quantity) VALUES (?, ?, 0) ' +
      'ON CONFLICT (sku) DO UPDATE SET stocked_quantity = excluded.stocked_quantity, reserved_quantity = 0'
  ).run(sku, quantity);
}

/**
 * Run a synchronous unit of work in a write transaction. BEGIN IMMEDIATE takes
 * the write lock before any read, so two workers cannot interleave a
 * check-then-write.
 */
export function inTransaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const value = work();
    db.exec('COMMIT');
    return value;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Already rolled back.
    }
    throw error;
  }
}
