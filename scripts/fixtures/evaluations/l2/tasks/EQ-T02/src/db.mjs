import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// The production driver (PostgreSQL) is asynchronous and every statement is a
// round trip. Yielding after each statement keeps this local mirror honest about
// interleaving instead of hiding every race behind a synchronous driver.
const yieldToEventLoop = () => new Promise((resolveTurn) => setImmediate(resolveTurn));

function openRaw(filename) {
  const raw = new DatabaseSync(filename);
  raw.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 0;');
  return raw;
}

class Connection {
  constructor(filename) {
    this.raw = openRaw(filename);
    this.closed = false;
  }

  async get(sql, params = []) {
    await yieldToEventLoop();
    return this.raw.prepare(sql).get(...params);
  }

  async all(sql, params = []) {
    await yieldToEventLoop();
    return this.raw.prepare(sql).all(...params);
  }

  async run(sql, params = []) {
    await yieldToEventLoop();
    const result = this.raw.prepare(sql).run(...params);
    return { changes: Number(result.changes), lastInsertRowid: result.lastInsertRowid };
  }

  async exec(sql) {
    await yieldToEventLoop();
    this.raw.exec(sql);
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    this.raw.close();
  }
}

/**
 * Open the wallet database. The returned handle owns one long-lived connection;
 * `connect()` opens an extra connection for a transaction (the fixture's stand-in
 * for taking a connection from a pool).
 */
export async function openDatabase({ filename = process.env.LEDGER_DB ?? 'data/ledger.db' } = {}) {
  const path = filename === ':memory:' ? filename : resolve(filename);
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const primary = new Connection(path);
  return {
    filename: path,
    get: (sql, params) => primary.get(sql, params),
    all: (sql, params) => primary.all(sql, params),
    run: (sql, params) => primary.run(sql, params),
    exec: (sql) => primary.exec(sql),
    connect: () => Promise.resolve(new Connection(path)),
    close: () => primary.close(),
  };
}
