-- One order per tenant and idempotency key.
CREATE UNIQUE INDEX orders_tenant_idempotency_key_idx
  ON orders (tenant_id, idempotency_key);
