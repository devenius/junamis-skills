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
    const level = this.getLevel(sku);
    if (!level || level.available_quantity < quantity) {
      throw new InsufficientInventoryError(sku);
    }

    // Give the payment provider time to answer before the stock write.
    await new Promise((resolve) => setTimeout(resolve, 10));

    this.db
      .prepare('UPDATE inventory_level SET reserved_quantity = reserved_quantity + ? WHERE sku = ?')
      .run(quantity, sku);

    const now = new Date();
    const row = {
      id: `res_${orderId}_${sku}_${Date.now()}_${Math.random().toString(16).slice(2)}`,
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
  }

  async release(orderId, sku) {
    const reservation = this.db
      .prepare('SELECT * FROM reservation WHERE order_id = ? AND sku = ?')
      .get(orderId, sku);
    if (!reservation) return { released: false, reason: 'not_found' };

    this.db
      .prepare('UPDATE inventory_level SET reserved_quantity = reserved_quantity - ? WHERE sku = ?')
      .run(reservation.quantity, sku);
    this.db
      .prepare("UPDATE reservation SET status = 'released' WHERE id = ?")
      .run(reservation.id);
    return { released: true, reservationId: reservation.id };
  }

  async commit(orderId, sku) {
    const reservation = this.db
      .prepare('SELECT * FROM reservation WHERE order_id = ? AND sku = ?')
      .get(orderId, sku);
    if (!reservation) throw new ValidationError('reservation missing');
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
  }

  async releaseExpired(now = new Date()) {
    const cutoff = now instanceof Date ? now.toISOString() : new Date(now).toISOString();
    const expired = this.db
      .prepare("SELECT * FROM reservation WHERE status = 'reserved' AND expires_at <= ?")
      .all(cutoff);
    let released = 0;
    for (const reservation of expired) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      await this.release(reservation.order_id, reservation.sku);
      released += 1;
    }
    return { released };
  }
}
