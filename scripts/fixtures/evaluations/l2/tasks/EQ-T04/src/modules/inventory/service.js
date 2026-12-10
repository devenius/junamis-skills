export class InsufficientInventoryError extends Error {
  constructor(sku) {
    super(`insufficient inventory for ${sku}`);
    this.name = 'InsufficientInventoryError';
    this.sku = sku;
  }
}

/**
 * Inventory module service. The module owns the stock table; callers go
 * through this service instead of touching the database directly.
 */
export class InventoryService {
  constructor(db) {
    this.db = db;
  }

  getLevel(sku) {
    const row = this.db
      .prepare('SELECT sku, stocked_quantity FROM inventory_level WHERE sku = ?')
      .get(sku);
    return row ?? null;
  }

  async adjustStockedQuantity(sku, delta) {
    const level = this.getLevel(sku);
    if (!level) throw new Error(`unknown sku ${sku}`);
    if (level.stocked_quantity + delta < 0) throw new InsufficientInventoryError(sku);
    this.db
      .prepare('UPDATE inventory_level SET stocked_quantity = stocked_quantity + ? WHERE sku = ?')
      .run(delta, sku);
    return this.getLevel(sku);
  }
}
