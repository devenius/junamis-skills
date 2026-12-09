# Sources and version register

## When to load this reference

Load when a PgBouncer claim depends on a version, a default, a command, or a security fix. It is the URL register behind the skill and its other references.

All sources were checked on **2026-12-09**. The installed PgBouncer version always wins over these snapshots.

## Primary sources

| Source | URL | Version / fact supported | Checked |
|---|---|---|---|
| PgBouncer home and news | https://www.pgbouncer.org/ | Current release 1.26.1, published 2026-10-14; release history | 2026-12-09 |
| PgBouncer 1.26.1 release | https://www.pgbouncer.org/2026/10/pgbouncer-1-26-1 | Fixes CVE-2026-107350 (SCRAM auth bypass), CVE-2026-107349 and CVE-2026-107348 (DoS); `ignore_startup_parameters` precedence | 2026-12-09 |
| PgBouncer 1.26.0 release | https://www.pgbouncer.org/2026/09/pgbouncer-1-26-0 | Fixes CVE-2026-19888, CVE-2026-6668, CVE-2026-6669; tracks `search_path` and `default_transaction_read_only`; adds `pool_idle_timeout`; removes online restart `-R` | 2026-12-09 |
| PgBouncer, *Features* | https://www.pgbouncer.org/features.html | Pool mode definitions; the SQL feature map for session versus transaction pooling; prepared plans require `max_prepared_statements` | 2026-12-09 |
| PgBouncer, *Configuration* | https://www.pgbouncer.org/config.html | Every setting and documented default in this skill, including pool sizes, timeouts, auth types, TLS modes, `[databases]` and `[users]` | 2026-12-09 |
| PgBouncer, *Changelog* | https://www.pgbouncer.org/changelog.html | Version history and the detail behind release notes | 2026-12-09 |
| PgBouncer, *Usage* | https://www.pgbouncer.org/usage.html | Admin console commands (`SHOW`, `RELOAD`, `RECONNECT`, `PAUSE`, `RESUME`, `KILL`) | 2026-12-09 |

## Claims that need a version check

| Claim | Check before saying it |
|---|---|
| "Prepared statements work in transaction mode" | `SHOW CONFIG` for `max_prepared_statements`, plus the driver's behaviour |
| "`SET` works through the pooler" | The pool's `pool_mode`; session-only in transaction mode |
| "This default applies" | `SHOW CONFIG` on the installed version; defaults change |
| "This CVE is fixed" | `SHOW VERSION` against the fixed release in the changelog |
| "Server TLS is verified" | `server_tls_sslmode`; the default `prefer` does not validate |
| "The pool is correctly sized" | PostgreSQL backend count and `SHOW POOLS` under real peak load |

## Version note

PgBouncer is single-threaded per process and releases frequently. The 1.26 line changed prepared-statement support, tracked parameters and removed online restart; advice written for 1.25 or earlier may not apply. Record the exact version with every configuration review.
