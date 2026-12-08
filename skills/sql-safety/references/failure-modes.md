# Failure modes: SQL safety

## Injection

**Symptom.** A payload changes the query: extra rows, a different user, an error revealing SQL, or a dropped table in a test environment.

**Cause.** Untrusted text concatenated into SQL structure.

**Diagnose.**
- Reproduce in a non-production database with a harmless payload (`' OR '1'='1`, `1; SELECT 1`).
- Read the constructed SQL and the parameters the driver actually received.
- Grep for interpolation: f-strings, `%`, `.format`, template literals, `+`.

**Fix.** Parameterize values; allow-list identifiers. Then re-test with the same payload and confirm it is treated as data.

**Aftermath.** If it reached production, treat credentials, data and logs as exposed: rotate secrets, review access logs, notify per policy.

## Identifier injection

**Symptom.** Sorting or filtering by a field name changes which column is read, or errors.

**Cause.** A column/table/direction interpolated from a request.

**Fix.** Map request keys to fixed values; reject unknown keys. Quoting alone is not authorization.

## Second-order injection

**Symptom.** A stored value (a name, a filename) later breaks a query or leaks data.

**Cause.** Trusting data because it was "already in the database."

**Fix.** Parameterize at every use, including internally sourced data.

## Over-privileged application

**Symptom.** An injection or bug can drop tables, read other tenants, or create roles.

**Diagnose.** Connect as the app role and try forbidden operations:
```sql
SELECT current_user, current_role;
-- expect: permission denied
CREATE TABLE should_fail (id int);
SELECT * FROM other_tenant_table;
```

**Fix.** Split roles, revoke, enable RLS, test as the runtime role.

## Locking migration

**Symptom.** The application stalls during a deploy; queries wait on a DDL lock.

**Diagnose.** Inspect the lock queue and the blocking session (engine views, e.g. `pg_locks`/`pg_stat_activity`). A DDL waiting behind a long transaction blocks everything queued after it.

**Fix.** Set `lock_timeout`, retry later, use online DDL, cancel the migration (if transactional, it rolls back). Communicate and schedule a window for steps that cannot be online.

## Partial migration

**Symptom.** MySQL migration failed halfway; schema is inconsistent.

**Cause.** DDL implicit commits.

**Fix.** Make each step idempotent and reversible; run steps individually; verify state after each; have a forward-fix or restore.

## Lost or duplicated write

**Symptom.** A retried request inserted twice or overwrote newer data.

**Cause.** Retry without idempotency; read-modify-write without a lock or version check.

**Fix.** Unique constraint or idempotency key; conditional update (`WHERE version = ?`); verify commit status before retrying.

## Plan regression after parameterization

**Symptom.** The same query is fast with literals and slow with parameters.

**Cause.** Generic plan on skewed data.

**Fix.** Measure both; adjust the driver's prepare threshold, force a custom plan, or split the query.

## Secret leakage

**Symptom.** Credentials in logs, error messages, or a repository.

**Fix.** Remove, rotate, and add redaction. Never log connection strings or bound values that may contain secrets.

## Reporting blocked work

- State which engine/version or environment was unavailable.
- Give the exact command that would verify the claim.
- Do not say a migration ran or an exploit was blocked unless it was tested.
