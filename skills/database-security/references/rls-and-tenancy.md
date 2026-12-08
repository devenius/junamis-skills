# RLS and tenant isolation

## When to load this reference

Load when tenant data must be isolated in the database layer: adding tenant keys, enabling row-level security or the engine equivalent, writing policies, carrying tenant context through a pooler, or proving cross-tenant denial.

## Preconditions

Isolation cannot be retrofitted by policy alone. Confirm first:

- Every tenant-owned table has a non-null tenant key.
- Unique constraints and foreign keys include the tenant key, so cross-tenant references cannot exist.
- The tenant key on a row is derived from the authenticated principal, never from client input.
- There is a defined behavior for rows with no tenant (platform-wide reference data, system jobs).

If any precondition fails, fix the model with `database-modeling` before enabling enforcement.

## Policy design (PostgreSQL example)

```sql
ALTER TABLE app.invoice ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.invoice FORCE ROW LEVEL SECURITY;

CREATE POLICY invoice_select ON app.invoice
  FOR SELECT USING (tenant_id = current_setting('app.tenant_id', true)::uuid);

CREATE POLICY invoice_insert ON app.invoice
  FOR INSERT WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

CREATE POLICY invoice_update ON app.invoice
  FOR UPDATE USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

CREATE POLICY invoice_delete ON app.invoice
  FOR DELETE USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
```

Rules that prevent the common failures:

- `USING` filters rows for read and for the old row of `UPDATE`/`DELETE`; `WITH CHECK` constrains the new row. Define both.
- `FORCE` is required when the runtime role owns the table; without it the owner bypasses every policy.
- Superusers and roles with `BYPASSRLS` bypass policies regardless of `FORCE`. The runtime role must have neither.
- A missing setting must fail closed. `current_setting(..., true)` returns null, which makes the predicate null and hides rows; do not add a fallback to a default tenant.
- Policies apply per command; `ALL` policies are easy to get wrong when `WITH CHECK` is omitted.
- Views used for reporting need `security_invoker` (PostgreSQL 15+) or an equivalent review, or they can run as their owner and bypass the caller's policies.

## Session context and pooling

```sql
BEGIN;
SET LOCAL app.tenant_id = '...';   -- transaction-local, cleared at COMMIT/ROLLBACK
-- queries
COMMIT;
```

- Prefer transaction-local settings. A session-level `SET` survives into the next request when a pooler reuses the connection.
- In transaction-pooling mode, set the value inside the same transaction as the queries.
- Never derive the tenant from a header or parameter without validating it against the authenticated session.
- Reset explicitly if the pooler or driver does not guarantee cleanup.
- Test with at least two concurrent requests from different tenants, not sequentially.

## Engine equivalents

| Engine | Mechanism | Limits |
|---|---|---|
| PostgreSQL | RLS, `FORCE`, policies, `SET LOCAL` | Owner, superuser and `BYPASSRLS` bypass; extensions and definer functions must be reviewed. |
| MySQL | Tenant key in every predicate, tenant-scoped views, per-tenant schema or user | No native RLS; correctness depends on every path using the scoped object; enforce with review and tests. |
| SQLite | OS file permissions, one database per tenant, application-level filters | No users or roles; a leaked file exposes all tenants. |
| MongoDB | Tenant field in every document, mandatory filter in the data layer, per-tenant database/collection, scoped roles | Aggregations, `$lookup` and admin paths can bypass an application filter; test them. |

A tenant-scoped view is not isolation by itself. If the application role can read the base table, the view is a convenience.

## Negative test matrix

Run as the real runtime login, from a separate connection, against a tenant that is not the current context.

| Operation | Expected |
|---|---|
| `SELECT` without context | Zero rows or an error, never all rows |
| `SELECT` with tenant A context filtered to tenant B | Zero rows |
| `INSERT` a row for tenant B | Rejected by the check |
| `UPDATE` a tenant B row | Zero rows affected |
| `DELETE` a tenant B row | Zero rows affected |
| Read through a reporting view | Same restrictions as the base table |
| Read through the ORM's relation loading | Same restrictions; no raw connection escape |
| Repeat with a pooled connection reused by tenant B | No leakage of tenant A context |

Record each statement and its observed result. A policy definition is not evidence; the denial is.

## Common mistakes

- Enabling RLS but keeping the application as owner, then testing as owner and concluding it works.
- Using `USING` only, so cross-tenant inserts succeed.
- Enabling RLS on the main table but not on child tables, join tables or audit tables.
- Leaving the migration or admin role reachable by the application.
- Treating a tenant filter in the ORM as enforcement when raw SQL, exports and jobs bypass it.
- Pooling with session-scoped context and no reset.
- Tests that only check the happy tenant and never attempt another tenant.

## Sources

- PostgreSQL 19, *Row Security Policies*: https://www.postgresql.org/docs/19/ddl-rowsecurity.html (accessed 2026-12-08).
- PostgreSQL 19, `CREATE POLICY`: https://www.postgresql.org/docs/19/sql-createpolicy.html (accessed 2026-12-08).
- PostgreSQL 19, *CREATE VIEW* and `security_invoker`: https://www.postgresql.org/docs/19/sql-createview.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *Views* and privilege checking: https://dev.mysql.com/doc/refman/8.4/en/views.html (accessed 2026-12-08).
- MongoDB documentation, *Role-Based Access Control*: https://www.mongodb.com/docs/manual/core/authorization/ (accessed 2026-12-08).
- OWASP, *Authorization Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (accessed 2026-12-08).
