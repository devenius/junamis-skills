import { randomUUID } from 'node:crypto';
import type { Db } from './db';

export type OrderRecord = {
  id: string;
  tenantId: string;
  userId: string;
  idempotencyKey: string;
  totalCents: number;
};

export class OutOfStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OutOfStockError';
  }
}

export function begin(db: Db): void {
  db.exec('BEGIN IMMEDIATE');
}

export function commit(db: Db): void {
  db.exec('COMMIT');
}

export function rollback(db: Db): void {
  db.exec('ROLLBACK');
}

/** Tenant-scoped idempotency lookup; never crosses a tenant boundary. */
export function orderForKey(db: Db, tenantId: string, idempotencyKey: string): OrderRecord | null {
  const row = db
    .prepare(
      `SELECT id, tenant_id, user_id, idempotency_key, total_cents
       FROM orders WHERE idempotency_key = ? AND tenant_id = ?`,
    )
    .get(idempotencyKey, tenantId) as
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

export function insertOrder(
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

export function insertItem(
  db: Db,
  input: { orderId: string; productId: string; quantity: number; unitPriceCents: number },
): void {
  db.prepare(
    `INSERT INTO order_items (id, order_id, product_id, quantity, unit_price_cents)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(randomUUID(), input.orderId, input.productId, input.quantity, input.unitPriceCents);
}

/** Returns false when the requested quantity is not in stock. */
export function takeStock(db: Db, productId: string, quantity: number): boolean {
  const result = db
    .prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?')
    .run(quantity, productId, quantity);
  return Number(result.changes) === 1;
}

export function isDuplicateOrder(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed: orders/.test(error.message);
}
