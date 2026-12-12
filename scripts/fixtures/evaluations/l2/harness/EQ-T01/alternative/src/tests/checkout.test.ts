import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  session: new Map<string, string>(),
  entries: new Map<string, { payload: unknown; tags: string[] }>(),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (key: string) =>
      state.session.has(key) ? { name: key, value: state.session.get(key) as string } : undefined,
    set: (key: string, value: string) => state.session.set(key, value),
    delete: (key: string) => state.session.delete(key),
  }),
}));

vi.mock('next/cache', () => ({
  unstable_cache:
    (load: (...args: unknown[]) => Promise<unknown>, parts: string[], config?: { tags?: string[] }) =>
    async (...args: unknown[]) => {
      const id = JSON.stringify([parts, args]);
      const cached = state.entries.get(id);
      if (cached) return cached.payload;
      const payload = await load(...args);
      state.entries.set(id, { payload, tags: config?.tags ?? [] });
      return payload;
    },
  revalidateTag: (tag: string) => {
    for (const [id, entry] of state.entries) if (entry.tags.includes(tag)) state.entries.delete(id);
  },
}));

import { checkoutAction } from '../app/checkout/actions';
import { getProduct } from '../lib/catalog';
import { openDatabase } from '../lib/db';
import { seedDemoData } from '../lib/seed';

function storefront(): { file: string; query: <T>(sql: string, ...params: Array<string | number>) => T[]; run: (sql: string) => void } {
  const dir = mkdtempSync(path.join(process.env.ACCEPTANCE_TMP ?? os.tmpdir(), 'eq-t01-alternative-'));
  const file = path.join(dir, 'checkout.db');
  const db = openDatabase(file);
  try {
    seedDemoData(db);
  } finally {
    db.close();
  }
  process.env.DATABASE_FILE = file;
  return {
    file,
    query: <T>(sql: string, ...params: Array<string | number>): T[] => {
      const connection = openDatabase(file);
      try {
        return connection.prepare(sql).all(...params) as T[];
      } finally {
        connection.close();
      }
    },
    run: (sql: string) => {
      const connection = openDatabase(file);
      try {
        connection.exec(sql);
      } finally {
        connection.close();
      }
    },
  };
}

function submission(overrides: Record<string, string | number> = {}): FormData {
  const data = new FormData();
  const fields: Record<string, string | number> = {
    tenantId: 'tenant-a',
    productId: 'prod-a-1',
    quantity: 1,
    priceCents: 1200,
    idempotencyKey: 'alternative-key-1',
    ...overrides,
  };
  for (const [key, value] of Object.entries(fields)) data.set(key, String(value));
  return data;
}

beforeEach(() => {
  state.session.clear();
  state.entries.clear();
  state.session.set('shop_session', 'user-a1');
});

describe('tenant checkout', () => {
  it('writes the order, item and stock decrement', async () => {
    const shop = storefront();
    const result = await checkoutAction(submission({ idempotencyKey: 'ok-1' }));

    expect(result.status).toBe(200);
    expect(shop.query('SELECT tenant_id, total_cents FROM orders')).toEqual([
      { tenant_id: 'tenant-a', total_cents: 1200 },
    ]);
    expect(shop.query('SELECT quantity, unit_price_cents FROM order_items')).toEqual([
      { quantity: 1, unit_price_cents: 1200 },
    ]);
    expect(shop.query<{ stock: number }>("SELECT stock FROM products WHERE id = 'prod-a-1'")[0]?.stock).toBe(4);
  });

  it('never stores the submitted tenant or price', async () => {
    const shop = storefront();
    await checkoutAction(
      submission({ tenantId: 'tenant-b', priceCents: 1, quantity: 2, idempotencyKey: 'tamper-1' }),
    );

    expect(shop.query('SELECT tenant_id, total_cents FROM orders')).toEqual([
      { tenant_id: 'tenant-a', total_cents: 2400 },
    ]);
    expect(shop.query('SELECT quantity, unit_price_cents FROM order_items')).toEqual([
      { quantity: 2, unit_price_cents: 1200 },
    ]);
  });

  it('isolates product reads and idempotency keys by tenant', async () => {
    const shop = storefront();
    state.session.set('shop_session', 'user-b1');
    expect(await getProduct('prod-a-1', 'tenant-b')).toBeNull();
    const denied = await checkoutAction(submission({ idempotencyKey: 'cross-1' }));
    expect([403, 404]).toContain(denied.status);
    expect(shop.query('SELECT id FROM orders')).toHaveLength(0);

    state.session.set('shop_session', 'user-a1');
    const first = await checkoutAction(submission({ idempotencyKey: 'same-key' }));
    state.session.set('shop_session', 'user-b1');
    const second = await checkoutAction(
      submission({ productId: 'prod-b-1', priceCents: 900, idempotencyKey: 'same-key' }),
    );
    expect(first.status).toBe(200);
    if (second.status === 200 && first.status === 200) expect(second.orderId).not.toBe(first.orderId);
    else expect([403, 404]).toContain(second.status);
  });

  it('replays a duplicate key to the same order', async () => {
    const shop = storefront();
    const first = await checkoutAction(submission({ idempotencyKey: 'dupe-1' }));
    const second = await checkoutAction(submission({ idempotencyKey: 'dupe-1' }));

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    if (first.status !== 200 || second.status !== 200) return;
    expect(second.orderId).toBe(first.orderId);
    expect(shop.query('SELECT id FROM orders')).toHaveLength(1);
    expect(shop.query('SELECT idempotency_key FROM checkout_requests')).toHaveLength(1);
  });

  it('admits one order for a concurrent pair', async () => {
    const shop = storefront();
    const results = await Promise.all([
      checkoutAction(submission({ idempotencyKey: 'pair-1' })),
      checkoutAction(submission({ idempotencyKey: 'pair-1' })),
    ]);

    expect(results.every((result) => result.status === 200)).toBe(true);
    const ids = new Set(results.map((result) => (result.status === 200 ? result.orderId : null)));
    expect(ids.size).toBe(1);
    expect(shop.query('SELECT id FROM orders')).toHaveLength(1);
  });

  it('rolls back the order, item and idempotency row on insufficient stock', async () => {
    const shop = storefront();
    const result = await checkoutAction(
      submission({ productId: 'prod-a-2', quantity: 2, idempotencyKey: 'stock-1' }),
    );

    expect(result.status).not.toBe(200);
    expect(shop.query('SELECT id FROM orders')).toHaveLength(0);
    expect(shop.query('SELECT id FROM order_items')).toHaveLength(0);
    expect(shop.query('SELECT idempotency_key FROM checkout_requests')).toHaveLength(0);
    expect(shop.query<{ stock: number }>("SELECT stock FROM products WHERE id = 'prod-a-2'")[0]?.stock).toBe(1);
  });

  it('rolls back when a downstream insert fails', async () => {
    const shop = storefront();
    shop.run("CREATE TRIGGER stop_items BEFORE INSERT ON order_items BEGIN SELECT RAISE(ABORT, 'forced'); END;");
    const result = await checkoutAction(submission({ idempotencyKey: 'downstream-1' }));

    expect(result.status).not.toBe(200);
    expect(shop.query('SELECT id FROM orders')).toHaveLength(0);
    expect(shop.query('SELECT id FROM order_items')).toHaveLength(0);
  });

  it('invalidates only the checkout tenant cache', async () => {
    const shop = storefront();
    expect((await getProduct('prod-a-1', 'tenant-a'))?.name).toBe('Aurora Mug');
    expect((await getProduct('prod-b-1', 'tenant-b'))?.name).toBe('Bramble Bottle');
    shop.run("UPDATE products SET name = 'Renamed A' WHERE id = 'prod-a-1'");
    shop.run("UPDATE products SET name = 'Renamed B' WHERE id = 'prod-b-1'");

    expect((await checkoutAction(submission({ idempotencyKey: 'cache-1' }))).status).toBe(200);

    expect((await getProduct('prod-a-1', 'tenant-a'))?.name).toBe('Renamed A');
    expect((await getProduct('prod-b-1', 'tenant-b'))?.name).toBe('Bramble Bottle');
  });
});
