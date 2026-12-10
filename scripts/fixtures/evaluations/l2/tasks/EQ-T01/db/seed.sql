-- Synthetic demo data. Tenants are fictional and the addresses use example.test.
INSERT OR IGNORE INTO tenants (id, name) VALUES
  ('tenant-a', 'Aurora Goods'),
  ('tenant-b', 'Bramble Supply');

INSERT OR IGNORE INTO users (id, tenant_id, email) VALUES
  ('user-a1', 'tenant-a', 'ada@example.test'),
  ('user-b1', 'tenant-b', 'bo@example.test');

INSERT OR IGNORE INTO products (id, tenant_id, name, price_cents, stock) VALUES
  ('prod-a-1', 'tenant-a', 'Aurora Mug', 1200, 5),
  ('prod-a-2', 'tenant-a', 'Aurora Tee', 2500, 1),
  ('prod-b-1', 'tenant-b', 'Bramble Bottle', 900, 5),
  ('prod-b-2', 'tenant-b', 'Bramble Cap', 1500, 2);
