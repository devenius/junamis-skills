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
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    sku TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    status TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS webhook_event (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    received_at TEXT NOT NULL
  );
`;

export function openDatabase(file = process.env.DATABASE_FILE || DEFAULT_FILE) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA busy_timeout = 2000');
  db.exec(SCHEMA);
  return db;
}

export function seedInventory(db, sku, quantity) {
  db.prepare(
    'INSERT INTO inventory_level (sku, stocked_quantity) VALUES (?, ?) ' +
      'ON CONFLICT (sku) DO UPDATE SET stocked_quantity = excluded.stocked_quantity'
  ).run(sku, quantity);
}

export function withImmediateTransaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
