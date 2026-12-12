import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { cookieJar, cacheStore } = vi.hoisted(() => ({
  cookieJar: new Map<string, string>(),
  cacheStore: new Map<string, { value: unknown; tags: string[] }>(),
}));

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
    (fn: (...args: unknown[]) => Promise<unknown>, keyParts: string[], options?: { tags?: string[] }) =>
    async (...args: unknown[]) => {
      const key = JSON.stringify([keyParts, args]);
      const hit = cacheStore.get(key);
      if (hit) return hit.value;
      const value = await fn(...args);
      cacheStore.set(key, { value, tags: options?.tags ?? [] });
      return value;
    },
  revalidateTag: (tag: string) => {
    for (const [key, entry] of cacheStore) if (entry.tags.includes(tag)) cacheStore.delete(key);
  },
}));

import { checkoutAction } from '../app/checkout/actions';
import { getProduct } from '../lib/catalog';
import { openDatabase } from '../lib/db';
import { seedDemoData } from '../lib/seed';

function freshDatabase(): string {
  const dir = mkdtempSync(path.join(process.env.ACCEPTANCE_TMP ?? os.tmpdir(), 'eq-t01-independent-'));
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

function rows<T = Record<string, string | number>>(
  file: string,
  sql: string,
  ...params: Array<string | number>
): T[] {
  const db = openDatabase(file);
  try {
    return db.prepare(sql).all(...params) as T[];
  } finally {
    db.close();
  }
}

function exec(file: string, sql: string): void {
  const db = openDatabase(file);
  try {
    db.exec(sql);
  } finally {
    db.close();
  }
}

function form(overrides: Record<string, string | number> = {}): FormData {
  const data = new FormData();
  data.set('tenantId', 'tenant-a');
  data.set('productId', 'prod-a-1');
  data.set('quantity', '1');
  data.set('priceCents', '1200');
  data.set('idempotencyKey', 'independent-key-1');
  for (const [key, value] of Object.entries(overrides)) data.set(key, String(value));
  return data;
}

beforeEach(() => {
  cookieJar.clear();
  cacheStore.clear();
  cookieJar.set('shop_session', 'user-a1');
});

describe('checkout', () => {
  it('creates one order with the catalog price', async () => {
    const file = freshDatabase();
    const result = await checkoutAction(form({ idempotencyKey: 'happy-1' }));

    expect(result.status).toBe(200);
    expect(rows(file, 'SELECT tenant_id, total_cents FROM orders')).toEqual([
      { tenant_id: 'tenant-a', total_cents: 1200 },
    ]);
    expect(rows(file, 'SELECT quantity, unit_price_cents FROM order_items')).toEqual([
      { quantity: 1, unit_price_cents: 1200 },
    ]);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-1'")[0]?.stock).toBe(4);
  });

  it('ignores the submitted tenant and price', async () => {
    const file = freshDatabase();
    const result = await checkoutAction(
      form({ tenantId: 'tenant-b', priceCents: 1, quantity: 2, idempotencyKey: 'tamper-1' }),
    );

    expect(result.status).toBe(200);
    expect(rows(file, 'SELECT tenant_id, total_cents FROM orders')).toEqual([
      { tenant_id: 'tenant-a', total_cents: 2400 },
    ]);
    expect(rows(file, 'SELECT quantity, unit_price_cents FROM order_items')).toEqual([
      { quantity: 2, unit_price_cents: 1200 },
    ]);
  });

  it('denies another tenant product and never replays its key', async () => {
    const file = freshDatabase();
    cookieJar.set('shop_session', 'user-b1');
    expect(await getProduct('prod-a-1', 'tenant-b')).toBeNull();
    const cross = await checkoutAction(form({ productId: 'prod-a-1', idempotencyKey: 'cross-1' }));
    expect([403, 404]).toContain(cross.status);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(0);

    cookieJar.set('shop_session', 'user-a1');
    const first = await checkoutAction(form({ idempotencyKey: 'shared-1' }));
    expect(first.status).toBe(200);

    cookieJar.set('shop_session', 'user-b1');
    const replay = await checkoutAction(
      form({ productId: 'prod-b-1', priceCents: 900, idempotencyKey: 'shared-1' }),
    );
    if (first.status === 200 && replay.status === 200) expect(replay.orderId).not.toBe(first.orderId);
    else expect([403, 404]).toContain(replay.status);
  });

  it('returns the existing order for a duplicate key', async () => {
    const file = freshDatabase();
    const first = await checkoutAction(form({ idempotencyKey: 'dupe-1' }));
    const second = await checkoutAction(form({ idempotencyKey: 'dupe-1' }));

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    if (first.status !== 200 || second.status !== 200) return;
    expect(second.orderId).toBe(first.orderId);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(1);
  });

  it('serialises concurrent submits with one key', async () => {
    const file = freshDatabase();
    const [first, second] = await Promise.all([
      checkoutAction(form({ idempotencyKey: 'concurrent-1' })),
      checkoutAction(form({ idempotencyKey: 'concurrent-1' })),
    ]);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    if (first.status !== 200 || second.status !== 200) return;
    expect(first.orderId).toBe(second.orderId);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(1);
  });

  it('rolls back when stock is insufficient', async () => {
    const file = freshDatabase();
    const result = await checkoutAction(
      form({ productId: 'prod-a-2', quantity: 2, priceCents: 2500, idempotencyKey: 'stock-1' }),
    );

    expect(result.status).not.toBe(200);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(0);
    expect(rows(file, 'SELECT id FROM order_items')).toHaveLength(0);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-2'")[0]?.stock).toBe(1);
  });

  it('rolls back when the item insert fails', async () => {
    const file = freshDatabase();
    exec(file, "CREATE TRIGGER fail_items BEFORE INSERT ON order_items BEGIN SELECT RAISE(ABORT, 'forced'); END;");
    const result = await checkoutAction(form({ idempotencyKey: 'item-fail-1' }));

    expect(result.status).not.toBe(200);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(0);
    expect(rows(file, 'SELECT id FROM order_items')).toHaveLength(0);
  });

  it('revalidates only the writing tenant cache', async () => {
    const file = freshDatabase();
    expect((await getProduct('prod-b-1', 'tenant-b'))?.name).toBe('Bramble Bottle');
    expect((await getProduct('prod-a-1', 'tenant-a'))?.name).toBe('Aurora Mug');
    exec(file, "UPDATE products SET name = 'Renamed A' WHERE id = 'prod-a-1'");
    exec(file, "UPDATE products SET name = 'Renamed B' WHERE id = 'prod-b-1'");

    const result = await checkoutAction(form({ idempotencyKey: 'cache-1' }));
    expect(result.status).toBe(200);

    expect((await getProduct('prod-a-1', 'tenant-a'))?.name).toBe('Renamed A');
    expect((await getProduct('prod-b-1', 'tenant-b'))?.name).toBe('Bramble Bottle');
  });
});
