# Auditing and sensitive data

## When to load this reference

Load when selecting audit events, configuring statement or audit logging, redacting values, protecting the audit destination, setting retention, or classifying and minimizing sensitive columns.

## What to audit

Audit decisions and access to sensitive data, not every row read.

| Event class | Examples | Why |
|---|---|---|
| Authentication | Login success and failure, method, source address, locked accounts | Detect credential abuse and misconfiguration |
| Privilege change | Role create/alter/drop, grant/revoke, ownership change, policy change | Reconstruct who could do what, when |
| Sensitive access | Reads or exports of regulated tables, break-glass use | Prove or disprove data exposure |
| Destructive change | Schema drop, truncate, bulk delete, restore | Explain data loss and support recovery |
| Administrative actions | Configuration change, extension install, replication change | Detect tampering and drift |
| Denied attempts | Authorization failures, policy violations, cross-tenant attempts | Detect probing and broken isolation |

Do not log: passwords, tokens, connection strings, full card numbers, government identifiers, full request bodies, or complete row images of sensitive tables. Redact at the emitter, not in a downstream viewer.

## Engine mechanisms

| Engine | Options | Notes |
|---|---|---|
| PostgreSQL | `pgaudit`, `log_statement`, `log_min_duration_statement`, `log_connections`, `log_disconnections` | `pgaudit` needs preload and matching extension build; statement logging has I/O and disk cost. |
| MySQL | Audit plugin or audit component, general log, slow log | Audit plugin availability depends on edition and platform; the general log is expensive. |
| SQLite | No server audit; application-level triggers or a wrapped data-access layer | File access is audited by the OS, not the database. |
| MongoDB | Audit log (edition/platform dependent), profiler, application audit collection | Profiler is a performance tool, not a compliance audit trail. |

Managed platforms often expose a subset or route audit to the provider's log service. Verify what is captured, where it is stored, who can read it and how long it is retained. Record the gap when a control is unavailable.

## Protection and retention

- Store audit records where the audited role cannot read, modify or delete them: a separate schema owned by another role, a separate database, or an external log service.
- Make the destination append-only or object-locked where the platform supports it.
- Set retention from regulation and investigation needs, and test that old records are actually retrievable.
- Restrict readers to a named audit role, and audit the auditors.
- Time-synchronize hosts; an audit trail with skewed clocks cannot establish order.
- Include enough context: actor, role used, target object, operation, outcome, timestamp, request or correlation ID. Exclude the sensitive value itself.

## Application audit tables

Use an append-only table for business events that the database log cannot express: who changed a price, approved a refund, or exported a report.

```sql
CREATE TABLE audit.event (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at   timestamptz NOT NULL DEFAULT now(),
  actor_id      text NOT NULL,
  actor_role    text NOT NULL,
  tenant_id     uuid,
  action        text NOT NULL,
  target_type   text NOT NULL,
  target_id     text NOT NULL,
  outcome       text NOT NULL,
  correlation_id text,
  detail        jsonb NOT NULL DEFAULT '{}'::jsonb
);
REVOKE ALL ON audit.event FROM PUBLIC;
GRANT INSERT ON audit.event TO app_audit_writer;
GRANT SELECT ON audit.event TO audit_reader;
```

Constraints for this table:

- No `UPDATE` or `DELETE` grant to application roles; enforce with privileges, not convention.
- `detail` must be allowlisted, never a raw request or row dump.
- Insert failures must not silently discard the event; decide whether the business action fails with it.
- Partition or archive by time before the table becomes an operational problem.

## Sensitive data classification

| Class | Examples | Handling |
|---|---|---|
| Public | Product copy, published prices | Normal access control |
| Internal | Internal notes, non-public metrics | Authenticated staff only |
| Confidential | Email, phone, address, order history | Minimize, restrict, audit exports |
| Restricted | Government IDs, card data, health data, credentials | Field encryption, tokenization, strict need-to-know, audit every access |

For each restricted column, record: purpose, legal basis or business need, retention, who may read it, whether it can be masked or tokenized, and whether non-production may hold it at all.

## Non-production and exports

- Never copy production sensitive data into development or test. Use synthetic data, or mask and tokenize at export.
- Masking must be irreversible in the copy; a reversible mapping stored beside the copy is not masking.
- Exports are data movements: require authorization, log them, encrypt the artifact, set an expiry, and delete it.
- Query logs, error trackers, APM traces and slow-query samples are common leak paths. Redact parameters and samples.

## Verification

```sql
-- Who can read the audit table?
SELECT grantee, privilege_type FROM information_schema.role_table_grants
WHERE table_schema = 'audit' AND table_name = 'event';

-- Are audit-related settings actually on?
SHOW pgaudit.log;
SHOW log_connections;
```

Then perform an allowed action and a denied action as the real role and confirm both appear with actor, target and outcome, and that no sensitive value appears. Attempt to delete an audit row as the audited role and confirm denial. Report any event class that could not be captured.

## Sources

- PostgreSQL 19, *Error Reporting and Logging*: https://www.postgresql.org/docs/19/runtime-config-logging.html (accessed 2026-12-08).
- pgaudit documentation: https://www.pgaudit.org/ (accessed 2026-12-08; confirm the extension build for the server major).
- MySQL 8.4 Reference Manual, *MySQL Enterprise Audit*: https://dev.mysql.com/doc/refman/8.4/en/audit-log.html (accessed 2026-12-08; edition-dependent).
- MongoDB documentation, *Auditing*: https://www.mongodb.com/docs/manual/core/auditing/ (accessed 2026-12-08; edition-dependent).
- OWASP, *Logging Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html (accessed 2026-12-08).
- NIST, *SP 800-92, Guide to Computer Security Log Management*: https://csrc.nist.gov/pubs/sp/800/92/final (accessed 2026-12-08).
