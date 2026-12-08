---
name: database-security
description: "Design and review database access control across engines: role and privilege models, authentication and transport, tenant isolation with row-level security or engine equivalents, encryption in transit and at rest, auditing, and sensitive-data handling. Use when the application connects as owner, PUBLIC grants exist, tenants need proven isolation, TLS or audit must be enforced, or sensitive columns need classification. Produces a deny-by-default model with allowed and denied tests."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: database
  category: data-persistence
  kind: capability
---

# Database security

## Purpose and activation

Outcome: a deny-by-default access model that is demonstrated rather than asserted. The deliverable names every actor, its minimum objects and operations, the authentication and transport rules, the tenant-isolation mechanism and its session context, the encryption layers with their threat models, and the audit events with their protection and retention. Every allowed path has a passing test and every denied path has a failing one.

Activate when:

- Roles must be designed for an API, worker, migration job, analyst and human operator, or the runtime role is currently the owner or a superuser.
- Tenant tables need isolation enforced in the data layer and proven through the ORM, reporting, admin and background-job paths.
- `PUBLIC` grants, a writable `search_path`, or broad default privileges must be found and removed.
- Database authentication, password hashing, host rules, TLS enforcement or certificate/IAM authentication is undecided.
- Encryption at rest, column or field-level encryption, or key custody for sensitive columns must be chosen or explained.
- Auditing, redaction, retention or audit-log access must be configured for regulated or high-risk data.
- Sensitive data (PII, PCI, PHI) needs classification, minimization, masking in non-production, or a deletion policy.

This skill owns who reaches the data and what they may do. It constrains application authorization, backup protection and secret handling without replacing them.

## When not to use

- **A logged-in user can read another user's record by changing an ID.** Use `authentication-authorization`; database isolation is defense in depth, not the primary fix.
- **Sign-in, MFA, sessions or token validation is the question.** Use `authentication`, `authentication-sessions` or `authentication-oauth-oidc`.
- **A credential must be stored, rotated or removed from logs.** Use `security-secrets`.
- **Transaction atomicity, isolation levels or deadlock retries are the subject.** Use `database-transactions`; this skill defines the transaction-local tenant context those transactions carry.
- **The task is backup, restore, replication or failover.** Use `database-reliability`; it consumes this skill's encryption and access rules for backup artifacts.
- **Slow queries, indexes or pool sizing dominate.** Use `database-performance`.
- **A schema, tenant key or constraint must be designed.** Use `database-modeling`; isolation enforces a key that must already exist.
- **Live penetration testing is requested.** Use `security-auditing` with written authorization and an isolated target.
- **The managed provider hides roles, host rules or audit.** Verify what the provider exposes, record the control gap, and do not invent a file edit.

## Project discovery

Record evidence, not assumptions. Never print passwords, connection strings, key material or row values during discovery.

| Area | Evidence to collect |
|---|---|
| Engine and platform | Engine, exact version, extensions, provider (self-hosted, RDS/Aurora, Cloud SQL, Azure, Supabase, Neon, Atlas) and which controls it exposes. |
| Actors and paths | Runtime API, workers, migrations, analysts, support/admin, exports, BI, replication, pooler. Include non-HTTP paths. |
| Roles and ownership | Role list with attributes, membership graph, object owners, default privileges, login capability and expiry. |
| Privileges | Schema, table, column, sequence, function and type grants; `PUBLIC` grants; who may create objects. |
| Isolation | Tenancy model, tenant keys, RLS or equivalent state, policies per command, session-context mechanism. |
| Authentication | Password hashing method, host rules, certificate/IAM/LDAP options, trust authentication, lockout policy. |
| Transport and keys | TLS settings, certificate verification, at-rest encryption, field-level encryption, KMS custody and rotation. |
| Pooling | Pooler product and mode, reset behavior, whether tenant context is transaction-local. |
| Auditing | What is logged, where it goes, who can read or delete it, retention, redaction and sampling cost. |
| Data and acceptance | Sensitive datasets, regulators, allowed/denied matrix, and who accepts residual risk. |

PostgreSQL examples below; substitute the detected engine's catalog and privilege model.

```sql
SELECT version();
SELECT rolname, rolsuper, rolbypassrls, rolcanlogin, rolconnlimit, rolvaliduntil
FROM pg_roles ORDER BY rolsuper DESC, rolname;
SELECT n.nspname, c.relname, c.relrowsecurity, c.relforcerowsecurity, pg_get_userbyid(c.relowner) AS owner
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind IN ('r','p') AND n.nspname NOT IN ('pg_catalog','information_schema');
```

## Workflow

1. **Classify data and trust boundaries.** Identify tenants, sensitive datasets, regulators and the network path from each client to the database. Rank what a compromise of each actor would expose.
2. **Inventory current access without changing it.** Capture roles, attributes, ownership, grants, default privileges, isolation state, authentication rules, TLS, pooler mode and audit settings. Save the output as the before-state.
3. **Map each flow to a role.** For every reader and writer, write the objects and operations it needs and the ones it must never have. Include reporting, exports, admin tools and jobs.
4. **Design the role taxonomy.** Separate a non-login object owner, a migration role, runtime read/write and read-only group roles, an operations role, a replication role and a time-bound break-glass identity.
5. **Minimize privileges.** Grant to group roles, not individuals. Revoke `PUBLIC`. Grant explicit DML instead of `ALL`. Remove `CREATE` from application schemas. Set default privileges for future objects and pin `search_path`.
6. **Enforce isolation in the data layer.** Require a tenant key on every tenant-owned table and inside unique and foreign keys. Add row policies with both `USING` and `WITH CHECK`, or the engine's equivalent (tenant-scoped views, mandatory filters, per-tenant roles or databases).
7. **Make the session context safe.** Pass the tenant identity transaction-locally, validate it against the authenticated principal, reset on release, and test concurrent tenants through the real pooler mode.
8. **Require authenticated transport.** Enforce TLS with certificate verification, choose the strongest supported password or certificate/IAM method, and prove that a non-TLS or weak-auth connection is rejected.
9. **Add encryption where the threat model needs it.** Volume or storage encryption for media loss, engine tablespace encryption where available, application-level field encryption for the highest-sensitivity columns, and documented key custody and rotation.
10. **Enable auditing and protect it.** Log authentication, privilege changes, sensitive reads and denied attempts. Exclude secrets and full sensitive values, restrict access to the audit destination, set retention and test tamper resistance.
11. **Test and hand off.** Run the allowed and denied matrix as the real roles, record the output, stage rollback grants, document break-glass, and report unverified controls.

### Role matrix defaults

| Actor | Attributes | Ownership | Must never |
|---|---|---|---|
| Object owner | `NOLOGIN`, no superuser | Owns schema and objects | Log in from the application |
| Migration role | Login, membership in owner, bounded connections | Alters objects under change control | Serve runtime traffic |
| Runtime role | Login, member of a read/write group, connection and statement limits | Owns nothing | Read audit data, change schema, bypass isolation |
| Read-only/analyst | Login, read group, statement timeout | Owns nothing | Write, export unrestricted sensitive data, cross tenants |
| Operations | Login, monitoring rights, explicit maintenance grants | Owns nothing | Read application rows or alter schema |
| Break-glass | Login, time-bound, alerted | Temporary elevation with approval | Stay enabled after use |

### Isolation mechanisms by engine

| Engine | Native mechanism | What to verify |
|---|---|---|
| PostgreSQL | RLS with `ENABLE` and `FORCE`, policies per command, `SET LOCAL` context | Owner and `BYPASSRLS` bypass; every command has a policy; pooler preserves context. |
| MySQL | No native RLS; tenant key in every query, tenant-scoped views, separate schemas or users | Every path uses the scoped view or predicate; no shared owner account. |
| SQLite | No in-database users; OS file permissions and process isolation | File and directory mode, no copies in bundles, encryption extension or encrypted volume. |
| MongoDB | Role-based access, per-tenant filters, per-tenant collections or databases | Every query and aggregation starts from the tenant filter; no shared privileged app user. |

## Correctness, security and operations

**Correctness.** A policy is only correct when it covers every command: `USING` filters visible rows for `SELECT`, `UPDATE` and `DELETE`; `WITH CHECK` constrains inserted and updated rows. An `UPDATE` policy without `WITH CHECK` can move a row to another tenant. Isolation is not proven by reading policy definitions; it is proven by a query that must return zero rows or fail. A session variable set with `SET` persists for the connection; transaction-local scope is required whenever a pooler can reuse the session.

**Security.** Deny by default. Revoke `PUBLIC` on schemas, tables, sequences and functions; function execution is commonly granted to `PUBLIC` and is a privilege-escalation path when the function runs as its owner. The runtime role must not own objects, be superuser, hold `BYPASSRLS`, or own the audit destination. TLS must be authenticated, not merely encrypted: verify the server certificate and the client identity. Encryption layers answer different threats: storage encryption protects stolen media, not a compromised application role; field encryption protects column values, not metadata, indexes or access patterns. State which threat each layer covers.

**Performance.** Isolation predicates add cost. Index the tenant key and the columns used by policy expressions, and keep policy bodies simple and stable. A policy that calls a volatile function per row can dominate a scan. Column encryption usually prevents range queries and index use on that column; plan lookups by a deterministic token or a separate blind index if needed, and accept the trade-off explicitly. Audit settings have real I/O and storage cost; sample or narrow events rather than logging everything.

**Operability.** Security changes are production changes. Stage grants and policies, keep a rollback grant, and verify with the application's real role before revoking the old path. Reload host-based rules rather than restarting when the engine supports it, and inspect the parsed rules for errors. Record the exact engine major: default `public` schema privileges, `security_invoker` views, predefined roles, password-hash defaults, audit-plugin availability and RLS behavior differ by version and by managed platform.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Runtime role is owner or superuser | Policies appear to work but every row is visible | Move ownership, add `FORCE` where applicable, or both; retest as the runtime login. |
| Missing `WITH CHECK` | Cross-tenant insert or update succeeds | Add the check, add per-command policies, test insert, update and delete. |
| Pooler leaks tenant context | A request sees the previous request's tenant | Use transaction-local settings, reset on release, test concurrent tenants. |
| `PUBLIC` grants or writable `search_path` | Any login can create or shadow objects | Revoke, remove `CREATE`, pin the path, schema-qualify, retest. |
| Tenant key absent from keys | Cross-tenant uniqueness collisions or wrong-tenant references | Fix the model and constraints before trusting any policy. |
| TLS optional | Clients connect unencrypted without error | Require TLS, reject plaintext, verify with the connection-statistics view. |
| Audit log leaks or is mutable | Secrets or PII in logs; audited role can delete its trail | Redact at the emitter, separate destinations and roles, restrict and retain. |
| Broad break-glass | Shared admin account with no expiry or review | Named accounts, time-bound elevation, alerting, post-use review. |
| Destructive revoke | Application or operators lose access immediately | Keep a tested break-glass path and a rollback grant; stage the change. |
| SQLite file exposure | Database copied into a bundle, backup or world-readable path | Fix file permissions, remove copies, encrypt the volume or file where supported. |

Recovery principle: restore the smallest working access path first, then re-apply the control with evidence. Report a partially verified control as `unverified`, never as enforced.

## Verification and completion criteria

Run as the real login role, in a separate connection, with and without tenant context. PostgreSQL example:

```sql
BEGIN;
SET LOCAL app.tenant_id = '<tenant-a>';
SELECT count(*) FROM app.invoice;                                   -- allowed rows only
SELECT count(*) FROM app.invoice WHERE tenant_id <> '<tenant-a>';    -- must be 0
UPDATE app.invoice SET total = total WHERE tenant_id = '<tenant-b>'; -- must affect 0
INSERT INTO app.invoice (tenant_id, total) VALUES ('<tenant-b>', 1); -- must fail
ROLLBACK;
```

Also attempt a statement the role must never run (schema change, audit read, other schema) and record the exact error. For MySQL, run the same matrix through the scoped views and confirm no owner-equivalent account exists. For SQLite, verify file mode and that a copied file is unreadable by another OS account. For MongoDB, run the cross-tenant find and aggregation and confirm the application user lacks cluster-wide roles.

Complete when:

1. Engine, version and platform are recorded, and every actor has a named role with minimum privileges.
2. The runtime role is not owner, superuser or isolation-bypassing; ownership and migrations are separate.
3. Isolation is enabled and forced where the engine requires it, policies cover every command, and cross-tenant select, insert, update and delete were denied.
4. Tenant context was exercised through the real pooler mode with concurrent tenants, and reset behavior is documented.
5. TLS is required and verified, and a plaintext or weak-auth connection is rejected.
6. Encryption layers and their key custody are documented with the threat each does and does not cover.
7. Audit events have redaction, protected storage, retention and restricted readers.
8. Every production change has a staged rollback and a break-glass path; unverified controls are listed with the check that would prove them.

## Related first-party skills

- `database` — parent rules: the application role is not the owner, isolation lives in the data layer, backups inherit sensitivity.
- `database-reliability` — backup encryption, restore access and retention; this skill supplies the access and crypto rules.
- `database-modeling` — tenant keys, composite constraints and column classification must exist in the model.
- `database-transactions` — transaction-local context and how isolation interacts with the transaction boundary.
- `database-performance` — index and pooling evidence for isolation predicates and encrypted columns.
- `postgresql-security` — exact PostgreSQL mechanisms: grants, RLS, `pg_hba`, TLS, definer functions, `pgaudit`.
- `postgresql-operations` — backup, replication and restore roles that must stay separate from runtime.
- `authentication-authorization` — application identity and authorization policy; the canonical home for broken access control.
- `security`, `security-secrets` — threat framing, secret storage and rotation; `security-auditing` for independent retest.
- `observability`, `security-privacy` — audit telemetry, redaction and retention.
- Engine skills for the detected engine: `postgresql-*` ready; `mysql`, `sqlite`, `mongodb` (planned) for syntax and platform limits.

## External recommendations

None. Database authorization depends on the deployed engine major, the provider's exposed controls and the application's data model, so no external skill is authoritative. Use the primary sources below and the detected provider's documentation. Any third-party audit or scanning tool is an unpinned dependency to review, not bundled guidance.

## Sources

- PostgreSQL 19, *Database Roles*, *Privileges*, `GRANT`, `ALTER DEFAULT PRIVILEGES` and *Predefined Roles*: https://www.postgresql.org/docs/19/user-manag.html (accessed 2026-12-08).
- PostgreSQL 19, *Row Security Policies* and `CREATE POLICY`: https://www.postgresql.org/docs/19/ddl-rowsecurity.html (accessed 2026-12-08).
- PostgreSQL 19, *Client Authentication*, `pg_hba.conf` and *Secure TCP/IP Connections with SSL*: https://www.postgresql.org/docs/19/auth-pg-hba-conf.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *Access Control and Account Management*, *Privileges*, roles and `caching_sha2_password`: https://dev.mysql.com/doc/refman/8.4/en/ (accessed 2026-12-08; verify the deployed series).
- SQLite documentation, *PRAGMA* security-relevant settings and the encryption-extension boundary: https://sqlite.org/pragma.html (accessed 2026-12-08).
- MongoDB documentation, *Authentication*, *Role-Based Access Control*, *Encryption at Rest* and *Client-Side Field Level Encryption*: https://www.mongodb.com/docs/manual/ (accessed 2026-12-08; verify server version).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (accessed 2026-12-08).
- OWASP, *Authorization Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (accessed 2026-12-08).
- NIST, *SP 800-53 Rev. 5* access-control and audit families: https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final (accessed 2026-12-08; control applicability is an owner decision).

Defaults for `public`, host rules, password hashing and audit availability vary by major, edition and provider. Confirm the installed version before quoting a control as present.

## Reference map

| File | Load when |
|---|---|
| [Role model](references/role-model.md) | Designing the role taxonomy, grant matrix, ownership, default privileges or a grant audit. |
| [RLS and tenancy](references/rls-and-tenancy.md) | Enforcing tenant isolation, writing policies, passing session context or testing cross-tenant denial. |
| [Encryption](references/encryption.md) | Choosing transport, at-rest or field-level encryption, or documenting key custody and threat coverage. |
| [Auditing](references/auditing.md) | Selecting audit events, redacting values, protecting the audit trail or setting retention. |
| [Failure modes](references/failure-modes.md) | Diagnosing a bypass, leaked tenant context, over-grant, lockout or destructive role change. |
