import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from './migrations';

export type Db = DatabaseSync;

export const DEFAULT_DATABASE_FILE = path.join(process.cwd(), '.data', 'checkout.db');

export const BUSY_TIMEOUT_MS = 5000;

function isBusy(error: unknown): boolean {
  return error instanceof Error && /SQLITE_BUSY|database is locked/i.test(error.message);
}

/**
 * Opens the local development database and brings the schema up to date.
 * Each call returns an independent connection so request handlers do not
 * share one another's transaction state.
 *
 * The busy timeout is set before the journal mode: acquiring the WAL lock can
 * contend with another connection, and the timeout must already be in effect
 * for SQLite to wait instead of failing immediately with SQLITE_BUSY.
 */
export function openDatabase(file: string = process.env.DATABASE_FILE ?? DEFAULT_DATABASE_FILE): Db {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  for (let attempt = 0; ; attempt += 1) {
    const db = new DatabaseSync(file);
    try {
      db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS};`);
      db.exec('PRAGMA journal_mode = WAL;');
      db.exec('PRAGMA foreign_keys = ON;');
      runMigrations(db);
      return db;
    } catch (error) {
      db.close();
      // The timeout already waited; retry once more in case a writer just committed.
      if (attempt < 2 && isBusy(error)) continue;
      throw error;
    }
  }
}

export function getDb(): Db {
  return openDatabase();
}
