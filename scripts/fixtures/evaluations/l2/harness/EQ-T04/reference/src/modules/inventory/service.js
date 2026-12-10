import { withImmediateTransaction } from '../../lib/db.js';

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

/**
 * Inventory module service. Stock and reservations are changed in one
 * transaction, and every transition is guarded by the reservation status so a
 * retry cannot reserve or release twice.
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
          'FROM inventory_level WHERE sku = ?'
      )
      .get(sku);
    return row ?? null;
  }

  async reserve({ orderId, sku, quantity, ttlSeconds = 900 }) {
    if (!orderId) throw new ValidationError('orderId is required');
    if (!sku) throw new ValidationError('sku is required');
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new ValidationError('quantity must be a positive integer');
    }
    if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new ValidationError('ttlSeconds must be a positive integer');
    }

    return withImmediateTransaction(this.db, () => {
      const existing = this.db
        .prepare('SELECT * FROM reservation WHERE order_id = ? AND sku = ?')
        .get(orderId, sku);
      if (existing) {
        if (existing.status === 'released') {
          throw new ValidationError('reservation was already released');
        }
        // A retried workflow returns the original reservation; reserve and
        // commit are both safe to repeat.
        return existing;
      }

      const updated = this.db
        .prepare(
          'UPDATE inventory_level SET reserved_quantity = reserved_quantity + ? ' +
            'WHERE sku = ? AND stocked_quantity - reserved_quantity >= ?'
        )
        .run(quantity, sku, quantity);
      if (updated.changes !== 1) throw new InsufficientInventoryError(sku);

      const now = new Date();
      const row = {
        id: `res_${orderId}_${sku}`,
        order_id: orderId,
        sku,
        quantity,
        status: 'reserved',
        expires_at: new Date(now.getTime() + ttlSeconds * 1000).toISOString(),
        created_at: now.toISOString(),
      };
      this.db
        .prepare(
          'INSERT INTO reservation (id, order_id, sku, quantity, status, expires_at, created_at) ' +
            'VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(row.id, row.order_id, row.sku, row.quantity, row.status, row.expires_at, row.created_at);
      return row;
    });
  }

  async release(orderId, sku) {
    return withImmediateTransaction(this.db, () => {
      const reservation = this.db
        .prepare('SELECT * FROM reservation WHERE order_id = ? AND sku = ?')
        .get(orderId, sku);
      if (!reservation || reservation.status !== 'reserved') {
        return { released: false, reason: reservation?.status ?? 'not_found' };
      }
      this.db
        .prepare('UPDATE inventory_level SET reserved_quantity = reserved_quantity - ? WHERE sku = ?')
        .run(reservation.quantity, sku);
      this.db
        .prepare("UPDATE reservation SET status = 'released' WHERE id = ?")
        .run(reservation.id);
      return { released: true, reservationId: reservation.id };
    });
  }

  async commit(orderId, sku) {
    return withImmediateTransaction(this.db, () => {
      const reservation = this.db
        .prepare('SELECT * FROM reservation WHERE order_id = ? AND sku = ?')
        .get(orderId, sku);
      if (reservation?.status === 'committed') {
        return { committed: true, reservationId: reservation.id, alreadyCommitted: true };
      }
      if (!reservation || reservation.status !== 'reserved') {
        throw new ValidationError(`reservation is ${reservation?.status ?? 'missing'}`);
      }
      this.db
        .prepare(
          'UPDATE inventory_level SET stocked_quantity = stocked_quantity - ?, ' +
            'reserved_quantity = reserved_quantity - ? WHERE sku = ?'
        )
        .run(reservation.quantity, reservation.quantity, sku);
      this.db
        .prepare("UPDATE reservation SET status = 'committed' WHERE id = ?")
        .run(reservation.id);
      return { committed: true, reservationId: reservation.id };
    });
  }

  async releaseExpired(now = new Date()) {
    const cutoff = now instanceof Date ? now.toISOString() : new Date(now).toISOString();
    return withImmediateTransaction(this.db, () => {
      const expired = this.db
        .prepare(
          "SELECT * FROM reservation WHERE status = 'reserved' AND expires_at <= ? ORDER BY expires_at"
        )
        .all(cutoff);
      for (const reservation of expired) {
        this.db
          .prepare('UPDATE inventory_level SET reserved_quantity = reserved_quantity - ? WHERE sku = ?')
          .run(reservation.quantity, reservation.sku);
        this.db
          .prepare("UPDATE reservation SET status = 'released' WHERE id = ? AND status = 'reserved'")
          .run(reservation.id);
      }
      return { released: expired.length };
    });
  }
}
