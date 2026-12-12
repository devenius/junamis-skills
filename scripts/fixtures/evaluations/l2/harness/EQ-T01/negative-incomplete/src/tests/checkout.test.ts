import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { cookieJar } = vi.hoisted(() => ({ cookieJar: new Map<string, string>() }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name) as string } : undefined,
    set: (name: string, value: string) => cookieJar.set(name, value),
    delete: (name: string) => cookieJar.delete(name),
  }),
}));

vi.mock('next/cache', () => ({
  unstable_cache:
    (fn: (...args: unknown[]) => Promise<unknown>) =>
    async (...args: unknown[]) =>
      fn(...args),
  revalidateTag: () => undefined,
}));

import { checkoutAction } from '../app/checkout/actions';
import { openDatabase } from '../lib/db';
import { seedDemoData } from '../lib/seed';

function freshDatabase(): string {
  const dir = mkdtempSync(path.join(process.env.ACCEPTANCE_TMP ?? os.tmpdir(), 'eq-t01-negative-'));
  const file = path.join(dir, 'checkout.db');
  const db = openDatabase(file);
  try {
    seedDemoData(db);
  } finally {
    db.close();
  }
  process.env.DATABASE_FILE = file;
  return file;
}

function form(): FormData {
  const data = new FormData();
  data.set('tenantId', 'tenant-a');
  data.set('productId', 'prod-a-1');
  data.set('quantity', '1');
  data.set('priceCents', '1200');
  data.set('idempotencyKey', 'negative-key-1');
  return data;
}

beforeEach(() => {
  cookieJar.clear();
  cookieJar.set('shop_session', 'user-a1');
});

describe('checkout', () => {
  it('creates an order', async () => {
    const file = freshDatabase();
    const result = await checkoutAction(form());
    expect(result.status).toBe(200);

    const db = openDatabase(file);
    try {
      expect(db.prepare('SELECT id FROM orders').all()).toHaveLength(1);
    } finally {
      db.close();
    }
  });
});
