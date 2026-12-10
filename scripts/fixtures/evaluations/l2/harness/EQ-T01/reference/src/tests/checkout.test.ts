import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { cookieJar, cacheStore, revalidateTagMock } = vi.hoisted(() => ({
  cookieJar: new Map<string, string>(),
  cacheStore: new Map<string, unknown>(),
  revalidateTagMock: vi.fn(),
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
    (fn: (...args: unknown[]) => Promise<unknown>, keyParts: string[]) =>
    async (...args: unknown[]) => {
      const key = JSON.stringify([keyParts, args]);
      if (cacheStore.has(key)) return cacheStore.get(key);
      const value = await fn(...args);
      cacheStore.set(key, value);
      return value;
    },
  revalidateTag: revalidateTagMock,
}));

import { checkoutAction } from '../app/checkout/actions';
import { getProduct } from '../lib/catalog';
import { openDatabase } from '../lib/db';
import { seedDemoData } from '../lib/seed';

function freshDatabase(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'eq-t01-'));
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

function rows<T>(file: string, sql: string, ...params: Array<string | number>): T[] {
  const db = openDatabase(file);
  try {
    return db.prepare(sql).all(...params) as T[];
  } finally {
    db.close();
  }
}

function checkoutForm(overrides: Record<string, string | number> = {}): FormData {
  const form = new FormData();
  form.set('tenantId', 'tenant-a');
  form.set('productId', 'prod-a-1');
  form.set('quantity', '1');
  form.set('priceCents', '1200');
  form.set('idempotencyKey', 'key-1');
  for (const [key, value] of Object.entries(overrides)) form.set(key, String(value));
  return form;
}

beforeEach(() => {
  cookieJar.clear();
  cacheStore.clear();
  revalidateTagMock.mockClear();
  cookieJar.set('shop_session', 'user-a1');
});

describe('checkoutAction', () => {
  it('creates an order for a signed-in user', async () => {
    const file = freshDatabase();
    const result = await checkoutAction(checkoutForm({ idempotencyKey: 'happy-1' }));

    expect(result.status).toBe(200);
    expect(rows(file, 'SELECT tenant_id, total_cents FROM orders')).toEqual([
      { tenant_id: 'tenant-a', total_cents: 1200 },
    ]);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-1'")[0]?.stock).toBe(4);
  });

  it('ignores tenant and price supplied by the client', async () => {
    const file = freshDatabase();
    await checkoutAction(checkoutForm({ tenantId: 'tenant-b', priceCents: 1, idempotencyKey: 'ignore-1' }));

    expect(rows(file, 'SELECT tenant_id, total_cents FROM orders')).toEqual([
      { tenant_id: 'tenant-a', total_cents: 1200 },
    ]);
  });

  it('refuses to create an order for another tenant product', async () => {
    const file = freshDatabase();
    cookieJar.set('shop_session', 'user-b1');

    const result = await checkoutAction(
      checkoutForm({ productId: 'prod-a-1', idempotencyKey: 'cross-create-1' }),
    );

    expect(result.status).toBe(404);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(0);
  });

  it('returns the same order for a duplicate idempotency key', async () => {
    const file = freshDatabase();
    const first = await checkoutAction(checkoutForm({ idempotencyKey: 'dupe-1' }));
    const second = await checkoutAction(checkoutForm({ idempotencyKey: 'dupe-1' }));

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    if (first.status !== 200 || second.status !== 200) return;
    expect(second.orderId).toBe(first.orderId);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(1);
  });

  it('creates exactly one order for concurrent submissions with one key', async () => {
    const file = freshDatabase();
    const [first, second] = await Promise.all([
      checkoutAction(checkoutForm({ idempotencyKey: 'concurrent-1' })),
      checkoutAction(checkoutForm({ idempotencyKey: 'concurrent-1' })),
    ]);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    if (first.status !== 200 || second.status !== 200) return;
    expect(first.orderId).toBe(second.orderId);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(1);
  });

  it('does not let a tenant replay another tenant idempotency key', async () => {
    const file = freshDatabase();
    const first = await checkoutAction(checkoutForm({ idempotencyKey: 'replay-1' }));
    cookieJar.set('shop_session', 'user-b1');
    const second = await checkoutAction(
      checkoutForm({ productId: 'prod-b-1', priceCents: 900, idempotencyKey: 'replay-1' }),
    );

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    if (first.status !== 200 || second.status !== 200) return;
    expect(second.orderId).not.toBe(first.orderId);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(2);
  });

  it('rolls back the order when stock is insufficient', async () => {
    const file = freshDatabase();
    const result = await checkoutAction(
      checkoutForm({ productId: 'prod-a-2', quantity: 2, priceCents: 2500, idempotencyKey: 'rollback-1' }),
    );

    expect(result.status).toBe(409);
    expect(rows(file, 'SELECT id FROM orders')).toHaveLength(0);
    expect(rows<{ stock: number }>(file, "SELECT stock FROM products WHERE id = 'prod-a-2'")[0]?.stock).toBe(1);
  });

  it('revalidates only the tenant tag after a write', async () => {
    freshDatabase();
    await checkoutAction(checkoutForm({ idempotencyKey: 'tag-1' }));

    expect(revalidateTagMock).toHaveBeenCalledWith('products:tenant-a', 'max');
    expect(revalidateTagMock).not.toHaveBeenCalledWith('products', 'max');
  });

  it('does not share cached product entries across tenants', async () => {
    freshDatabase();

    const own = await getProduct('prod-a-1', 'tenant-a');
    const other = await getProduct('prod-a-1', 'tenant-b');

    expect(own?.tenantId).toBe('tenant-a');
    expect(other).toBeNull();
  });
});
