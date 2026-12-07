---
name: postgresql-security
description: "Harden PostgreSQL-native access control and data protection: role taxonomy and ownership, privileges and default privileges, row-level security with pooler-safe tenant context, pg_hba authentication, TLS verification, connection limits, SECURITY DEFINER functions, and pgaudit-based auditing. Use when designing database roles, proving tenant isolation, removing PUBLIC grants, requiring TLS, reviewing definer functions, or adding audit logging. Version- and provider-specific; discover both first."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: postgresql
  category: data-persistence
  kind: capability
---

# PostgreSQL security

## Purpose and activation

Outcome: a deny-by-default role model whose restrictions are demonstrated, not asserted. The deliverable names each actor, its minimum privileges and ownership, proves allowed and denied statements, exercises tenant isolation through the real pooling path, requires authenticated transport, and protects audit records from the roles they describe.

Activate when:

- Roles must be designed for an API, a migration job, an analyst, reporting and background workers.
- The runtime role is the table owner, is a superuser, or `PUBLIC` can create or read objects it should not.
- Tenant tables need row-level security and a proven cross-tenant denial through the ORM and pooler.
- `pg_hba.conf`, SCRAM, certificate authentication or TLS-only access must be designed or reviewed.
- A `SECURITY DEFINER` function may be a privilege-escalation path.
- `pgaudit`, statement logging, redaction, retention or audit-log access must be configured.
- Per-role or per-database connection limits and lockout recovery need a design.

## When not to use

- **A user can read another user's record by changing an ID.** Use `authentication-authorization`; this skill covers database-layer defense, not application policy.
- **Sign-in, MFA, sessions, tokens or identity-provider configuration is the question.** Use `authentication`, `authentication-sessions` or `authentication-oauth-oidc`.
- **A secret must be stored, rotated or removed from logs.** Use `security-secrets` (planned); this skill covers database privileges over secrets, not secret storage.
- **Encryption threat modeling, key management or at-rest encryption selection is undecided.** Use `security`; `database-security` (planned) covers cross-engine controls. This skill implements PostgreSQL controls.
- **Tenant keys, constraints or schema shape must be designed.** Use `database-modeling` (planned); RLS enforces a key that must already exist.
- **The task is backup, restore or replication operations.** Use `postgresql-operations`; this skill defines the roles and transport those operations use.
- **The audit pipeline, SIEM routing or retention schedule is the subject.** Use `observability` (planned) and `security-privacy` (planned); this skill emits and protects PostgreSQL audit events.
- **Live penetration testing or attack traffic is requested.** Use `security-auditing` with written authorization and an isolated environment.
- **The provider abstracts `pg_hba` or role creation.** Use the provider's documentation and record the control gap; do not invent a file edit.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version and platform | `SHOW server_version;`, provider (self-hosted, RDS/Aurora, Cloud SQL, Azure, Supabase, Neon), and which of roles, `pg_hba`, TLS and audit the provider exposes. |
| Actors and paths | Runtime app, migrations, analysts, reporting, background jobs, admin/support, replication, pooler and BI tools. Include non-HTTP paths. |
| Roles and ownership | `pg_roles`, `pg_auth_members`, object owners (`pg_class.relowner`, `pg_namespace.nspowner`, `pg_database.datdba`), role attributes and `VALID UNTIL`. |
| Privileges | `relacl`, `proacl`, `nspacl`, `pg_default_acl`, `information_schema.role_table_grants`, sequence and function grants. |
| RLS | `pg_class.relrowsecurity`, `relforcerowsecurity`, `pg_policies`, policy roles and expressions. |
| Session context | `SHOW search_path`, `pg_db_role_setting`, how tenant identity reaches the database, and whether it is transaction-local. |
| Authentication and TLS | `pg_hba_file_rules`, `SHOW ssl`, `ssl_min_protocol_version`, `pg_stat_ssl`, certificate and CA custody. |
| Pooling | Pooler product and mode (session, transaction, statement), reset query, `auth_query`, TLS between pooler and server. |
| Auditing | `pgaudit` version and preload, `log_statement`, `log_min_duration_statement`, destinations, retention and who can read or delete logs. |
| Data and acceptance | Sensitive tables, tenant keys, regulated data, allowed/denied test matrix and who accepts residual risk. |

```sql
SELECT rolname, rolsuper, rolbypassrls, rolcanlogin, rolconnlimit
FROM pg_roles ORDER BY rolsuper DESC, rolname;

SELECT n.nspname, c.relname, c.relrowsecurity, c.relforcerowsecurity
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind = 'r' AND n.nspname NOT IN ('pg_catalog', 'information_schema');
```

## Workflow

1. **Classify data and map access paths.** Identify tenants, sensitive tables and every reader and writer, including reporting, exports, jobs and admin tools. Record the data-flow evidence.
2. **Inventory the current model.** Roles, attributes, ownership, grants, default privileges, RLS state, `search_path`, `pg_hba`, TLS, pooler mode and audit settings. Save the output before changing anything.
3. **Write the role matrix.** For each actor, list the objects and operations it needs and the ones it must never have. Use `NOLOGIN` group roles for privileges and `LOGIN` roles for identities.
4. **Separate ownership from runtime.** Move objects to a dedicated owner; give migrations a separate role; make the runtime role a member of its group only and never the owner or superuser.
5. **Harden defaults.** Revoke `PUBLIC` privileges on schemas, tables and functions; remove `CREATE` on `public`; set default privileges for future objects; pin `search_path`; revoke `EXECUTE` on definer functions.
6. **Enforce tenancy.** Add missing tenant keys, enable and force RLS, define per-command policies with both `USING` and `WITH CHECK`, and choose a transaction-local context mechanism that is safe under the pooler.
7. **Require authenticated transport.** Use `hostssl`, `scram-sha-256` or certificate authentication, `sslmode=verify-full` on clients, and a test that fails without TLS.
8. **Add auditing and limits.** Enable the minimum useful audit events with redaction, protect the log destination, set per-role connection limits and timeouts, and document break-glass access.
9. **Test the matrix.** Connect as each real role and run allowed and denied statements; attempt cross-tenant select, insert, update and delete; check the owner bypass; test concurrent tenants through the pooler; verify TLS rejection.
10. **Report and hand off.** Deliver the role matrix, grants, policies, verification output, rollback grants, break-glass procedure and residual exposure. Stage changes so a bad revoke can be reversed.

### Role design defaults

| Actor | Typical attributes | Ownership | Never |
|---|---|---|---|
| Object owner | `NOLOGIN`, no superuser | Owns schema and objects | Log in from the application. |
| Migration role | `LOGIN`, membership in owner, `CREATEROLE` only if required | May own or alter objects under change control | Serve application traffic. |
| Runtime role | `LOGIN`, member of `app_rw`, `CONNECTION LIMIT` | Owns nothing | Read `audit_log`, change schema, bypass RLS. |
| Read-only/analyst | `LOGIN`, member of `app_ro`, statement timeout and `CONNECTION LIMIT` | Owns nothing | Write, export unrestricted PII, see other tenants. |
| Operations role | `LOGIN`, `pg_monitor` and narrowly granted maintenance rights | Owns nothing | Read application data or alter schemas. |
| Replication role | `LOGIN REPLICATION`, certificate or SCRAM | Owns nothing | General SQL access. |
| Break-glass | `LOGIN`, time-bound, audited | Temporary elevation with approval | Remain enabled after use. |

## Correctness, security, performance and operability

**Correctness.** A policy is correct only when it covers every command: `USING` hides rows for `SELECT`, `UPDATE` and `DELETE`; `WITH CHECK` constrains `INSERT` and the new row of `UPDATE`. An `INSERT` policy without `WITH CHECK` can accept another tenant's row; an `UPDATE`/`ALL` policy reuses `USING` as the check when `WITH CHECK` is omitted, so define both and verify the write. `FORCE ROW LEVEL SECURITY` is required when the runtime role owns the table; otherwise the owner bypasses every policy. Test as the real login role, not only via `SET ROLE` from a superuser.

**Security.** Deny by default: revoke `PUBLIC` on schemas, tables, sequences and functions; grant explicitly to group roles. Function `EXECUTE` is granted to `PUBLIC` by default, so every `SECURITY DEFINER` function needs a deliberate revoke and a pinned `search_path`. A definer function runs as its owner; that owner must not be a superuser and must hold only the privileges the function needs. Backup and replication roles are separate and highly privileged; never reuse the runtime role, and protect backup artifacts as data. TLS must be authenticated, not merely encrypted: `sslmode=verify-full` and a trusted CA, with certificate authentication for replication where possible. Keep audit records outside the reach of the audited role and redact parameters and personal data.

**Performance.** RLS adds predicates to every query; index the tenant key and the columns used by policies, and keep policy expressions simple and stable. A policy that calls a volatile function per row can dominate a scan. Connection limits and poolers are capacity controls: size pools against `max_connections` minus reserved and admin connections, and test the failure message when a limit is reached. Per-role statement, lock and idle-in-transaction timeouts are part of the security boundary against resource exhaustion.

**Operability.** Security changes are production changes. Stage grants and policies, keep a rollback grant, and verify with the application's real role before revoking the old path. `pg_hba.conf` is reloaded, not restarted; inspect `pg_hba_file_rules` for parse errors before relying on a rule. Record the version: `pg_hba_file_rules` is PostgreSQL 10+, `security_invoker` views are 15+, the default `public` schema privileges changed in 15, and predefined-role sets differ by major.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Runtime role owns the table | RLS policies appear to work but the app sees all rows | Move ownership, use `FORCE ROW LEVEL SECURITY`, or both; re-test as the runtime login. |
| Incomplete policy | Cross-tenant `INSERT` or `UPDATE` succeeds | Add `WITH CHECK`, add `UPDATE`/`DELETE` policies, test every command. |
| `PUBLIC` execute on a definer function | Any login can invoke an escalation path | `REVOKE ALL ... FROM PUBLIC`, grant one role, pin `search_path`, review the body. |
| Writable `search_path` | A user shadows a function, operator or table | Remove `CREATE` from the schema, pin the path, schema-qualify objects, re-test. |
| Pooler leaks tenant context | A request sees the previous request's tenant | Use `SET LOCAL` inside the request transaction, reset on release, test concurrent tenants. |
| `pg_hba` too broad or misordered | A `0.0.0.0/0` rule above the specific rule defeats it | Put specific rules first, use `hostssl`, reload, inspect `pg_hba_file_rules`. |
| TLS optional | Clients connect unencrypted without error | Use `hostssl` and `hostnossl ... reject`, set `sslmode=verify-full`, verify with `pg_stat_ssl`. |
| Audit log leaks or is mutable | Passwords or PII in logs; audited role can delete rows | Disable parameter logging, redact, move logs off-host, separate roles and retention. |
| Hardening lockout | The application or operators lose access immediately | Keep a break-glass path, test with the real role, stage and keep a rollback grant. |
| Destructive role change | `DROP ROLE`, `REASSIGN OWNED` or `DROP OWNED` breaks objects | Require approval and a backup; run per database; state the blast radius. |

## Verification and completion criteria

```sql
SELECT * FROM pg_policies WHERE schemaname = 'app';
SHOW ssl;
SELECT s.pid, a.usename, s.ssl, s.version, s.cipher, s.client_dn
FROM pg_stat_ssl s JOIN pg_stat_activity a USING (pid);
SELECT line_number, type, database, user_name, address, auth_method, error
FROM pg_hba_file_rules ORDER BY line_number;
```

Allowed and denied tests must run as the real role, preferably in a separate connection:

```sql
-- as app (member of app_rw), tenant A context
BEGIN;
SET LOCAL app.tenant_id = '<tenant-a-uuid>';
SELECT count(*) FROM app.invoice;                       -- only tenant A
SELECT count(*) FROM app.invoice WHERE tenant_id <> '<tenant-a-uuid>'; -- must be 0
UPDATE app.invoice SET total = total WHERE tenant_id = '<tenant-b-uuid>'; -- must affect 0
INSERT INTO app.invoice (tenant_id, total) VALUES ('<tenant-b-uuid>', 1); -- must fail
ROLLBACK;
```

Complete when:

1. Version and platform are recorded, and the role matrix covers every actor and forbidden operation.
2. Ownership is separate from runtime; the runtime role is not owner, superuser or `BYPASSRLS`.
3. RLS is enabled and forced where required, policies cover each command, and cross-tenant select, insert, update and delete were denied.
4. Tenant context was tested through the pooler with concurrent tenants, and the reset behavior is documented.
5. TLS is required, certificate verification is configured, and a non-TLS connection is rejected.
6. Definer functions have a reviewed owner, pinned `search_path`, minimal `EXECUTE` grants and tested denial.
7. Audit logging is enabled with redaction and retention; the audited role cannot read or delete its records.
8. Every production change has a staged rollback and a break-glass procedure; unverified items are listed as such.

## Related first-party skills

- `postgresql` — family entry point and shared role, `search_path` and connection rules.
- `postgresql-operations` — backup, replication and restore roles; protected audit infrastructure.
- `postgresql-concurrency` — transaction-local context, locks and timeouts that bound abusive sessions.
- `postgresql-schema` — schema ownership, object placement and grants that follow schema changes.
- `database` — cross-cutting persistence rules; `database-security` (planned) for engine-neutral method.
- `authentication-authorization` — application identity and authorization policy; the canonical home for IDOR and broken access control.
- `authentication`, `authentication-sessions` — sign-in, MFA and session mechanics.
- `security` — threat framing, proportionate controls and evidence standard; `security-secrets` (planned) for secret storage and rotation.
- `security-auditing` — independent review and retest of findings.
- `observability` (planned) and `security-privacy` (planned) — audit telemetry, redaction and retention.

## External recommendations

None. PostgreSQL authorization depends on the deployed major, the provider's exposed controls and the application's data model, so no external skill is authoritative. The catalog's optional `supabase-postgres` entry belongs to the family, targets performance and is not a security recommendation; it is optional and never bundled.

## Sources

- PostgreSQL 19, *Roles and Privileges*, `GRANT` and `ALTER DEFAULT PRIVILEGES`: https://www.postgresql.org/docs/19/user-manag.html (referenced 2026-12-07).
- PostgreSQL 19, *Row Security Policies* and `CREATE POLICY`: https://www.postgresql.org/docs/19/ddl-rowsecurity.html (referenced 2026-12-07).
- PostgreSQL 19, *Client Authentication* and `pg_hba.conf`: https://www.postgresql.org/docs/19/auth-pg-hba-conf.html (referenced 2026-12-07).
- PostgreSQL 19, *Secure TCP/IP Connections with SSL*: https://www.postgresql.org/docs/19/ssl-tcp.html (referenced 2026-12-07).
- PostgreSQL 19, `CREATE FUNCTION` and `SECURITY DEFINER`: https://www.postgresql.org/docs/19/sql-createfunction.html (referenced 2026-12-07).
- pgaudit documentation: https://www.pgaudit.org/ (referenced 2026-12-07; verify the extension version for the server major).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP, *Authorization Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP ASVS 5.0: https://owasp.org/www-project-application-security-verification-standard/ (referenced 2026-12-07; confirm the current version).

Defaults for `public`, `pg_hba` fields, TLS parameters and predefined roles vary by major. Confirm the installed version's documentation before quoting a control as present.

## Reference map

| File | Load when |
|---|---|
| [Roles and grants](references/roles-and-grants.md) | Designing the role matrix, ownership, default privileges or a grant audit. |
| [Row-level security](references/rls.md) | Enabling RLS, writing policies, passing tenant context through a pooler or testing isolation. |
| [Authentication and TLS](references/auth-and-tls.md) | Editing `pg_hba.conf`, choosing SCRAM/certificate auth, enforcing TLS or setting connection limits. |
| [Definer functions](references/definer-functions.md) | Reviewing or writing a `SECURITY DEFINER` function, or investigating an escalation path. |
| [Auditing](references/auditing.md) | Configuring `pgaudit`, statement logging, redaction, retention or audit-log access. |
| [Failure modes](references/failure-modes.md) | Recovering from a bypass, lockout, leaked tenant context, bad `pg_hba` rule or destructive role change. |
| [Sources and version notes](references/sources.md) | Confirming which PostgreSQL, OWASP or provider source supports a claim, or checking version-specific behavior. |
