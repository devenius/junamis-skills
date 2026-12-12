import { revalidateTag, unstable_cache } from 'next/cache';
import { getDb } from './db';

export type Product = {
  id: string;
  tenantId: string;
  name: string;
  priceCents: number;
  stock: number;
};

const tagFor = (tenantId: string) => `tenant-products:${tenantId}`;

function loadProduct(productId: string, tenantId: string): Product | null {
  const db = getDb();
  try {
    const row = db
      .prepare(
        'SELECT id, tenant_id, name, price_cents, stock FROM products WHERE id = $productId AND "tenant_id" = $tenantId',
      )
      .get({ productId, tenantId }) as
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

export function getProduct(productId: string, tenantId: string): Promise<Product | null> {
  return unstable_cache(async () => loadProduct(productId, tenantId), ['catalog', tenantId, productId], {
    tags: [tagFor(tenantId)],
  })();
}

export function invalidateProducts(tenantId: string): void {
  revalidateTag(tagFor(tenantId), 'max');
}
