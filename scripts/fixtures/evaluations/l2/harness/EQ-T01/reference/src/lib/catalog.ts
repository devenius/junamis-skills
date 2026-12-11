import { revalidateTag, unstable_cache } from 'next/cache';
import { getDb } from './db';

export type Product = {
  id: string;
  tenantId: string;
  name: string;
  priceCents: number;
  stock: number;
};

function queryProduct(productId: string, tenantId: string): Product | null {
  const db = getDb();
  try {
    const row = db
      .prepare(
        'SELECT id, tenant_id, name, price_cents, stock FROM products WHERE id = ? AND tenant_id = ?',
      )
      .get(productId, tenantId) as
      | { id: string; tenant_id: string; name: string; price_cents: number; stock: number }
      | undefined;
    if (!row) return null;
    return {
      id: row.id,
      tenantId: row.tenant_id,
      name: row.name,
      priceCents: row.price_cents,
      stock: row.stock,
    };
  } finally {
    db.close();
  }
}

/**
 * Reads one product through the Next.js data cache.
 * The tenant is part of both the cache key and the tag so tenants never share
 * an entry and one tenant's write cannot purge another tenant's cache.
 */
export function getProduct(productId: string, tenantId: string): Promise<Product | null> {
  return unstable_cache(
    async () => queryProduct(productId, tenantId),
    ['product', tenantId, productId],
    { tags: ['products', `products:${tenantId}`] },
  )();
}

/** Drops cached product data for one tenant after a catalog-changing write. */
export function invalidateProducts(tenantId: string): void {
  revalidateTag(`products:${tenantId}`, 'max');
}
