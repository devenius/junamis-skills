export class InventoryConflictError extends Error {
  constructor(sku) {
    super(`inventory conflict for ${sku}`);
    this.name = 'InventoryConflictError';
    this.sku = sku;
  }
}

export class ReservationStateError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ReservationStateError';
  }
}

/** Run a synchronous write unit under SQLite's immediate write lock. */
function writeLock(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const value = work();
    db.exec('COMMIT');
    return value;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // SQLite already rolled the transaction back.
    }
    throw error;
  }
}

const PUBLIC_FIELDS = 'order_id, sku, quantity, status, expires_at';

export class InventoryService {
  constructor(db) {
    this.db = db;
  }

  getLevel(sku) {
    return (
      this.db
        .prepare(
          'SELECT sku, stocked_quantity, reserved_quantity, ' +
            '(stocked_quantity - reserved_quantity) AS available_quantity FROM inventory_level WHERE sku = ?'
        )
        .get(sku) ?? null
    );
  }

  async reserve({ orderId, sku, quantity, ttlSeconds = 900 }) {
    if (!orderId || !sku) throw new ReservationStateError('orderId and sku are required');
    if (!Number.isInteger(quantity) || quantity <= 0) throw new ReservationStateError('invalid quantity');
    if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0) throw new ReservationStateError('invalid ttlSeconds');

    return writeLock(this.db, () => {
      const prior = this.db
        .prepare(`SELECT ${PUBLIC_FIELDS} FROM reservation WHERE order_id = ? AND sku = ?`)
        .get(orderId, sku);
      if (prior && prior.status !== 'released') return prior;
      if (prior) throw new ReservationStateError('reservation already released');

      const hold = this.db
        .prepare(
          'UPDATE inventory_level SET reserved_quantity = reserved_quantity + ? ' +
            'WHERE sku = ? AND stocked_quantity - reserved_quantity >= ?'
        )
        .run(quantity, sku, quantity);
      if (hold.changes !== 1) throw new InventoryConflictError(sku);

      const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
      this.db
        .prepare(
          "INSERT INTO reservation (order_id, sku, quantity, status, expires_at) VALUES (?, ?, ?, 'reserved', ?)"
        )
        .run(orderId, sku, quantity, expiresAt);
      return { order_id: orderId, sku, quantity, status: 'reserved', expires_at: expiresAt };
    });
  }

  async release(orderId, sku) {
    return writeLock(this.db, () => {
      const changed = this.db
        .prepare(
          "UPDATE reservation SET status = 'released' WHERE order_id = ? AND sku = ? AND status = 'reserved'"
        )
        .run(orderId, sku);
      if (changed.changes !== 1) return { released: false };
      const reservation = this.db
        .prepare('SELECT quantity FROM reservation WHERE order_id = ? AND sku = ?')
        .get(orderId, sku);
      this.db
        .prepare('UPDATE inventory_level SET reserved_quantity = reserved_quantity - ? WHERE sku = ?')
        .run(reservation.quantity, sku);
      return { released: true };
    });
  }

  async commit(orderId, sku) {
    return writeLock(this.db, () => {
      const reservation = this.db
        .prepare('SELECT quantity, status FROM reservation WHERE order_id = ? AND sku = ?')
        .get(orderId, sku);
      if (reservation?.status === 'committed') return { committed: true };
      if (reservation?.status !== 'reserved') {
        throw new ReservationStateError(`reservation is ${reservation?.status ?? 'missing'}`);
      }
      const changed = this.db
        .prepare(
          "UPDATE reservation SET status = 'committed' WHERE order_id = ? AND sku = ? AND status = 'reserved'"
        )
        .run(orderId, sku);
      if (changed.changes !== 1) throw new ReservationStateError('reservation changed concurrently');
      this.db
        .prepare(
          'UPDATE inventory_level SET stocked_quantity = stocked_quantity - ?, ' +
            'reserved_quantity = reserved_quantity - ? WHERE sku = ?'
        )
        .run(reservation.quantity, reservation.quantity, sku);
      return { committed: true };
    });
  }

  async releaseExpired(now = new Date()) {
    const cutoff = now instanceof Date ? now.toISOString() : new Date(now).toISOString();
    return writeLock(this.db, () => {
      // One guarded statement claims every expired hold, so overlapping runs
      // cannot release the same reservation twice.
      const expired = this.db
        .prepare(
          "UPDATE reservation SET status = 'released' " +
            "WHERE status = 'reserved' AND expires_at <= ? RETURNING sku, quantity"
        )
        .all(cutoff);
      for (const reservation of expired) {
        this.db
          .prepare('UPDATE inventory_level SET reserved_quantity = reserved_quantity - ? WHERE sku = ?')
          .run(reservation.quantity, reservation.sku);
      }
      return { released: expired.length };
    });
  }
}
