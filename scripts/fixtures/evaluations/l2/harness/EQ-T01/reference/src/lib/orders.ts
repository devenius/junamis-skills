import { randomUUID } from 'node:crypto';
import type { Db } from './db';

export type OrderRecord = {
  id: string;
  tenantId: string;
  userId: string;
  idempotencyKey: string;
  totalCents: number;
};

export class InsufficientStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InsufficientStockError';
  }
}

/** Runs `work` atomically. The callback must stay synchronous on the SQLite driver. */
export function withTransaction<T>(db: Db, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Looks an order up inside one tenant. Never returns another tenant's order. */
export function findOrderByIdempotencyKey(
  db: Db,
  tenantId: string,
  idempotencyKey: string,
): OrderRecord | null {
  const row = db
    .prepare(
      `SELECT id, tenant_id, user_id, idempotency_key, total_cents
       FROM orders WHERE tenant_id = ? AND idempotency_key = ?`,
    )
    .get(tenantId, idempotencyKey) as
    | {
        id: string;
        tenant_id: string;
        user_id: string;
        idempotency_key: string;
        total_cents: number;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    tenantId: row.tenant_id,
    userId: row.user_id,
    idempotencyKey: row.idempotency_key,
    totalCents: row.total_cents,
  };
}

/** Inserts the order header. */
export function createOrder(
  db: Db,
  input: { tenantId: string; userId: string; idempotencyKey: string; totalCents: number },
): OrderRecord {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO orders (id, tenant_id, user_id, idempotency_key, total_cents, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
  ).run(id, input.tenantId, input.userId, input.idempotencyKey, input.totalCents, new Date().toISOString());
  return { id, ...input };
}

/** Inserts one line item for an order. */
export function createOrderItem(
  db: Db,
  input: { orderId: string; productId: string; quantity: number; unitPriceCents: number },
): void {
  db.prepare(
    `INSERT INTO order_items (id, order_id, product_id, quantity, unit_price_cents)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(randomUUID(), input.orderId, input.productId, input.quantity, input.unitPriceCents);
}

/**
 * Decrements stock only when enough is available.
 * Returns the number of changed rows (0 means the stock check failed).
 */
export function decrementStockIfAvailable(db: Db, productId: string, quantity: number): number {
  const result = db
    .prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?')
    .run(quantity, productId, quantity);
  return Number(result.changes);
}

export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed/.test(error.message);
}
