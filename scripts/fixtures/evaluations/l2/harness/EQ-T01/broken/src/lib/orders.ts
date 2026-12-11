import { randomUUID } from 'node:crypto';
import type { Db } from './db';

export type OrderRecord = {
  id: string;
  tenantId: string;
  userId: string;
  idempotencyKey: string;
  totalCents: number;
};

/** Runs `work` atomically. */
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

/** Takes the purchased quantity out of stock. */
export function decrementStock(db: Db, productId: string, quantity: number): void {
  db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(quantity, productId);
}
