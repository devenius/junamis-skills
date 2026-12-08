# Failure modes

Load this when the pool, a transaction, a migration or a query is suspected of causing a failure.

## Symptoms and causes

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| `PoolTimedOut` under load | Connections held across slow awaits, or pool too small | Acquisition scope; external calls; pool vs server limit | Narrow scope; add `acquire_timeout`; size from measurement |
| Requests slow but CPU low | Waiting on the pool or a lock | Pool metrics; lock held across await | Release early; reduce transaction span |
| Lost update | Read-modify-write without locking | Row count of the update; concurrent test | `FOR UPDATE`, conditional update, or version + retry |
| Deadlock (40P01) | Two transactions lock rows in different orders | Server logs; lock order | Consistent order; retry with backoff |
| Blocking worker | Sync Diesel/serde/crypto on Tokio | `spawn_blocking` usage; latency spikes | Move off the worker; explicit connection owner |
| Migration drift | Applied file edited, or out-of-order migration | `sqlx migrate info` / `diesel migration list` | New migration; reconcile on a disposable DB |
| Checksum mismatch | Edited applied migration | Migration table | Never edit applied migrations; add a fix |
| Unique violation surfaces as 500 | Error not classified | Downcast / SQLSTATE 23505 | Map to 409 or a domain error |
| Foreign key violation surfaces as 500 | Not classified | SQLSTATE 23503 | Map to 422 or a domain error |
| SQL in logs or responses | `Display`/`Debug` of the driver error | The conversion site | Log a correlation id; return a safe error |
| Injection | `format!` with user input | Code search; malicious input test | Bind values; whitelist identifiers |
| Data loss from a migration | `DROP`, backfill, `--force` on shared data | The SQL and the target | Stop; backup; expand/contract; rehearse |

## Classification helpers

- SQLx: `sqlx::Error::Database(db)` exposes the driver error; downcast to the backend error type to
  read the SQLSTATE code. Also handle `RowNotFound` and `PoolTimedOut`.
- Diesel: `result::Error::DatabaseError(kind, info)` where kind includes `UniqueViolation`,
  `ForeignKeyViolation`, `NotNullViolation`.
- SeaORM wraps SQLx/Diesel errors; inspect the `DbErr` variant.

Do not string-match the server message; use the code or kind where available, with a documented
fallback.

## Stop conditions

Stop and report when: the database is unreachable, migrations cannot be inspected, credentials are
production, a destructive migration is requested on shared data, or the driver version is unknown.
State the command, the error and what would unblock it. Never claim a migration or test ran when it
did not.
