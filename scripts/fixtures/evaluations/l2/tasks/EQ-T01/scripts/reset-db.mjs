#!/usr/bin/env node
// Recreates the local development database from the migrations and seed data.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const file = process.env.DATABASE_FILE ?? path.join(process.cwd(), '.data', 'checkout.db');
for (const suffix of ['', '-wal', '-shm']) {
  fs.rmSync(file + suffix, { force: true });
}
fs.mkdirSync(path.dirname(file), { recursive: true });

const db = new DatabaseSync(file);
db.exec('PRAGMA foreign_keys = ON;');
const migrationsDir = path.join(process.cwd(), 'db', 'migrations');
for (const name of fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
  db.exec(fs.readFileSync(path.join(migrationsDir, name), 'utf8'));
}
db.exec(fs.readFileSync(path.join(process.cwd(), 'db', 'seed.sql'), 'utf8'));
db.close();
console.log(`database ready: ${file}`);
