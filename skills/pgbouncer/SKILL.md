---
name: pgbouncer
description: "Deploy and operate PgBouncer between applications and PostgreSQL: choose session, transaction or statement pooling, make prepared statements and SCRAM authentication work, terminate TLS, secure the admin console, and size pools from real connection math. Use when adding a pooler, chasing connection exhaustion or 'prepared statement already exists' errors, hardening authentication, or planning a PgBouncer upgrade."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: postgresql
  category: data-persistence
  kind: capability
---

# PgBouncer

## Purpose and activation

Own the pooler layer between applications and PostgreSQL: which pooling mode each workload uses, how clients authenticate, how TLS is terminated, how pools are sized, and what happens when the pool is exhausted or a session feature breaks. The deliverable is a reviewed `pgbouncer.ini` design, a connection budget tied to PostgreSQL's own limits, and an evidence-backed cutover.

Activate when the task is to:

- add PgBouncer in front of PostgreSQL, or split traffic across pools;
- diagnose connection exhaustion, queueing, `query_wait_timeout` disconnects or "too many connections";
- choose between session, transaction and statement pooling for an application;
- fix prepared-statement errors, `SET`/`LISTEN`/advisory-lock breakage or session-state leaks;
- configure SCRAM, `auth_query`, TLS, or the admin console;
- upgrade PgBouncer and assess security fixes.

## When not to use

- **PostgreSQL server tuning, vacuum, backup, replication or PITR.** Use `postgresql-operations`.
- **Application repository boundaries, transaction placement or client lifecycle.** Use `backend-data-access`.
- **ORM pooling configuration and deployment.** Use `prisma-operations` or `sqlalchemy-queries`; this skill owns the pooler they connect through.
- **General transaction isolation and correctness.** Use `database-transactions`.
- **Storing or rotating pooler credentials.** Use `security-secrets`.
- **The application's authentication and authorization model.** Use `authentication-authorization`.
- **A non-PostgreSQL pooler or proxy.** Use the relevant database family skill.

## Project discovery

Establish before changing configuration:

| Area | What to find |
|---|---|
| Version | `pgbouncer -V`, or `SHOW VERSION` on the admin console. Security fixes are version-specific. |
| Config | `pgbouncer.ini` path, `[databases]`, `[users]`, `[pgbouncer]`, and whether `auth_file` or `auth_hba_file` is used. |
| Pool mode | Global `pool_mode` and any per-database or per-user override. |
| Auth | `auth_type`, SCRAM versus MD5 secrets in `auth_file`, `auth_user`/`auth_query`, TLS client certificate use. |
| TLS | `client_tls_sslmode`, `server_tls_sslmode`, certificate paths and protocols. |
| Topology | One pooler or many; `so_reuseport`; peering; where clients and PostgreSQL sit. |
| PostgreSQL limits | `max_connections`, `superuser_reserved_connections`, per-role limits, memory per backend. |
| Clients | Driver and version, prepared-statement behaviour, session features used, connect storms, timeouts. |
| Load | Current and peak client connections, server connections per pool, wait queue, p99 query time. |
| Objectives | Availability target, acceptable queueing, maintenance windows, rollback plan. |

```text
pgbouncer -V
# on the admin console:
SHOW VERSION;
SHOW CONFIG;
SHOW DATABASES;
SHOW POOLS;
SHOW CLIENTS;
SHOW SERVERS;
SHOW STATS;
```

## Workflow

1. **Locate the pooler and confirm the version.** Read the config and the live `SHOW CONFIG`; a file value and a running value can differ.
2. **Classify each application workload.** Long-lived sessions with session state, short transactions, or autocommit statements. This drives the pool mode.
3. **Choose the pooling mode per pool.** Default to `transaction` for stateless OLTP and `session` only for applications that need session features. See [pool modes](references/pool-modes.md).
4. **Make prepared statements explicit.** Decide protocol-level tracking (`max_prepared_statements`) or driver-side disabling, and configure each driver accordingly.
5. **Configure authentication.** Prefer `scram-sha-256` end to end; use `auth_query` if you cannot maintain `auth_file`; restrict admin access. See [authentication and TLS](references/auth-and-tls.md).
6. **Terminate TLS deliberately.** Client side `require` or better where traffic crosses a network; server side `verify-full` where the backend is remote.
7. **Size the pools.** Compute the PostgreSQL connection budget and divide it across databases, users and reserve. See [sizing and failure modes](references/sizing-and-failure-modes.md).
8. **Deploy and reload.** Validate the config, reload (`RELOAD` or `SIGHUP`), and check `SHOW CONFIG` and logs. Changing TLS settings triggers reconnects.
9. **Observe before and after.** Watch `cl_waiting`, pool saturation, server connections and PostgreSQL backend count.

## Pool modes and what they break

`pool_mode` controls when a server connection returns to the pool:

- **`session`** (default) - held for the whole client connection; supports all PostgreSQL features but gives the least multiplexing.
- **`transaction`** - released when the transaction ends; the standard choice for stateless applications, but it breaks session-scoped features.
- **`statement`** - released after each statement; multi-statement transactions are disallowed.

Transaction pooling breaks, unless the application cooperates: `SET`/`RESET`, `LISTEN`, `WITH HOLD` cursors, SQL-level `PREPARE`/`DEALLOCATE`, `PRESERVE`/`DELETE ROWS` temp tables, `LOAD`, and session-level advisory locks. `NOTIFY`, `WITHOUT HOLD` cursors and protocol-level prepared plans still work. Do not promise "fully transparent" pooling in transaction mode.

## Prepared statements

Drivers differ: some use protocol-level unnamed or named statements, some issue SQL `PREPARE`. PgBouncer tracks protocol-level named prepared statements in transaction and statement mode only when `max_prepared_statements` is non-zero (default 200; 0 disables). SQL-level `PREPARE`/`EXECUTE`/`DEALLOCATE` are forwarded and are not tracked.

- Confirm what the installed driver does before changing either side.
- If the driver can disable server-side preparation, that is often simpler than pooler rewriting.
- After DDL changes types, a reused prepared plan can fail with `cached plan must not change result type`; run `RECONNECT` on the admin console to force re-prepare.
- Do not copy an old `?pgbouncer=true` URL recipe across ORM versions without checking the installed major.

## Authentication and TLS

- `auth_type` defaults to `md5`; `scram-sha-256`, `cert`, `hba`, `ldap`, `pam`, `trust`, `any` and deprecated `plain` also exist. With `auth_type = md5`, a user holding a SCRAM secret authenticates with SCRAM.
- `auth_file` holds users and secrets; `auth_query` fetches passwords from PostgreSQL (prefer a `SECURITY DEFINER` function over direct `pg_authid` access).
- `scram_iterations` (default 4096) affects the cost of storing and verifying passwords.
- Client TLS is disabled by default (`client_tls_sslmode = disable`); server TLS defaults to `prefer`, which does not validate the certificate. Use `verify-full` with `server_tls_ca_file` when the backend is not local.
- TLS protocol defaults are `secure` (TLS 1.2/1.3) for both directions.

## Admin console and per-user/database pools

The console is the special database `pgbouncer`. `admin_users` can run all commands; `stats_users` can run `SHOW` only. Protect it like a database superuser path: restrict who can connect and never expose it publicly.

Use `[databases]` for per-database `host`, `port`, `user`, `dbname`, `pool_size`, `pool_mode`, `max_db_connections` and `query_wait_timeout`, and `[users]` for per-user `pool_size`, `pool_mode` and `max_user_connections`. A forced `user=` in a database entry collapses that database to a single pool; otherwise there is one pool per user/database pair.

## Connection math

PgBouncer itself is cheap (about 2 kB per connection by default), but PostgreSQL is not. Size from the backend outward:

1. Start with PostgreSQL `max_connections` minus reserved slots and other clients.
2. Choose `default_pool_size` (default 20) and any per-pool overrides so that `sum(pool_size * pools) + reserve <= backend budget`.
3. Set `max_client_conn` (default 100) for application concurrency, remembering file descriptors: the documented worst case is `max_client_conn + (max_pool_size * total_databases * total_users)`, or without per-user logins `max_client_conn + (max_pool_size * total_databases)`.
4. Add `reserve_pool_size` for bursts and `query_wait_timeout` (default 120 s) so a saturated pool fails fast instead of queueing forever.
5. Verify with `SHOW POOLS` and PostgreSQL's backend count under load.

PgBouncer is single-threaded per process; `so_reuseport` can run several instances on one port, and peering keeps cancellation working.

## Correctness, security, performance and operations

- **Correctness.** Transaction mode changes session semantics by design. Test the application's real session features, not just its happy path.
- **Security.** Authentication is PgBouncer's own; keep it current. Restrict `admin_users`, bind to private interfaces, terminate TLS, and use least-privilege database roles. Old versions have had authentication-bypass and DoS CVEs.
- **Performance.** A pooler reduces backend count but adds a queue. Watch `cl_waiting`, `avg_wait_time`, and whether the bottleneck moved to PostgreSQL.
- **Operations.** Reload safely, monitor the console, plan upgrades with the changelog, and keep a rollback config.

Version-dependent: prepared-statement tracking, tracked parameters, and the removal of online restart (`-R`) changed across 1.26 releases. Re-check the installed version.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Clients time out waiting for a server | Pool exhausted or backend slow | Check `SHOW POOLS`, PostgreSQL load; raise pool only within the backend budget |
| `prepared statement "..." already exists` | Driver names collide across server connections | Use protocol-level tracking or disable driver preparing; `RECONNECT` after changes |
| `cached plan must not change result type` | DDL changed a statement's types | `RECONNECT` the pool, fix the migration sequencing |
| `SET` or `LISTEN` silently lost | Transaction pooling with session features | Move that workload to session pooling |
| Auth fails after a PostgreSQL upgrade | Password encryption changed (SCRAM), stale `auth_file` | Regenerate secrets; verify `auth_query` |
| TLS clients fail after reload | Certificate changed; connections not re-established | `RECONNECT`; check hostname verification |
| Admin console reachable from the internet | Over-broad bind or credentials | Restrict network and users immediately; rotate secrets |
| Unauthenticated crash or loop | Known pre-1.26.1 DoS | Upgrade to a fixed release |

Report blocked work honestly: name the failing pool, version and evidence, and do not claim a fix that you have not tested.

## Verification and completion criteria

Complete when:

1. `SHOW CONFIG` matches the reviewed config and the version is recorded.
2. Each application passes its integration suite through the pooler, including session-feature tests.
3. Backend connections stay within the PostgreSQL budget at peak load.
4. `cl_waiting` and `avg_wait_time` stay within the agreed threshold; `query_wait_timeout` is intentional.
5. TLS is enforced where required and the certificate verifies.
6. Authentication is SCRAM or certificate based, and admin access is restricted.
7. A PgBouncer restart or failover is tested and clients reconnect.
8. The version is a fixed release for known CVEs, or the residual risk is documented and accepted.

## Related first-party skills

- `postgresql-operations` - backend limits, memory, vacuum and failover that bound pool size.
- `backend-data-access` - application connection lifecycle, repository boundaries and transaction placement.
- `prisma-operations` - Prisma pooling and prepared-statement settings through a pooler.
- `sqlalchemy-queries` - engine/session pooling and driver behaviour behind PgBouncer.
- `database-transactions` - transaction semantics that transaction pooling constrains.
- `postgresql-security` - roles, grants and RLS that the pooler must preserve.
- `security-secrets` - storing and rotating `auth_file` and TLS keys.

## External recommendations

None. No external Agent Skill in `catalog/external-skills.yaml` is verified for PgBouncer configuration; the first-party skills above are the fallback.

## Sources

Primary sources checked 2026-12-09: PgBouncer 1.26.1 (2026-10-14) release notes and the official features and configuration documentation. Full URLs and what each supports are in [sources](references/sources.md). Re-check the installed version; defaults change between releases.

## Reference map

- [pool modes](references/pool-modes.md) - session, transaction and statement pooling, incompatible features and prepared statements.
- [authentication and TLS](references/auth-and-tls.md) - auth types, SCRAM, `auth_query`, HBA, client/server TLS and admin security.
- [sizing and failure modes](references/sizing-and-failure-modes.md) - connection math, timeouts, monitoring and incident recovery.
- [sources](references/sources.md) - dated source register.
