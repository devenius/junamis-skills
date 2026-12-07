# Sources and version notes

## When to load this reference

Load when a security recommendation depends on a PostgreSQL major-version detail, a predefined role, a `pg_hba` or TLS option, a `pgaudit` version, or a provider feature; or when the deliverable needs a dated source and an explicit statement of what was verified.

## Version changes that affect controls

| Change | Introduced | Consequence |
|---|---|---|
| SCRAM-SHA-256 authentication and `pg_hba_file_rules` | 10 | Password auth can use SCRAM; `pg_hba.conf` can be inspected from SQL. |
| `pg_monitor`, `pg_read_all_settings`, `pg_read_all_stats` | 10 | Monitoring can be delegated without superuser or table access. |
| `pg_read_server_files`, `pg_write_server_files`, `pg_execute_server_program` | 11 | File and program access is grantable separately; never give these to an application role. |
| `ssl_min_protocol_version`; `clientcert=verify-ca`/`verify-full` | 12 | TLS floor and certificate identity checks can be enforced in configuration. |
| libpq `channel_binding` | 13 | SCRAM can be bound to the TLS channel to resist downgrade. |
| `pg_read_all_data`, `pg_write_all_data` | 14 | Broad data access can be granted without superuser; still too broad for normal runtime. |
| `md5` documented as deprecated | 18 | Migrate verifiers and `pg_hba` rules to SCRAM; confirm removal status in the target major. |
| `public` schema no longer world-writable; `security_invoker` views | 15 | Fresh clusters are safer; older clusters need explicit revokes, and definer views need review. |
| `pg_maintain` and the `MAINTAIN` privilege | 17 | Maintenance can be delegated without ownership; scope it carefully. |

Predefined-role membership and default privileges are easy to over-grant. Check `pg_auth_members` for every role and confirm the target major's predefined-role set before relying on a name. `pgaudit` versions track server majors independently; install the matching extension build.

## Official PostgreSQL 19 sources

- *Database Roles* and role attributes: https://www.postgresql.org/docs/19/user-manag.html (referenced 2026-12-07).
- *Privileges*: https://www.postgresql.org/docs/19/ddl-priv.html (referenced 2026-12-07).
- `GRANT` and `REVOKE`: https://www.postgresql.org/docs/19/sql-grant.html (referenced 2026-12-07).
- `ALTER DEFAULT PRIVILEGES`: https://www.postgresql.org/docs/19/sql-alterdefaultprivileges.html (referenced 2026-12-07).
- *Predefined Roles*: https://www.postgresql.org/docs/19/predefined-roles.html (referenced 2026-12-07).
- *Row Security Policies*: https://www.postgresql.org/docs/19/ddl-rowsecurity.html (referenced 2026-12-07).
- `CREATE POLICY`: https://www.postgresql.org/docs/19/sql-createpolicy.html (referenced 2026-12-07).
- `pg_policies` view: https://www.postgresql.org/docs/19/view-pg-policies.html (referenced 2026-12-07).
- *Client Authentication* and `pg_hba.conf`: https://www.postgresql.org/docs/19/auth-pg-hba-conf.html (referenced 2026-12-07).
- `pg_hba_file_rules` view: https://www.postgresql.org/docs/19/view-pg-hba-file-rules.html (referenced 2026-12-07).
- *Secure TCP/IP Connections with SSL*: https://www.postgresql.org/docs/19/ssl-tcp.html (referenced 2026-12-07).
- `pg_stat_ssl` view: https://www.postgresql.org/docs/19/monitoring-stats.html (referenced 2026-12-07).
- `CREATE FUNCTION` and `SECURITY DEFINER`: https://www.postgresql.org/docs/19/sql-createfunction.html (referenced 2026-12-07).
- *Connection Settings*: https://www.postgresql.org/docs/19/runtime-config-connection.html (referenced 2026-12-07).
- *Error Reporting and Logging*: https://www.postgresql.org/docs/19/runtime-config-logging.html (referenced 2026-12-07).
- Documentation index: https://www.postgresql.org/docs/19/ (referenced 2026-12-07).

## OWASP and standards

- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP, *Authorization Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP, *Logging Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP, *Transport Layer Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP, *Top 10:2021 — A01 Broken Access Control*: https://owasp.org/Top10/A01_2021-Broken_Access_Control/ (referenced 2026-12-07).
- OWASP, *Application Security Verification Standard 5.0*: https://owasp.org/www-project-application-security-verification-standard/ (referenced 2026-12-07; confirm the current edition).
- NIST, *SP 800-92, Guide to Computer Security Log Management*: https://csrc.nist.gov/pubs/sp/800/92/final (referenced 2026-12-07).
- RFC 8446, TLS 1.3: https://www.rfc-editor.org/rfc/rfc8446 (referenced 2026-12-07).
- CIS, *PostgreSQL Benchmark*: https://www.cisecurity.org/benchmark/postgresql (referenced 2026-12-07; confirm the benchmark version).

## Extension sources

- pgaudit documentation: https://www.pgaudit.org/ (referenced 2026-12-07).
- pgaudit source and compatibility notes: https://github.com/pgaudit/pgaudit (referenced 2026-12-07).
- PgBouncer configuration and pooling modes: https://www.pgbouncer.org/config.html (referenced 2026-12-07; version-dependent).

## Provider sources

Use only the platform found during discovery. Managed providers often abstract `pg_hba` and role creation; record the gap and verify behavior through connection tests.

- Amazon RDS for PostgreSQL IAM database authentication: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.html (referenced 2026-12-07).
- Amazon RDS for PostgreSQL SSL/TLS: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Concepts.General.SSL.html (referenced 2026-12-07).
- Google Cloud SQL for PostgreSQL IAM authentication: https://cloud.google.com/sql/docs/postgres/iam-authentication (referenced 2026-12-07).
- Google Cloud SQL for PostgreSQL SSL/TLS: https://cloud.google.com/sql/docs/postgres/configure-ssl-instance (referenced 2026-12-07).
- Azure Database for PostgreSQL security: https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-security (referenced 2026-12-07).
- Supabase row-level security: https://supabase.com/docs/guides/database/postgres/row-level-security (referenced 2026-12-07).
- Supabase database connections and SSL: https://supabase.com/docs/guides/database/connecting-to-postgres (referenced 2026-12-07).

## Recording evidence

For every control, record the environment, the deployed `server_version`, the test command, the role used, the observed result and the date. A setting in a file is not evidence that the server loaded it. If a standard or provider page was referenced but not fetched for this revision, write "referenced" rather than "verified".

## Sources

- PostgreSQL 19 documentation index: https://www.postgresql.org/docs/19/ (referenced 2026-12-07).
- PostgreSQL 19, *Client Authentication*: https://www.postgresql.org/docs/19/auth-pg-hba-conf.html (referenced 2026-12-07).
- PostgreSQL 19, *Row Security Policies*: https://www.postgresql.org/docs/19/ddl-rowsecurity.html (referenced 2026-12-07).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP, *Application Security Verification Standard 5.0*: https://owasp.org/www-project-application-security-verification-standard/ (referenced 2026-12-07).
- pgaudit documentation: https://www.pgaudit.org/ (referenced 2026-12-07).
- Provider IAM and TLS pages, for example RDS (https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.html) and Cloud SQL (https://cloud.google.com/sql/docs/postgres/iam-authentication) (referenced 2026-12-07; use the detected platform).
- CIS, *PostgreSQL Benchmark*: https://www.cisecurity.org/benchmark/postgresql (referenced 2026-12-07).
