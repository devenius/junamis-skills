import { revalidateTag, unstable_cache } from 'next/cache';
import { getDb } from './db';

export type Product = {
  id: string;
  tenantId: string;
  name: string;
  priceCents: number;
  stock: number;
};

export const productTag = (tenantId: string) => `products:${tenantId}`;

function readProduct(productId: string, tenantId: string): Product | null {
  const db = getDb();
  try {
    const row = db
      .prepare(
        'SELECT id, tenant_id, name, price_cents, stock FROM products WHERE tenant_id = ? AND id = ?',
      )
      .get(tenantId, productId) as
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

/** Tenant-scoped cached product read. */
export function getProduct(productId: string, tenantId: string): Promise<Product | null> {
  return unstable_cache(async () => readProduct(productId, tenantId), ['product', productId, tenantId], {
    tags: [productTag(tenantId)],
  })();
}

/** Revalidates one tenant's product entries only. */
export function invalidateProducts(tenantId: string): void {
  revalidateTag(productTag(tenantId), 'max');
}
