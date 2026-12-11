import fs from 'node:fs';
import path from 'node:path';
import type { Db } from './db';

const SEED_FILE = path.join(process.cwd(), 'db', 'seed.sql');

/** Loads the synthetic demo rows used by the dev server and the tests. */
export function seedDemoData(db: Db, file: string = SEED_FILE): void {
  db.exec(fs.readFileSync(file, 'utf8'));
}
