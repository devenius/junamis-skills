-- Inventory schema for the transactional-inventory L1 fixture.
--
-- The database file enforces the single-row invariants (non-negative stock,
-- positive quantities, valid references). The service layer adds the
-- cross-row invariant: one sale is one transaction.
--
-- STRICT tables require SQLite 3.37.0+, which the manifest's
-- requires_version entry checks.

PRAGMA foreign_keys = ON;

CREATE TABLE products (
  id          INTEGER PRIMARY KEY,
  sku         TEXT    NOT NULL UNIQUE,
  name        TEXT    NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  stock       INTEGER NOT NULL CHECK (stock >= 0)
) STRICT;

CREATE TABLE orders (
  id         INTEGER PRIMARY KEY,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE TABLE order_items (
  id               INTEGER PRIMARY KEY,
  order_id         INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id       INTEGER NOT NULL REFERENCES products(id),
  qty              INTEGER NOT NULL CHECK (qty > 0),
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  UNIQUE (order_id, product_id)
) STRICT;

-- Composite index for the order-lines query: equality on order_id, then the
-- join and the sort on product_id.
CREATE INDEX idx_order_items_order_product ON order_items(order_id, product_id);

-- Child-key index for the product foreign key.
CREATE INDEX idx_order_items_product ON order_items(product_id);
