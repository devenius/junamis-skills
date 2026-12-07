# Tenant isolation and data scoping

## When to load this reference

Load when tenant identity must be derived safely, when a query can cross tenants, when row-level security is being considered, or when a support, export, cache or background path might bypass the normal tenant filter. It covers the data boundary; the policy model itself is in `models.md`.

## Trusted versus untrusted tenant sources

| Source | Trust level | Rule |
|---|---|---|
| Authenticated session or token claim | Trusted after signature, expiry and membership validation. | Use as the primary tenant context; still verify the subject belongs to the tenant. |
| Membership lookup for the subject | Trusted if read from the authoritative store at request time or within a stated cache bound. | Preferred when a user can belong to several tenants. |
| Host or subdomain mapping | Conditional. | Map host → tenant in server configuration; never accept an arbitrary host header without an allowlist and proxy discipline. |
| Request body, query string, path segment or custom header | Untrusted. | May select a tenant only after the server verifies the subject's membership; never use it as the authorization fact. |
| Job payload, webhook body or import file | Untrusted until validated. | Carry the tenant as data, then verify it against the owning record and the actor that enqueued the work. |

The safe default: **tenant comes from the authenticated context; the resource must prove it belongs to that tenant.** A client-supplied `tenantId` is an input to be checked, not a fact to be trusted.

## Query-scoping rules

- Add the tenant predicate to every read, write, update, delete, count, aggregate and join that touches tenant data.
- Scope unique constraints to the tenant: `(tenant_id, slug)` rather than a global `slug`, unless global uniqueness is an explicit product rule.
- Scope foreign keys and cascade deletes; a parent delete must not remove another tenant's children through a shared identifier.
- Check joins and subqueries, not only the outer `WHERE`. A tenant filter on the driving table does not protect a join to an unscoped table.
- Treat `OR` and dynamic filter builders as high-risk: a missing tenant clause inside an `OR` branch can widen the result set.
- Do not trust an ORM "global scope" alone if raw SQL, reporting replicas or admin tools bypass it. Verify the generated SQL.
- For counts and facets, apply the same predicate as the rows; otherwise totals leak the existence or volume of hidden data.

### Failure test

In a test copy, remove the tenant predicate and assert the query returns zero rows, or that the database policy rejects it for the application role. A query that returns global data without the filter is one refactor away from a breach.

## Row-level security

Row-level security (RLS) is defence in depth, not a replacement for an explicit policy call. It is useful when many queries touch a table and a missed filter would be catastrophic.

```sql
-- PostgreSQL example: confirm syntax and behaviour on the deployed major version.
ALTER TABLE invoice ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice FORCE ROW LEVEL SECURITY;

CREATE POLICY invoice_tenant_isolation ON invoice
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);
```

Operational caveats:

| Caveat | Consequence | Check |
|---|---|---|
| The table owner bypasses policies unless `FORCE ROW LEVEL SECURITY` is used; superusers and `BYPASSRLS` roles bypass regardless. | The application may connect as an owner and see everything. | Inspect the runtime role and `pg_class.relforcerowsecurity`. |
| Roles with `BYPASSRLS` ignore policies. | A migration or admin role silently crosses tenants. | Audit role attributes; keep the application role separate. |
| Session variables persist on pooled connections. | The next request can inherit the previous tenant. | Set the value per transaction with `SET LOCAL`, or reset it on checkout. |
| `current_setting(..., true)` returns null when unset. | A null comparison yields no rows (fail closed) in this example, but a different policy may not. | Test with no tenant context. |
| Policies do not cover every operation or relationship. | Inserts, updates, deletes and related tables need their own `WITH CHECK` or policy. | Test each verb, not only `SELECT`. |
| Read replicas and reporting jobs may use a different role. | RLS may be absent on the replica. | Verify every connection path, not only the primary. |

RLS is version- and vendor-specific. Confirm the deployed database, the application role, the pooling mode and the migration path before claiming it is enabled.

## Cross-tenant admin and support paths

Admin access is still access. Model it explicitly:

- A platform-admin role may cross tenants only through a dedicated service path with a documented purpose.
- Require just-in-time elevation with an expiry, an approver where the risk warrants it, and a reason.
- Impersonation needs user consent where feasible, a visible banner, a session marker and an audit record naming the actor and the subject.
- Break-glass access must be time-boxed, alerted on use and reviewed afterwards; it must not become the normal support workflow.
- Support staff should see the minimum tenant data needed for the task; do not grant global read because the tool is internal.
- Every cross-tenant action writes an audit event with actor, tenant, resource, action, reason and outcome.

## Cache keys and background work

| Path | Requirement |
|---|---|
| Response or fragment cache | Key includes tenant and subject (or is private/no-store); never share an authenticated response across tenants. |
| Decision cache | Key includes tenant, subject, action, resource and policy version; invalidate on membership or ownership change. |
| Search index or materialized view | Store `tenant_id`, filter on it at query time, and rebuild on membership changes where visibility depends on it. |
| Queue message | Carry tenant and actor IDs; the consumer re-verifies the resource and the actor's current membership before acting. |
| Export or report | Runs with the requesting subject's policy, not a service superuser; the output is scoped and audited. |
| Webhook handler | Resolves the tenant from the verified event, not from an unauthenticated payload field. |

## Verification checklist

- Two tenants contain resources with the same public identifier; each caller sees only its own.
- A changed `tenantId` in body, query, path and header is ignored or denied unless membership is proven.
- Removing the tenant predicate returns zero rows, or the database policy rejects the query.
- RLS is enabled and forced for the runtime role; `BYPASSRLS` and owner bypass are understood.
- A pooled connection cannot leak the previous request's tenant setting.
- Counts, facets, exports, jobs and GraphQL fields match the row-level policy.
- A support or admin path is time-boxed, audited and cannot be reached by an ordinary user.
- Cache entries for two tenants with the same path and resource ID do not collide.

## Sources

- PostgreSQL, *Row Security Policies*, https://www.postgresql.org/docs/current/ddl-rowsecurity.html — confirm the deployed major version; accessed 2026-12-07.
- PostgreSQL, *CREATE POLICY*, https://www.postgresql.org/docs/current/sql-createpolicy.html — syntax and `USING` / `WITH CHECK`; accessed 2026-12-07.
- OWASP, *Authorization Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — access control and least privilege; accessed 2026-12-07.
- OWASP, *Top 10:2021 — A01 Broken Access Control*, https://owasp.org/Top10/A01_2021-Broken_Access_Control/ — accessed 2026-12-07.
- MITRE, *CWE-639: Authorization Bypass Through User-Controlled Key*, https://cwe.mitre.org/data/definitions/639.html — accessed 2026-12-07.
- NIST, *SP 800-207, Zero Trust Architecture*, August 2020 — policy enforcement points and least privilege; accessed 2026-12-07.
