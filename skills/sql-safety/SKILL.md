---
name: sql-safety
description: "Use when SQL is built, executed or deployed in a way that can be attacked or can damage data: binding parameters instead of concatenating values, allow-listing identifiers and sort/filter fragments, preventing injection in dynamic SQL, designing least-privilege roles, reviewing DDL and migrations for safe rollout, and bounding the transaction around writes. Covers prepared statements, quoting rules, and the difference between value and identifier contexts."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sql
  category: languages
  kind: capability
---

# SQL safety

## Purpose and activation

Keep SQL correct under hostile input and careful under change. Two failures dominate: injection (untrusted text becomes SQL structure) and unsafe change (a migration or write that locks, loses or corrupts data). This skill addresses both, and separates the two contexts that people conflate: values can be parameterized, identifiers cannot.

Activate when:

- a query is assembled from strings, especially with user input;
- a sort column, filter field, table name or direction comes from a request;
- a role or grant is being designed for an application or reporting user;
- a DDL change or migration must run on a live system;
- a write needs a bounded transaction and a defined failure path;
- a security review flags raw SQL, string formatting, or broad privileges.

Do not activate for pure query-logic bugs (that is `sql-queries`) or for isolation-level theory (that is `sql-transactions`), although they often co-occur.

## When not to use

- **Join, aggregate or window correctness**: `sql-queries`.
- **Isolation levels, deadlocks, retries**: `sql-transactions`.
- **Authorization policy and identity model**: `authentication-authorization`.
- **Secret storage, rotation, key management**: `security-secrets`.
- **Migration sequencing and rollback strategy as a discipline**: `database-migrations`.
- **Engine-specific role and grant details**: `postgresql-security`, `mysql-operations`, `sqlite-operations`.
- **ORM session and repository design**: `backend-data-access` and the ORM skill.
- **General input validation before SQL**: `backend-validation`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Query construction | Where SQL strings are built; which inputs are user-controlled; template/f-string/concatenation use. |
| Driver and placeholders | Library and version; placeholder style (`$1`, `?`, `%s`, `:name`); whether it supports arrays, lists and bulk bind. |
| Identifiers | Any place a table, column, schema, sort key or direction is interpolated. |
| Roles | Application role, migration role, reporting role; grants; ownership; superuser availability; row-level security. |
| Connection | Pooler, TLS, credential source, autocommit default, statement timeout. |
| Migrations | Tool, locking behavior, online DDL support, rollback, backfill strategy, data volume. |
| Writes | Transaction boundary, idempotency, retry, blast radius. |
| Acceptance | An injection attempt is rejected harmlessly; a migration runs with bounded locks; a role cannot do more than intended. |

Search the codebase for the risky patterns:

```bash
rg -n "execute\(|query\(|raw\(|text\(|f\"SELECT|f'SELECT|\+ *\"SELECT|format\(" --glob '!**/node_modules/**'
```

## Workflow

1. **Classify every input** as a value, an identifier, a keyword/fragment, or a whole statement. Only values can be bound.
2. **Bind values** with the driver's parameters. Never format them into the string.
3. **Allow-list identifiers and fragments** against a fixed set; map a request key to a known-safe column or clause; never quote-by-concatenation.
4. **Use the driver's identifier quoting helper** only for names you already trust, and prefer allow-listing.
5. **Escape only as a last resort** for a trusted identifier, using the engine's own quoting function, and document why.
6. **Design least privilege**: separate roles for runtime (DML on needed tables), migrations (DDL), reporting (read-only), and admin. Grant the minimum, and prefer revoking by default.
7. **Plan DDL**: state the lock, the expected duration, whether it is transactional on this engine, and whether it is online. Separate schema change from backfill.
8. **Bound writes**: explicit transaction, statement and lock timeouts, a scoped `WHERE`, and an idempotency key for retries.
9. **Test the attack and the change**: attempt an injection payload, run the migration on a copy, and measure locks.
10. **Report** the change, the evidence, the residual risk and what was not tested.

## Correctness, security and operations

### Security

- **Value vs identifier.** Parameters substitute values only. `ORDER BY ?` binds the literal string, not a column. Identifiers, directions, and keywords must be allow-listed.
- **No string interpolation of untrusted data.** This includes `%`/`.format`/f-strings/template literals and `+`.
- **Second-order injection.** Data stored earlier and later concatenated into SQL is still injection. Parameterize at the point of use, always.
- **LIKE patterns.** Escape `%` and `_` in user input if they must be literal, and keep the value bound.
- **IN lists.** Use the driver's array bind or a generated list of placeholders with bound values; never join raw values.
- **Bulk insert.** Use the driver's batch API, not a hand-built `VALUES` string.
- **Least privilege.** The app role should not own tables or have `SUPERUSER`/`CREATE ROLE`/`GRANT`. Consider row-level security for multi-tenant data.
- **Defense in depth.** Validation, allow-listing, least privilege and parameterization are layers; none alone is sufficient.
- **Secrets.** Credentials come from a secret store, not source; never log connection strings.

### DDL and migrations

- Know whether DDL is transactional on the engine: PostgreSQL and SQLite (mostly) yes; MySQL implicitly commits.
- A schema change can take a heavy lock; on a busy table, prefer online/concurrent operations where the engine offers them.
- Add columns as nullable or with a safe default; backfill in batches; add constraints after the data is clean (`NOT VALID` then `VALIDATE` on PostgreSQL).
- Rename/remove in stages across application versions (expand, migrate, contract).
- Always have a rollback plan: a reverse migration, a backup, or a forward fix.
- Test on a production-sized copy; a migration that takes seconds on empty data can take hours on real data.

### Transaction scope around writes

- One use case per transaction; keep it short.
- No network calls inside the transaction.
- Set timeouts so a stuck write fails rather than holds locks.
- Commit, then emit events; use an outbox for atomic delivery.
- For retries, make the write idempotent (unique key, idempotency record) and classify errors (see `sql-transactions`).

### Performance

- Parameterization can change plans: a generic plan may be worse than a custom one on skewed data. Some drivers offer `prepareThreshold`/plan-cache controls; measure.
- An unindexed `WHERE` in a migration's backfill scans the whole table under lock; batch by key.
- Least-privilege roles can prevent access to indexes/statistics; verify performance as the runtime role, not as superuser.

### Operations

- Log the statement and parameters safely (redact values); never log secrets.
- Monitor lock waits, long transactions and failed migrations.
- Any destructive DDL (`DROP`, `TRUNCATE`, column removal) needs explicit approval and a verified backup.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| SQL injection | Payload alters query or returns extra rows | Parameterize, allow-list, review logs, rotate any exposed credentials |
| Identifier injection | Sort/filter input changes the query | Map to a fixed allow-list; never concatenate |
| Over-broad grant | App can drop tables or read other tenants | Revoke, split roles, add RLS, re-test as the app role |
| Locking migration | Table unavailable during DDL | Roll back if transactional; otherwise wait and plan an online change |
| Lost write | Backfill overwrote newer data | Restore from backup; make backfills idempotent and ordered |
| Retry duplication | Two rows or two charges | Idempotency key, unique constraint, verify commit status |
| Generic-plan regression | Slow after parameterization | Test plan variants; adjust driver settings or split the query |
| Secret in logs | Credential exposure | Rotate, remove logging, audit access |

Recovery: stop the harmful statement, capture evidence (query, parameters redacted, locks, error), contain (revoke, kill the session only with approval, restore), then fix and re-test.

## Verification and completion criteria

Complete when:

- every value is bound and every identifier/fragment is allow-listed;
- an injection payload is tested and shown to be inert (for a prepared path, the driver treats it as data);
- roles are minimal and the code has been exercised as the runtime role;
- DDL locking, duration and transactionality are stated and tested on a copy;
- writes have a bounded transaction, timeouts and an idempotent retry;
- rollback or forward-fix exists;
- residual risk and untested paths are reported;
- no check, migration or exploit test is claimed as run unless it was.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `sql` | The task spans the language or needs routing | Family entry |
| `sql-queries` | The query logic itself is wrong | Query construction |
| `sql-transactions` | The write's isolation, locking or retry is the question | Transaction semantics |
| `database-migrations` | The rollout of a schema change needs sequencing | Migration discipline |
| `database-security` | The privilege model or RLS design is central | Database security |
| `authentication-authorization` | Row access depends on identity or policy | Authorization |
| `security-secrets` | Credentials or keys are handled | Secret management |
| `postgresql-security` / `mysql-operations` / `sqlite-operations` | The engine's role model is the detail | Engine specifics |
| `backend-validation` | Input must be validated before it reaches SQL | Validation |
| `orm-patterns` | The SQL is generated by an ORM | Persistence patterns |

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to SQL safety, and no external skill or scanner is required or bundled. First-party fallback is this skill, `database-security`, `authentication-authorization`, `security-secrets` and the official documentation below.

## Sources

- ISO/IEC 9075-2:2023, *SQL Foundation* (2023-06; Cor 1:2026), accessed 2026-12-08: https://www.iso.org/standard/76584.html
- PostgreSQL 19.0, *SQL Commands* and *Client Authentication* (released 2026-11-19), accessed 2026-12-08: https://www.postgresql.org/docs/current/
- MySQL 8.4 Reference Manual, *Access Control* and *Privileges* (8.4 LTS), accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/
- SQLite, *Transactions* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- OWASP SQL Injection Prevention Cheat Sheet, accessed 2026-12-08: https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html

## Reference map

- [Parameterization](references/parameterization.md): load when binding values, handling `IN` lists, bulk insert, or driver placeholder differences.
- [Identifiers and dynamic SQL](references/identifiers-and-dynamic-sql.md): load when a column, table, sort key or direction comes from outside.
- [Roles and migrations](references/roles-and-migrations.md): load when designing grants, RLS, or a live DDL change.
- [Failure modes](references/failure-modes.md): load when diagnosing injection, locking migrations or duplicated writes.
- [Sources](references/sources.md): load when checking versions and URLs.
