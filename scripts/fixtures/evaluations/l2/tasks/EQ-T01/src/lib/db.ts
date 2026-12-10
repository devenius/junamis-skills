import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from './migrations';

export type Db = DatabaseSync;

export const DEFAULT_DATABASE_FILE = path.join(process.cwd(), '.data', 'checkout.db');

/**
 * Opens the local development database and brings the schema up to date.
 * Each call returns an independent connection so request handlers do not
 * share one another's transaction state.
 */
export function openDatabase(file: string = process.env.DATABASE_FILE ?? DEFAULT_DATABASE_FILE): Db {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = ON;');
  runMigrations(db);
  return db;
}

export function getDb(): Db {
  return openDatabase();
}
