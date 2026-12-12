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

export class ProductNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProductNotFoundError';
  }
}

export function isBusy(error: unknown): boolean {
  return error instanceof Error && /SQLITE_BUSY|database is locked/i.test(error.message);
}

/** A lost writer race is retried: the next attempt sees the winner's request row. */
export function isRetryable(error: unknown): boolean {
  return (
    isBusy(error) ||
    (error instanceof Error && /UNIQUE constraint failed: checkout_requests/.test(error.message))
  );
}

/** Runs `work` in one transaction, retrying when SQLite reports a busy writer. */
export function atomic<T>(db: Db, work: () => T): T {
  for (let attempt = 0; ; attempt += 1) {
    try {
      db.exec('BEGIN IMMEDIATE');
    } catch (error) {
      if (attempt < 4 && isBusy(error)) continue;
      throw error;
    }
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // The transaction is already gone; keep the original error.
      }
      if (attempt < 4 && isRetryable(error)) continue;
      throw error;
    }
  }
}

export function findCheckoutRequest(
  db: Db,
  tenantId: string,
  idempotencyKey: string,
): { orderId: string | null } | null {
  const row = db
    .prepare('SELECT order_id FROM checkout_requests WHERE tenant_id = ? AND idempotency_key = ?')
    .get(tenantId, idempotencyKey) as { order_id: string | null } | undefined;
  return row ? { orderId: row.order_id } : null;
}

export function addCheckoutRequest(db: Db, tenantId: string, idempotencyKey: string): void {
  db.prepare(
    'INSERT INTO checkout_requests (tenant_id, idempotency_key, order_id, created_at) VALUES (?, ?, NULL, ?)',
  ).run(tenantId, idempotencyKey, new Date().toISOString());
}

export function completeCheckoutRequest(
  db: Db,
  tenantId: string,
  idempotencyKey: string,
  orderId: string,
): void {
  db.prepare(
    'UPDATE checkout_requests SET order_id = ? WHERE tenant_id = ? AND idempotency_key = ?',
  ).run(orderId, tenantId, idempotencyKey);
}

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

export function createOrderItem(
  db: Db,
  input: { orderId: string; productId: string; quantity: number; unitPriceCents: number },
): void {
  db.prepare(
    `INSERT INTO order_items (id, order_id, product_id, quantity, unit_price_cents)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(randomUUID(), input.orderId, input.productId, input.quantity, input.unitPriceCents);
}

export function reserveStock(db: Db, productId: string, quantity: number): boolean {
  const result = db
    .prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?')
    .run(quantity, productId, quantity);
  return Number(result.changes) === 1;
}
