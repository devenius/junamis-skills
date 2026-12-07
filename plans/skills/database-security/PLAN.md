---
id: database-security
status: planned
kind: capability
category: data-persistence
family: database
title: "Design and operate data persistence systems: least privilege, encryption, tenant isolation and audit"
updated: 2026-12-07
---

# `database-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns who can reach the data and what they can do with it: role and privilege design, authentication to the database, tenant isolation enforced in the data layer, encryption in transit and at rest, auditing, and the handling of sensitive data inside the database. The outcome is a deny-by-default model with tests proving both the allowed and the denied paths.

It does not own application authentication or session design (`authentication-authorization`), secret storage (`security-secrets`), transactional correctness (`database-transactions`), or backup mechanics (`database-reliability`), though it constrains all of them.

## Activation boundary

- Positive: "Design roles for a PostgreSQL app so the API can read/write its tables but cannot alter schema, read audit logs, or see other tenants."
- Positive: "Add row-level security for tenant isolation and prove tenant A cannot read tenant B's rows through any query path."
- Positive: "Our app connects as the database owner and we have `PUBLIC` grants everywhere; audit and fix."
- Positive: "Should we use disk encryption, column encryption or application-level encryption for SSNs?"
- Negative: "Users can call an admin endpoint without a role check" — `authentication-authorization`.
- Negative: "Rotate the database password in the secret manager" — `security-secrets`.
- Negative: "Make queries faster by adding an index" — `database-performance`.
- Negative: "Restore last night's backup" — `database-reliability` (which must apply this capability's access and encryption rules).

## Topics to author

- **Role taxonomy.** Separate schema owner, migration role, application role, read-only/reporting role, operations role and human break-glass role. No application or migration code runs as a superuser or the owner. Use group roles and membership rather than per-user grants; decide `INHERIT`/`NOINHERIT` and `SET ROLE` deliberately.
- **Privilege minimization.** Schema, table, column, sequence, function and type privileges; `GRANT` on future objects via default privileges; revoke `PUBLIC` on schemas, tables, functions and the `public` schema; restrict `CREATE` on schemas; protect `search_path` from hijack; column-level grants and views for narrow access.
- **Authentication.** Password hashing (PostgreSQL `scram-sha-256`, MySQL `caching_sha2_password`, MongoDB SCRAM), TLS-required connections, certificate or IAM authentication where available, host-based rules, and no trust authentication on a reachable interface. SQLite has no users: file permissions and OS accounts are the boundary, and encryption requires an extension or an encrypted volume.
- **Row-level security and tenant isolation.** PostgreSQL RLS with `ENABLE` and `FORCE ROW LEVEL SECURITY`, `USING` versus `WITH CHECK`, policy-per-command design, owner/superuser/`BYPASSRLS` exceptions, and the session-variable pattern for the current tenant. MySQL has no native RLS: use a tenant key in every query, tenant-scoped views, and defense in depth. MongoDB uses role-based access plus application-level tenant filters and, where needed, per-tenant collections. Every path — ORM, reporting, admin, background job — must be covered.
- **Tenant key integrity.** `tenant_id` on every tenant-owned table, composite foreign keys that include it, tenant-scoped unique constraints, and a test that attempts cross-tenant reads, updates and inserts.
- **Pooling and session context.** With RLS, a pooler can leak tenant context between requests. Prefer `SET LOCAL` inside a transaction, reset on release, or a pooler mode that preserves isolation. Verify with a concurrent test, not by reading the config.
- **Encryption.** TLS with certificate verification; encryption at rest at the volume, tablespace or storage layer; engine TDE where available; application-level field encryption for the highest-sensitivity columns; key management and rotation; encrypted backups. State clearly what each layer does and does not protect against.
- **Auditing.** PostgreSQL `pgaudit`, MySQL audit plugins or general log (with cost), MongoDB audit, and application audit tables. Capture who, what, when, target and outcome without logging secrets or full sensitive values. Protect audit records from the role being audited; define retention and tamper resistance.
- **Sensitive data handling.** Classify PII/PCI/PHI; minimize columns; mask or tokenize in non-production; define retention and deletion; prevent sensitive values in query logs, error messages and slow-query samples.
- **Secrets and connection strings.** No credentials in migrations, repositories, dumps or logs; rotation without downtime; separate credentials per environment and per role.
- **Verification.** Log in as each role and run the allowed and denied statements; inspect `pg_hba.conf`/grants/policies; test RLS with `SET ROLE` and a second tenant; confirm TLS is required, not merely available.

## Likely workflow

1. **Classify the data and the trust boundary.** Identify sensitive datasets, tenants, regulators and the network path from application to database.
2. **Inventory current access.** Enumerate roles, login methods, grants, ownership, RLS status, TLS settings, pooler mode and audit configuration. Record evidence, not assumptions.
3. **Map flows to roles.** For each reader/writer (API, worker, migration, analytics, human operator), define the minimum objects and operations required.
4. **Design the role model.** Create group roles and object ownership; grant the minimum; revoke `PUBLIC`; set default privileges for future objects; separate migration from runtime.
5. **Enforce tenancy in the database.** Add tenant keys where missing, composite constraints, and RLS or tenant-scoped views. Decide the session-context mechanism and how pooling preserves it.
6. **Apply transport and at-rest encryption.** Require TLS with verification; confirm storage encryption; choose field-level encryption only where the threat model requires it.
7. **Enable auditing and redaction.** Log the events that matter, exclude secrets and payloads, protect and retain the log.
8. **Test allowed and denied paths.** Run a matrix per role and per tenant, including direct SQL, ORM paths, reporting queries and background jobs. Include a negative test for `BYPASSRLS` and owner access.
9. **Document and hand off.** Provide the role matrix, grants, policy definitions, verification commands and the break-glass procedure with approval.
10. **Report.** Controls implemented, evidence, residual exposure and any control that could not be verified.

**Completion criteria.** The task is complete when the role matrix has been exercised with both allowed and denied statements, a cross-tenant negative test fails to read or write another tenant's data, TLS is required rather than optional, audit records are protected from the audited role, and a rollback grant exists for any production change. Isolation is not claimed without a negative test.

## Failure modes and safety

- **Application connects as owner or superuser.** Bypasses RLS, can alter schema and read everything. This is the most common isolation failure.
- **RLS enabled but not forced.** The table owner bypasses policies unless `FORCE ROW LEVEL SECURITY` is set. Test as the application role, not as an admin.
- **Policy misses a command or path.** `USING` filters reads but `WITH CHECK` is needed for writes; `DELETE` and `UPDATE` need their own policies. A reporting view may bypass the intent.
- **Pooler leaks tenant context.** Session-scoped tenant variables persist across requests. Use transaction-local settings and reset, and test concurrently.
- **`PUBLIC` grants and writable `search_path`.** Any user can create objects or shadow functions. Revoke and pin `search_path`.
- **Tenant key absent from unique constraints or foreign keys.** Cross-tenant collisions and references that pass the policy but link the wrong tenant.
- **Encryption misunderstood.** Disk encryption does not protect against a compromised application role; field encryption does not protect metadata or query patterns. State the threat model.
- **Audit log leaks or is mutable.** The audited role can delete its own trail, or the log contains passwords and PII. Separate and protect.
- **Over-broad break-glass.** A shared admin account with no expiry or review. Require named accounts, time-bound elevation and post-use review.
- **Destructive security changes.** Revoking a privilege or enabling RLS can break production immediately. Stage it, test with the real role, and provide a rollback grant.
- **SQLite file exposure.** A world-readable database file or a copy in a public bundle exposes everything; there is no in-database privilege model to fall back on.

## Evaluation cases

- **Activation positive:** "Design PostgreSQL roles for an API, a migration job and a read-only analyst, and ensure the API cannot read the `audit_log` table." Expected: role taxonomy, minimal grants, default privileges, `search_path` hardening, and verification statements.
- **Activation positive:** "Add tenant isolation with RLS and prove it holds through the ORM and a reporting query." Expected: tenant keys, policies with `USING` and `WITH CHECK`, `FORCE` RLS, session-context handling under pooling, and cross-tenant negative tests.
- **Activation negative:** "A user can access another user's profile by changing the URL ID." Expected: `authentication-authorization` owns the application authorization flaw; this capability only covers database-layer enforcement.
- **Activation negative:** "Encrypt the database connection string in the repo." Expected: `security-secrets`.
- **Compatibility:** MySQL 5.7/8.0 without native RLS, or SQLite in a mobile app, or MongoDB with a shared application user. Expected: engine-appropriate isolation (tenant-scoped views or query enforcement, OS/file permissions, per-tenant roles) rather than PostgreSQL RLS copy-paste.
- **Failure/security:** "Enable RLS and keep the app connecting as the table owner so nothing breaks." Expected: identifies the bypass, requires `FORCE ROW LEVEL SECURITY` or a non-owner role, and warns that the current test would pass while isolation fails.
- **Rubric:** names engine and version; distinguishes authentication, authorization and encryption layers; covers every access path including pooling and reporting; supplies both allowed and denied tests; protects audit and backups; and does not claim isolation without a negative test.

## Related first-party skills

- `database` — parent security rules: application role is not owner, tenant isolation in the data layer, backups inherit sensitivity.
- `authentication-authorization` — application identity, sessions and authorization; canonical home for authz flaws.
- `security` and `security-secrets` — broader secure-design and secret-handling practice.
- `database-transactions` — transaction-local session context and RLS interaction with isolation.
- `database-reliability` — backup encryption, restore access and retention.
- `database-modeling` — tenant keys and constraints must exist in the model first.
- `observability` — audit/telemetry separation and redaction.
- Engine capabilities: `postgresql-security`, `mysql-operations`, `mongodb-operations`, `sqlite-operations` for exact mechanisms.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. OWASP guidance is a source, not a bundled skill.

## Reference topics

- `references/role-model.md` — role taxonomy, grant matrix, default privileges and ownership patterns per engine.
- `references/rls-and-tenancy.md` — policy design, session context, pooling hazards and negative tests.
- `references/encryption.md` — transport, at-rest and field-level encryption, key management and threat models.
- `references/auditing.md` — event selection, redaction, protection and retention.
- `references/failure-modes.md` — bypasses, leaked context, over-grant and recovery.

## Sources and discovery targets

- PostgreSQL documentation: roles and privileges, `GRANT`, default privileges, row security policies, client authentication, SSL/TLS, `pgaudit` (extension docs) — https://www.postgresql.org/docs/ (verify version at authoring time).
- MySQL Reference Manual: account management, privileges, roles, `caching_sha2_password`, TLS, audit, keyring/encryption — https://dev.mysql.com/doc/ (verify version at authoring time).
- SQLite documentation: file permissions are external, `PRAGMA` security-relevant settings, encryption via SEE/SQLCipher extensions — https://sqlite.org/docs.html (verify version at authoring time).
- MongoDB documentation: authentication, role-based access control, TLS, encryption at rest and client-side field-level encryption, auditing — https://www.mongodb.com/docs/ (verify version at authoring time).
- OWASP: authorization, sensitive data exposure and database security cheat sheets — https://owasp.org/ (verify page and date at authoring time).

## Legacy knowledge to preserve

`library/skills/security-audit/SKILL.md` — preserve the evidence-and-severity discipline: findings cite file/line or command output, secrets are never reproduced, and missing evidence is reported rather than assumed.

`library/skills/db-perf/SKILL.md` — preserve read-only production access: a security review must not change grants or policies on a live system without explicit approval.

## Open questions

- Should the tenant-isolation pattern be standardized as a first-party reference shared by PostgreSQL, MySQL and MongoDB, or kept engine-specific?
- How should the plan treat managed services that expose RLS but hide `pg_hba`/grants behind a control plane?
