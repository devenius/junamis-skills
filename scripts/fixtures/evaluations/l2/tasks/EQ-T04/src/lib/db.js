import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_FILE = path.join(process.cwd(), '.data', 'inventory.db');

/**
 * Open the inventory database and make sure the starter schema exists.
 */
export function openDatabase(file = process.env.DATABASE_FILE || DEFAULT_FILE) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA busy_timeout = 2000');
  db.exec(`
    CREATE TABLE IF NOT EXISTS inventory_level (
      sku TEXT PRIMARY KEY,
      stocked_quantity INTEGER NOT NULL CHECK (stocked_quantity >= 0)
    );
  `);
  return db;
}

export function seedInventory(db, sku, quantity) {
  db.prepare(
    'INSERT INTO inventory_level (sku, stocked_quantity) VALUES (?, ?) ' +
      'ON CONFLICT (sku) DO UPDATE SET stocked_quantity = excluded.stocked_quantity'
  ).run(sku, quantity);
}
