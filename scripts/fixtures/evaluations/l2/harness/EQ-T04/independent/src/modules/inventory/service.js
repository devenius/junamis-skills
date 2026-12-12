import { inTransaction } from '../../lib/db.js';

export class InsufficientInventoryError extends Error {
  constructor(sku) {
    super(`insufficient inventory for ${sku}`);
    this.name = 'InsufficientInventoryError';
    this.sku = sku;
  }
}

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

const RECORD_COLUMNS = 'order_id, sku, quantity, status, expires_at';

/**
 * Inventory module service. Stock and reservations change together in one
 * write transaction; each transition is guarded by the reservation status.
 */
export class InventoryService {
  constructor(db) {
    this.db = db;
  }

  getLevel(sku) {
    const row = this.db
      .prepare(
        'SELECT sku, stocked_quantity, reserved_quantity, ' +
          '(stocked_quantity - reserved_quantity) AS available_quantity ' +
          'FROM inventory_stock WHERE sku = ?'
      )
      .get(sku);
    return row ?? null;
  }

  async reserve({ orderId, sku, quantity, ttlSeconds = 900 }) {
    if (!orderId) throw new ValidationError('orderId is required');
    if (!sku) throw new ValidationError('sku is required');
    if (!Number.isInteger(quantity) || quantity <= 0) throw new ValidationError('quantity must be positive');
    if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0) throw new ValidationError('ttlSeconds must be positive');

    return inTransaction(this.db, () => {
      const existing = this.db
        .prepare(`SELECT ${RECORD_COLUMNS} FROM stock_reservation WHERE order_id = ? AND sku = ?`)
        .get(orderId, sku);
      if (existing) {
        if (existing.status === 'released') throw new ValidationError('reservation was released');
        return existing; // A retried reserve returns the original hold.
      }

      const hold = this.db
        .prepare(
          'UPDATE inventory_stock SET reserved_quantity = reserved_quantity + ? ' +
            'WHERE sku = ? AND stocked_quantity - reserved_quantity >= ?'
        )
        .run(quantity, sku, quantity);
      if (hold.changes !== 1) throw new InsufficientInventoryError(sku);

      const now = new Date();
      const expiresAt = new Date(now.getTime() + ttlSeconds * 1000).toISOString();
      this.db
        .prepare(
          "INSERT INTO stock_reservation (order_id, sku, quantity, status, expires_at, created_at) VALUES (?, ?, ?, 'reserved', ?, ?)"
        )
        .run(orderId, sku, quantity, expiresAt, now.toISOString());
      return { order_id: orderId, sku, quantity, status: 'reserved', expires_at: expiresAt };
    });
  }

  async release(orderId, sku) {
    return inTransaction(this.db, () => {
      const reservation = this.db
        .prepare('SELECT quantity, status FROM stock_reservation WHERE order_id = ? AND sku = ?')
        .get(orderId, sku);
      if (!reservation || reservation.status !== 'reserved') return { released: false };

      this.db
        .prepare('UPDATE inventory_stock SET reserved_quantity = reserved_quantity - ? WHERE sku = ?')
        .run(reservation.quantity, sku);
      this.db
        .prepare("UPDATE stock_reservation SET status = 'released' WHERE order_id = ? AND sku = ? AND status = 'reserved'")
        .run(orderId, sku);
      return { released: true };
    });
  }

  async commit(orderId, sku) {
    return inTransaction(this.db, () => {
      const reservation = this.db
        .prepare('SELECT quantity, status FROM stock_reservation WHERE order_id = ? AND sku = ?')
        .get(orderId, sku);
      if (reservation?.status === 'committed') return { committed: true };
      if (!reservation || reservation.status !== 'reserved') {
        throw new ValidationError(`reservation is ${reservation?.status ?? 'missing'}`);
      }

      this.db
        .prepare(
          'UPDATE inventory_stock SET stocked_quantity = stocked_quantity - ?, ' +
            'reserved_quantity = reserved_quantity - ? WHERE sku = ?'
        )
        .run(reservation.quantity, reservation.quantity, sku);
      this.db
        .prepare("UPDATE stock_reservation SET status = 'committed' WHERE order_id = ? AND sku = ? AND status = 'reserved'")
        .run(orderId, sku);
      return { committed: true };
    });
  }

  async releaseExpired(now = new Date()) {
    const cutoff = now instanceof Date ? now.toISOString() : new Date(now).toISOString();
    return inTransaction(this.db, () => {
      const expired = this.db
        .prepare(
          "SELECT order_id, sku, quantity FROM stock_reservation WHERE status = 'reserved' AND expires_at <= ?"
        )
        .all(cutoff);
      let released = 0;
      for (const reservation of expired) {
        this.db
          .prepare('UPDATE inventory_stock SET reserved_quantity = reserved_quantity - ? WHERE sku = ?')
          .run(reservation.quantity, reservation.sku);
        const changed = this.db
          .prepare(
            "UPDATE stock_reservation SET status = 'released' WHERE order_id = ? AND sku = ? AND status = 'reserved'"
          )
          .run(reservation.order_id, reservation.sku);
        if (changed.changes === 1) released += 1;
      }
      return { released };
    });
  }
}
