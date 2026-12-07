# Row-level security and tenant context

## When to load this reference

Load when enabling RLS on tenant or ownership-scoped tables, writing policies per command, passing tenant identity through a connection pooler, diagnosing an owner bypass, or testing cross-tenant access. RLS enforces a key that must already exist in the schema; designing that key belongs to `database-modeling`.

## Who bypasses RLS

| Principal | Bypasses policies? | Control |
|---|---|---|
| Superuser | Always | Never use a superuser as the runtime role. |
| Role with `BYPASSRLS` | Always | Grant only to tightly controlled backup/ETL roles. |
| Table owner, RLS enabled but not forced | Yes | Use a non-owner runtime role and/or `FORCE ROW LEVEL SECURITY`. |
| Table owner with `FORCE ROW LEVEL SECURITY` | No | The owner is subject to policies like other roles. |
| Ordinary role | No | Policies apply to its queries and writes. |

`FORCE ROW LEVEL SECURITY` does not affect superusers or `BYPASSRLS` roles. A test run as the owner or a superuser can pass while production leaks; run the denial tests as the real login role.

## Enable and force

```sql
ALTER TABLE app.invoice ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.invoice FORCE ROW LEVEL SECURITY;
```

`ENABLE` turns policies on. `FORCE` makes the table owner subject to them. If the runtime role owns the table and you cannot move ownership immediately, `FORCE` is the minimum control; moving ownership to `app_owner` is still preferred.

## Policies

```sql
-- Read: rows visible to the tenant
CREATE POLICY invoice_select ON app.invoice
  FOR SELECT TO app_rw
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Insert: the new row must belong to the tenant
CREATE POLICY invoice_insert ON app.invoice
  FOR INSERT TO app_rw
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Update: both the old and the new row must belong to the tenant
CREATE POLICY invoice_update ON app.invoice
  FOR UPDATE TO app_rw
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Delete: only the tenant's rows
CREATE POLICY invoice_delete ON app.invoice
  FOR DELETE TO app_rw
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
```

`USING` filters existing rows for `SELECT`, `UPDATE` and `DELETE`. `WITH CHECK` validates new rows for `INSERT` and the new version of `UPDATE`. If `WITH CHECK` is omitted on a policy that has `USING`, PostgreSQL uses the `USING` expression for the check in the cases the policy covers, but writing both explicitly prevents surprises and documents intent. An `INSERT` policy has no `USING` to fall back on, so always define its `WITH CHECK`.

- `PERMISSIVE` policies are OR-ed; `RESTRICTIVE` policies are AND-ed. At least one permissive policy must allow access.
- Always name `TO` a role or group; omitting it applies the policy to `PUBLIC`.
- Cover every command the role can execute. A `SELECT` policy does not restrict `UPDATE` or `DELETE`.
- A policy on a partitioned table applies to the parent; verify behavior on the target major and test through partitions.

## Tenant context

```sql
BEGIN;
SET LOCAL app.tenant_id = '00000000-0000-0000-0000-000000000001';
SELECT count(*) FROM app.invoice;
COMMIT;
```

Or bind the value without string-building:

```sql
SELECT set_config('app.tenant_id', $1, true);  -- third argument = is_local
```

`current_setting('app.tenant_id', true)` returns `NULL` when unset. `tenant_id = NULL` is unknown, so no rows are visible and no rows pass `WITH CHECK`: the failure is closed. An invalid UUID cast raises an error, which is also closed. Do not use `current_setting('app.tenant_id')` without `missing_ok` unless an error is the desired behavior.

`SET LOCAL` applies only to the current transaction. Outside a transaction it emits a warning and has no lasting effect. A session-level `SET` persists across requests on the same backend and is the classic pooler leak.

## Connection pooling

| Pool mode | Tenant context rule | Failure |
|---|---|---|
| Session pooling | `SET` is scoped to the client session; reset with `DISCARD ALL` on release | A missed reset leaks context to the next client. |
| Transaction pooling | Use `SET LOCAL` inside the request transaction | A session-level `SET` persists on the shared server connection. |
| Statement pooling | No transaction state; avoid GUC-based tenancy | No safe place for `SET LOCAL`; use a different mechanism or pool mode. |

PgBouncer's `server_reset_query` (commonly `DISCARD ALL`) is applied in session pooling; in transaction pooling the reset behavior depends on `server_reset_query_always` and the version. Verify the deployed configuration rather than assuming. The safe application pattern is: one transaction per request, `SET LOCAL` at the start, and no reliance on session state.

Test with two concurrent requests for different tenants through the actual pooler. Interleave them so a leaked backend would be visible; a single-tenant test proves nothing.

## Views and barriers

A view normally runs with the view owner's permissions. If the view owner is also the table owner and RLS is not forced, the view can expose every tenant's rows even when the base table has policies. `security_barrier` prevents unsafe predicate pushdown; it does not enable RLS.

```sql
-- PostgreSQL 15+: run the view as the caller, so the caller's RLS applies
CREATE VIEW app.invoice_v
WITH (security_invoker = true, security_barrier = true) AS
SELECT id, tenant_id, total FROM app.invoice;

GRANT SELECT ON app.invoice_v TO app_rw;
```

On older majors, make the view owner a non-owner role that is subject to RLS, or do not expose a definer view over tenant data. Test the view explicitly as the runtime role.

## Performance

- Index the tenant column, usually as the leading column of composite indexes: `CREATE INDEX ON app.invoice (tenant_id, created_at DESC);`.
- Keep policy expressions sargable; an `OR` across columns or a function on the column prevents index use.
- `current_setting()` is stable; if a policy calls a function, mark it `STABLE` and check the plan. A scalar subquery around a stable lookup can let the planner evaluate it once.
- Measure with `EXPLAIN (ANALYZE, BUFFERS)` as the runtime role, not as the owner. A policy can turn an index scan into a filtered scan.
- RLS applies to reads and writes; bulk loads and reports need the same predicates. Partition pruning and tenant-leading indexes reduce the cost.

## Negative tests

```sql
-- Run as app (not owner, not superuser), tenant A
BEGIN;
SET LOCAL app.tenant_id = '00000000-0000-0000-0000-000000000001';

SELECT count(*) FROM app.invoice WHERE tenant_id <> '00000000-0000-0000-0000-000000000001';
-- expected 0

UPDATE app.invoice SET total = total
WHERE tenant_id = '00000000-0000-0000-0000-000000000002';
-- expected UPDATE 0

DELETE FROM app.invoice
WHERE tenant_id = '00000000-0000-0000-0000-000000000002';
-- expected DELETE 0

INSERT INTO app.invoice (tenant_id, total)
VALUES ('00000000-0000-0000-0000-000000000002', 1);
-- expected ERROR: new row violates row-level security policy (SQLSTATE 42501)

ROLLBACK;
```

Also test with no context set (expect zero rows and failed inserts), as the owner with and without `FORCE`, through every view, and through the pooler. A denied read returns no rows, not an error; map that in the application to the same response as a missing object so counts and existence do not leak.

## Sources

- PostgreSQL 19, *Row Security Policies*: https://www.postgresql.org/docs/19/ddl-rowsecurity.html (referenced 2026-12-07).
- PostgreSQL 19, `CREATE POLICY`: https://www.postgresql.org/docs/19/sql-createpolicy.html (referenced 2026-12-07).
- PostgreSQL 19, `ALTER TABLE` and `FORCE ROW LEVEL SECURITY`: https://www.postgresql.org/docs/19/sql-altertable.html (referenced 2026-12-07).
- PostgreSQL 19, `CREATE VIEW` and `security_invoker`: https://www.postgresql.org/docs/19/sql-createview.html (referenced 2026-12-07).
- PgBouncer configuration, pooling modes and reset behavior: https://www.pgbouncer.org/config.html (referenced 2026-12-07; version-dependent).
- OWASP, *Authorization Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
