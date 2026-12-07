# Auditing, logging and redaction

## When to load this reference

Load when configuring `pgaudit`, deciding which statements to log, separating audit records from the audited role, redacting parameters, or proving that an audited role cannot read or delete its own records. Generic log pipelines and SIEM routing belong to `observability` (planned).

## What auditing is for

An audit record answers who did what, when, from where and with what result. It is not a debugging log and not a performance trace. Start from the threat:

- Privileged or administrative changes: role grants, schema changes, `TRUNCATE`, `DROP`.
- Access to sensitive tables, especially bulk reads and exports.
- Failed access attempts that indicate probing or a broken policy.
- Changes to audit configuration itself.

Logging everything is expensive and increases the chance that personal data or secrets land in a file with weaker access than the database. Log the minimum that satisfies the requirement, and record what is not logged.

## pgaudit setup

```conf
shared_preload_libraries = 'pgaudit'
pgaudit.log = 'ddl, role, write'
pgaudit.log_catalog = off
pgaudit.log_client = off
pgaudit.log_level = log
pgaudit.log_parameter = off
pgaudit.log_relation = on
pgaudit.log_statement_once = on
```

`shared_preload_libraries` requires a restart. Install the extension version that matches the server major and create it where the extension's installation instructions require:

```sql
CREATE EXTENSION IF NOT EXISTS pgaudit;
SHOW pgaudit.log;
SELECT name, setting, source FROM pg_settings WHERE name LIKE 'pgaudit.%';
```

| Class | Logs | Cost | Typical use |
|---|---|---|---|
| `ddl` | `CREATE`, `ALTER`, `DROP` and related changes | Low to moderate | Always useful for change accountability. |
| `role` | `GRANT`, `REVOKE`, role and membership changes | Low | Always useful; pair with grant review. |
| `write` | `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `COPY FROM` | High on write-heavy systems | Sensitive tables or regulated workloads. |
| `read` | `SELECT` and `COPY TO` | Very high | Targeted tables only; rarely cluster-wide. |
| `function` | Function calls | Moderate to high | Definer functions and sensitive procedures. |
| `misc` | `DISCARD`, `FETCH`, `CHECKPOINT` and similar | Low | Usually omitted. |
| `all` | Everything | Highest | Short investigations, not steady state. |

Set classes at the system level and add object-specific auditing only where the requirement is narrow. Settings are superuser-only; per-role settings are not inherited through role membership and `SET ROLE` does not change them. Verify the deployed extension's behavior and confirm the audited role cannot silence its events.

## Statement logging

```conf
log_statement = 'ddl'                 # none, ddl, mod, all
log_min_duration_statement = 1000     # milliseconds; slow statements only
log_connections = on
log_disconnections = on
log_line_prefix = '%m [%p] %q%u@%d/%a '
log_destination = 'csvlog'
logging_collector = on
log_rotation_age = '1d'
log_rotation_size = '1GB'
log_file_mode = 0600
```

`log_statement = 'all'` logs every statement and can capture literal values, including personal data and secrets. Prefer `ddl` plus a duration threshold, and use `pgaudit` for object-level events. `log_min_duration_statement = 0` is effectively all statements; use it only for a bounded investigation. Sampling settings (`log_statement_sample_rate`, `log_min_duration_sample`) are version-dependent; verify they exist on the target major.

Log connections and disconnections so an audit record can be tied to a session. Include `application_name`, user, database and remote host in the prefix, and keep clocks synchronized so events correlate across servers.

## Redaction

PostgreSQL does not redact SQL literals in general-purpose statement logging. Controls:

- Keep `pgaudit.log_parameter = off`; bind parameters are then not written. Turning it on can capture passwords, tokens and personal data.
- Prefer parameterized application queries so values live in bind parameters, not in statement text.
- Avoid `log_statement = 'all'` on tables holding sensitive data; use `pgaudit` object classes instead.
- DDL that contains credentials (for example `CREATE ROLE ... PASSWORD`) can appear in logs. Provision credentials out of band, avoid embedding secrets in DDL, and review what full DDL logging would capture.
- `log_parameter_max_length` and related error-logging settings can write bind values; keep them at zero or a deliberately small length, and verify the version's behavior.
- If application audit tables are used, store identifiers and outcomes, not full request bodies, and define field-level redaction before insert.

No database setting can make a log safe if the destination is readable by the audited role or by a broad operations group. Redaction and access control are separate controls.

## Destination, retention and separation

- Write to `stderr`/`csvlog`/`jsonlog` and ship off-host promptly; a local file is lost with the host. `jsonlog` is PostgreSQL 15+.
- Restrict the log directory and files to the database operating-system account and the log shipper. Do not grant `pg_read_server_files` to application roles.
- Use append-only or object-locked storage where the requirement demands tamper resistance; a superuser or host administrator can alter local logs.
- Define retention by regulation and investigation needs, then enforce deletion; keeping everything forever increases exposure.
- Audit the audit configuration: who changed `pgaudit.log`, `log_statement` or the shipper, and was that change itself logged?
- Keep audit records separate from application tables. If an in-database audit table is required, give the application `INSERT` only, revoke `SELECT`, `UPDATE`, `DELETE` and `TRUNCATE`, and let a separate audit role read and retain.

```sql
CREATE SCHEMA audit;
CREATE TABLE audit.events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  actor text NOT NULL,
  action text NOT NULL,
  object text,
  outcome text NOT NULL
);
REVOKE ALL ON audit.events FROM PUBLIC;
GRANT USAGE ON SCHEMA audit TO app_rw, audit_reader;
GRANT INSERT ON audit.events TO app_rw;
GRANT SELECT ON audit.events TO audit_reader;
-- The application must not be able to read, change or delete its own audit rows.
```

A table in the same database is not tamper-proof against a superuser. Use it for application-level events; use server logs and off-host storage for infrastructure-level accountability.

## Cost and failure behavior

Auditing consumes I/O, disk and log-shipping bandwidth. `read` auditing on a busy analytical system can exceed the database's own workload. Measure log volume before enabling a class cluster-wide. If the log destination fills, PostgreSQL may stop or lose audit events depending on configuration; monitor disk and shipper health as part of the audit control.

## Verification

1. Confirm `shared_preload_libraries` and the extension version; a setting in `postgresql.conf` that was never loaded is not active.
2. Generate a known allowed event and a known denied event as the real role; find both in the shipped log with timestamp, user, database, statement class and outcome.
3. Run a query containing a unique marker value with parameter logging off; confirm the marker does not appear in the log.
4. As the audited role, attempt to read, update and delete the audit table and the log files; expect denial.
5. Confirm retention and rotation: an old record is still available for the required window, and records beyond it are deleted.
6. Confirm that changing audit settings is itself audited, or record the gap.

## Sources

- pgaudit documentation: https://www.pgaudit.org/ (referenced 2026-12-07).
- pgaudit source and release notes: https://github.com/pgaudit/pgaudit (referenced 2026-12-07; match the extension to the server major).
- PostgreSQL 19, *Error Reporting and Logging*: https://www.postgresql.org/docs/19/runtime-config-logging.html (referenced 2026-12-07).
- PostgreSQL 19, *Log File Maintenance*: https://www.postgresql.org/docs/19/logfile-maintenance.html (referenced 2026-12-07).
- PostgreSQL 19, *Predefined Roles* (`pg_read_server_files`): https://www.postgresql.org/docs/19/predefined-roles.html (referenced 2026-12-07).
- OWASP, *Logging Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP ASVS 5.0, logging and monitoring requirements: https://owasp.org/www-project-application-security-verification-standard/ (referenced 2026-12-07).
- NIST, *SP 800-92, Guide to Computer Security Log Management*: https://csrc.nist.gov/pubs/sp/800/92/final (referenced 2026-12-07).
