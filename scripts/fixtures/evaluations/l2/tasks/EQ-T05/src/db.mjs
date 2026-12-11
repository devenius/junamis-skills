import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// The production driver is asynchronous; yielding after each statement keeps the
// local mirror honest about interleaving.
const yieldToEventLoop = () => new Promise((resolveTurn) => setImmediate(resolveTurn));

class Connection {
  constructor(filename) {
    this.raw = new DatabaseSync(filename);
    this.raw.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 0;');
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

export async function openDatabase({ filename = process.env.APP_DB ?? 'data/app.db' } = {}) {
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
