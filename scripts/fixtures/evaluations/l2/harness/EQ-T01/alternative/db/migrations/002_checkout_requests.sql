-- Durable, tenant-scoped idempotency records for checkout submissions.
CREATE TABLE checkout_requests (
  tenant_id       TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  order_id        TEXT,
  created_at      TEXT NOT NULL,
  PRIMARY KEY (tenant_id, idempotency_key)
);
