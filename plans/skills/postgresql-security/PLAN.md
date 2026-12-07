---
id: postgresql-security
status: planned
kind: capability
category: data-persistence
family: postgresql
title: "Build and operate PostgreSQL databases: roles, RLS, TLS and connection limits"
updated: 2026-12-07
---

# `postgresql-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns PostgreSQL-native access control and data protection: role attributes and membership, privilege grants and default privileges, schema and `search_path` hardening, row-level security and tenant isolation, `SECURITY DEFINER` functions, client authentication (`pg_hba`), TLS, per-role connection limits, and auditing with `pgaudit`. The outcome is a deny-by-default role model whose restrictions are demonstrated, not asserted.

It does not own application authentication/authorization (`authentication-authorization`), secret storage (`security-secrets`), or generic encryption threat modeling (`database-security`), though it implements those decisions in PostgreSQL.

## Activation boundary

- Positive: "Design PostgreSQL roles for an API, a migration job and an analyst; the API must not read `audit_log` or change schema."
- Positive: "Enable RLS on tenant tables and prove that the application role cannot see another tenant's rows even through a view."
- Positive: "Our app uses the database owner and `PUBLIC` has `CREATE` on `public`; harden this."
- Positive: "Require TLS for all remote connections and certificate auth for replication."
- Positive: "A `SECURITY DEFINER` function is an escalation path; review it."
- Negative: "A user can access another user's profile by changing an ID in the URL." — application authorization.
- Negative: "Encrypt the connection string." — `security-secrets`.
- Negative: "Design tenant tables and keys." — `database-modeling` (this capability enforces once keys exist).
- Negative: "Restore a backup as a different role." — `postgresql-operations` with `database-security`.

## Topics to author

- **Role taxonomy and attributes.** `LOGIN`/`NOLOGIN`, `SUPERUSER`, `CREATEDB`, `CREATEROLE`, `REPLICATION`, `BYPASSRLS`, `INHERIT`/`NOINHERIT`, `CONNECTION LIMIT`, `VALID UNTIL`, password versus certificate versus peer/IAM auth. Group roles for privileges; no shared human superuser.
- **Ownership and separation of duties.** Schema owner, migration role, runtime role, read-only role, operations role. Runtime is never the owner and never superuser. `REASSIGN OWNED`/`DROP OWNED` implications.
- **Privileges.** `GRANT`/`REVOKE` on database, schema, table, column, sequence, function, procedure, type and foreign server; `USAGE` versus `SELECT`; sequence privileges for `serial`; function `EXECUTE` defaults to `PUBLIC`; `ALTER DEFAULT PRIVILEGES` for future objects; revoke `CREATE` on `public` (and the `public` schema itself where applicable).
- **`search_path` hardening.** Pin `search_path` per role/database, put `pg_catalog` implicitly first, avoid `public` for application objects, and prevent function/operator hijacking. Explain why a `SECURITY DEFINER` function must set `search_path`.
- **Row-level security.** `ENABLE` versus `FORCE ROW LEVEL SECURITY`; table owner, superuser and `BYPASSRLS` bypass; `USING` for visibility and `WITH CHECK` for writes; `PERMISSIVE` versus `RESTRICTIVE` policies; policies per command (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `ALL`); policy expressions and their index requirements; `current_setting()` tenant context; `SET LOCAL` inside a transaction; leakproof functions; views and `security_barrier`; error messages that leak existence.
- **Tenant isolation pattern.** Tenant key on every table, composite keys, RLS policy using a transaction-local GUC, a non-owner runtime role, and tests that attempt cross-tenant read, update, insert and delete. Address background jobs, reporting and admin paths.
- **Connection pooling and RLS.** Session-level `SET` leaks across requests in transaction pooling; prefer `SET LOCAL` and reset-on-release; verify with concurrent requests from different tenants. Pooler authentication (`auth_query`, `auth_file`) and TLS between pooler and server.
- **`SECURITY DEFINER` functions.** Ownership, `search_path`, argument validation, `EXECUTE` grants, and the risk of wrapping unsafe dynamic SQL. Prefer `SECURITY INVOKER` unless elevation is required.
- **Client authentication.** `pg_hba.conf` order and specificity, `hostssl` versus `host`, `scram-sha-256`, `cert`, `peer`, `reject`, `md5` deprecation, and managed platforms where `pg_hba` is not directly editable.
- **TLS.** `ssl`, certificate and key configuration, `ssl_min_protocol_version`, `sslmode=verify-full` on clients, CA trust, and the difference between encrypted transport and authenticated transport. Verify with `pg_stat_ssl`.
- **Connection limits.** Per-role and per-database `CONNECTION LIMIT`, `max_connections`, reserved superuser connections, pooler sizing, and the failure mode when the limit is reached.
- **Auditing.** `pgaudit` session/object logging, `log_statement`, `log_min_duration_statement`, log redaction, separation from the audited role, retention, and the cost of verbose logging.
- **Encryption at rest and column protection.** Storage/volume encryption versus `pgcrypto` or application-level field encryption; key management; what each protects against; not a substitute for access control.
- **Verification.** Connect as each role and run allowed and denied statements; inspect `pg_roles`, `pg_class.relacl`, `pg_default_acl`, `pg_policies`, `pg_stat_ssl`, `pg_hba_file_rules`; test RLS as owner and non-owner; test a second tenant through the ORM and through direct SQL.

## Likely workflow

1. **Classify data and map access paths.** Identify tenants, sensitive tables and every reader/writer, including reporting, admin and background jobs.
2. **Inventory the current model.** Roles, attributes, ownership, grants, default privileges, RLS status, `search_path`, `pg_hba`, TLS, pooler mode, audit settings. Record evidence.
3. **Define the role matrix.** For each actor, the minimum objects and operations. Create `NOLOGIN` group roles and grant membership.
4. **Separate ownership from runtime.** Move objects to a dedicated owner; give migrations a separate role; make the runtime role a member of its group only.
5. **Harden defaults.** Revoke `PUBLIC` on schemas, tables and functions; remove `CREATE` on `public`; set default privileges; pin `search_path`.
6. **Enforce tenancy.** Add missing tenant keys; enable and force RLS; define per-command policies; choose the session-context mechanism and make it pooler-safe.
7. **Require authenticated transport.** `hostssl` only, `scram-sha-256` or certificate auth, `verify-full` on clients, and a test connection that fails without TLS.
8. **Add auditing and limits.** Enable the minimum useful audit events with redaction; set per-role connection limits and timeouts.
9. **Test the matrix.** Allowed and denied statements per role; cross-tenant attempts; owner bypass check; pooler concurrency; TLS-required check. Capture exact output.
10. **Report and hand off.** Role matrix, grants, policies, verification evidence, break-glass procedure and residual exposure. Stage changes so a bad revoke can be rolled back.

**Completion criteria.** The task is complete when the version and platform are recorded, the role/grant/RLS matrix has been exercised with allowed and denied statements, the owner/superuser bypass has been checked, and tenant context has been tested through the pooler. TLS is required, audit and backup access are protected, and every production change has a staged rollback.

## Failure modes and safety

- **Runtime role is the owner or superuser.** Bypasses RLS and can alter or drop anything. The most common failure.
- **RLS enabled but not forced.** The owner bypasses policies; a test run as admin passes while production leaks.
- **Policy incomplete.** `USING` without `WITH CHECK` allows writing another tenant's rows; `UPDATE`/`DELETE` need explicit policies.
- **`PUBLIC` execute on `SECURITY DEFINER` functions.** Privilege escalation. Revoke and grant explicitly; pin `search_path`.
- **Writable `search_path`.** A user creates a function or operator that shadows a trusted object. Pin the path and revoke `CREATE`.
- **Pooler leaks tenant context.** A session GUC persists to the next request. Use `SET LOCAL` and test concurrently.
- **`pg_hba` ordering mistake.** A broad `host all all 0.0.0.0/0 md5` above a specific rule defeats the intent. Review order and method.
- **TLS available but not required.** Clients silently connect unencrypted. Use `hostssl` and verify with `pg_stat_ssl`.
- **Over-broad grants during an emergency.** `GRANT ALL` or a temporary superuser becomes permanent. Time-bound it and review.
- **Audit log leaks or is mutable.** Passwords and PII in `log_statement`, or the audited role can delete audit rows. Redact and separate.
- **Lockout during hardening.** Revoking a privilege breaks production immediately. Test with the real role, stage the change and keep a rollback grant.
- **Destructive role operations.** `DROP ROLE`, `REASSIGN OWNED`, `DROP OWNED` and `REVOKE` can break objects or access. Require approval, a backup and an explicit blast radius.

## Evaluation cases

- **Activation positive:** "Design roles for an API, migrations and an analyst; the API may read/write app tables but not `audit_log`, and may not change schema." Expected: group roles, ownership separation, minimal grants, default privileges, `search_path` hardening and verification statements.
- **Activation positive:** "Enable tenant RLS on 30 tables and prove isolation through the ORM with a transaction pooler." Expected: tenant keys, `FORCE` RLS, per-command policies, `SET LOCAL` context, non-owner runtime role and concurrent cross-tenant tests.
- **Activation negative:** "The API lets a user read another user's invoice by ID." Expected: `authentication-authorization` for the application flaw; this capability covers only database-layer defense.
- **Activation negative:** "Rotate the database password." Expected: `security-secrets` plus operations, not a role-model redesign.
- **Compatibility:** PostgreSQL 9.6 lacks `pg_hba_file_rules`, a managed provider may not expose `pg_hba`, and default `public` schema privileges differ by major version. Expected: version/provider discovery and a platform-appropriate control.
- **Failure/security:** "Enable RLS and keep the app as table owner so nothing breaks." Expected: identifies the bypass, requires `FORCE ROW LEVEL SECURITY` or a non-owner role, and warns the test would falsely pass.
- **Rubric:** names version and platform; separates authentication, authorization and encryption; covers ownership, `PUBLIC`, `search_path` and pooler behavior; provides allowed and denied tests; and protects audit and backups without claiming unverified isolation.

## Related first-party skills

- `postgresql` — family entry point and shared rules.
- `database-security` — cross-engine least privilege, encryption and audit method.
- `authentication-authorization` — application identity and authorization; canonical home for authz flaws.
- `security` / `security-secrets` — secure design and secret handling.
- `database-modeling` — tenant keys and constraints that RLS depends on.
- `database-transactions` — transaction-local tenant context and isolation interaction.
- `postgresql-operations` — role and backup operational procedures, auditing infrastructure.
- `observability` — audit/telemetry separation and redaction.

## External recommendations

None.

`supabase-postgres` targets performance and is not a security recommendation. Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/roles-and-grants.md` — role taxonomy, privilege matrix, default privileges and ownership migration.
- `references/rls.md` — policy patterns, session context, pooling, performance and negative tests.
- `references/auth-and-tls.md` — `pg_hba` ordering, auth methods, TLS verification and connection limits.
- `references/definer-functions.md` — hardening `SECURITY DEFINER`, `search_path` and grants.
- `references/auditing.md` — `pgaudit` configuration, redaction and retention.
- `references/failure-modes.md` — bypasses, lockouts, leaked context and recovery.

## Sources and discovery targets

- PostgreSQL documentation: roles and privileges, `GRANT`, `ALTER DEFAULT PRIVILEGES`, row security policies, `CREATE POLICY`, client authentication, `pg_hba.conf`, SSL/TLS, `pg_stat_ssl`, `pg_roles`, `pg_policies` — https://www.postgresql.org/docs/ (verify version at authoring time).
- PostgreSQL documentation: `CREATE FUNCTION` and `SECURITY DEFINER`, `search_path` guidance.
- `pgaudit` extension documentation — discover the canonical URL from the extension repository; verify compatibility with the target major version.
- OWASP database security and authorization cheat sheets — https://owasp.org/ (verify page and date at authoring time).

## Legacy knowledge to preserve

`library/skills/security-audit/SKILL.md` — preserve evidence-based findings with severity, no secret reproduction, and explicit "not verified" reporting.

`library/skills/db-perf/SKILL.md` — preserve read-only production access: do not change grants or policies on a live system without explicit approval.

## Open questions

- Should the plan mandate `FORCE ROW LEVEL SECURITY` for every tenant table, or allow owner-run setups with a documented exception?
- How should managed platforms that abstract `pg_hba` and role creation be verified without filesystem access?
