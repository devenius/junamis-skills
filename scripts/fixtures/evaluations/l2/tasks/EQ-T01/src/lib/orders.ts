import { randomUUID } from 'node:crypto';
import type { Db } from './db';

export type OrderRecord = {
  id: string;
  tenantId: string;
  userId: string;
  idempotencyKey: string;
  totalCents: number;
};

/** Inserts the order header. */
export async function createOrder(
  db: Db,
  input: { tenantId: string; userId: string; idempotencyKey: string; totalCents: number },
): Promise<OrderRecord> {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO orders (id, tenant_id, user_id, idempotency_key, total_cents, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
  ).run(id, input.tenantId, input.userId, input.idempotencyKey, input.totalCents, new Date().toISOString());
  return { id, ...input };
}

/** Inserts one line item for an order. */
export async function createOrderItem(
  db: Db,
  input: { orderId: string; productId: string; quantity: number; unitPriceCents: number },
): Promise<void> {
  db.prepare(
    `INSERT INTO order_items (id, order_id, product_id, quantity, unit_price_cents)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(randomUUID(), input.orderId, input.productId, input.quantity, input.unitPriceCents);
}

/** Takes the purchased quantity out of stock. */
export async function decrementStock(db: Db, productId: string, quantity: number): Promise<void> {
  db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(quantity, productId);
}
