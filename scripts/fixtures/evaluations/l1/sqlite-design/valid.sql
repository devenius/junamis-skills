PRAGMA foreign_keys = ON;
INSERT INTO customers (id, email) VALUES (1, 'a@example.com');
INSERT INTO orders (id, customer_id, total_cents, status) VALUES (10, 1, 1999, 'open');
INSERT INTO orders (id, customer_id, total_cents, status) VALUES (11, 1, 2599, 'paid');
