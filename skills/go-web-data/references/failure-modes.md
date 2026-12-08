# Failure modes

Load this when the data layer is slow, stuck, leaking or returning the wrong class of error.

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Service stops serving until restart | Rows never closed on a scan-error path | `DBStats.InUse` high, `OpenConnections` at max | `defer rows.Close()` right after query; check `rows.Err()` |
| Requests wait, database is idle | Pool too small or connections held | `WaitCount`, `WaitDuration` | Size the pool; close rows; shorten transactions |
| Lock waits and timeouts | Transaction left open or held across I/O | `pg_stat_activity`, idle-in-transaction | `defer tx.Rollback()`; move I/O outside the transaction |
| Lost update | Read-modify-write without a guard | Concurrent test | `FOR UPDATE`, version condition, unique constraint plus retry |
| Duplicate returns 500 | Driver error not classified | Error log shows SQLSTATE 23505 | Map to a conflict domain error in the repository |
| Serialization failures under load | Repeatable Read or Serializable without retry | SQLSTATE 40001 in logs | Bounded retry with backoff; keep the transaction short |
| Query ignores disconnect | Non-context call or driver without cancellation | Cancelled-context test | `...Context` end to end; check driver support |
| SQL injection | String-built predicate or identifier | Code review | Placeholders for values; allow-list for identifiers |
| `?` versus `$1` errors | Driver changed (`lib/pq` to `pgx`, MySQL to Postgres) | Syntax error near placeholder | Audit every statement; run the full suite |
| NULL scan panic or zero value | NULL into a non-nullable Go type | Failing test with NULL data | `sql.Null[T]`, `sql.Null*` or a pointer, with a domain decision |
| Dirty migration blocks deploy | Failed migration | Tool status | Inspect schema, then reviewed repair or forward fix |
| 500s after deploy | Destructive migration while old pods run | Rollout timing | Expand/contract; roll back the app or add a compatibility migration |
| Pool exhausted behind a pooler | App pool times replicas exceeds database/proxy limit | Pool and proxy metrics | Align all pool limits |
| Slow query with healthy pool | Missing index or bad plan | `EXPLAIN (ANALYZE, BUFFERS)` | Index or rewrite; verify with the plan |

## Reporting

State the driver and version, the statement shape, the observed error code, the isolation level, and which database was used. If no database was available, say the migration or query was not executed. Never claim a test, race run or migration passed without output.
