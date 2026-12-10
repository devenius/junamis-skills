CREATE TABLE IF NOT EXISTS product (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0)
);

CREATE TABLE IF NOT EXISTS shop_order (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES product (id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO product (id, name, price_cents) VALUES
  ('sku_tshirt', 'Synthetic T-shirt', 1900),
  ('sku_mug', 'Synthetic Mug', 1200)
ON CONFLICT (id) DO NOTHING;
