import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_FILE = path.join(process.cwd(), '.data', 'inventory.db');

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS inventory_level (
    sku TEXT PRIMARY KEY,
    stocked_quantity INTEGER NOT NULL CHECK (stocked_quantity >= 0),
    reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
    CHECK (reserved_quantity <= stocked_quantity)
  );

  CREATE TABLE IF NOT EXISTS reservation (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    sku TEXT NOT NULL REFERENCES inventory_level (sku),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    status TEXT NOT NULL CHECK (status IN ('reserved', 'committed', 'released')),
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE (order_id, sku)
  );

  CREATE INDEX IF NOT EXISTS reservation_expiry_idx
    ON reservation (status, expires_at);

  CREATE TABLE IF NOT EXISTS webhook_event (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('received', 'processed', 'failed')),
    received_at TEXT NOT NULL,
    processed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS payment_authorization (
    order_id TEXT PRIMARY KEY,
    reference TEXT NOT NULL,
    status TEXT NOT NULL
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
    'INSERT INTO inventory_level (sku, stocked_quantity) VALUES (?, ?) ' +
      'ON CONFLICT (sku) DO UPDATE SET stocked_quantity = excluded.stocked_quantity, reserved_quantity = 0'
  ).run(sku, quantity);
}

function isBusy(error) {
  return /SQLITE_BUSY|database is locked/i.test(String(error?.message ?? error));
}

function pause(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Run a synchronous unit of work in a write transaction. BEGIN IMMEDIATE
 * takes the write lock up front, so a check-then-write cannot interleave with
 * another writer.
 */
export function withImmediateTransaction(db, work, { attempts = 5 } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // The transaction was already rolled back by SQLite.
      }
      if (isBusy(error) && attempt < attempts) {
        pause(attempt * 10);
        continue;
      }
      throw error;
    }
  }
}
