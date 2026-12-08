# Rails operations failure modes

Load this when a production symptom needs a cause, a detection and a safe recovery.

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| Jobs vanish after restart | `:async` adapter in production | Print `queue_adapter`; restart | Durable adapter + restart test |
| Job fails only after deploy | Argument not serializable or class renamed | Inspect stored payload | Global ID/scalar; version-tolerant job |
| Duplicate emails | Retry after partial success; non-idempotent job | Job logs and counts | Idempotency key; unique constraint |
| Dead set grows silently | No monitoring of failed jobs | Dashboard/DB count | Alert, triage, fix or discard with reason |
| Stale fragment | Key lacks version | Update record, re-read | `cache_key_with_version`, `touch` |
| Cross-tenant data | Key lacks tenant | Two tenants read same key | Add tenant; invalidate; security review |
| Stampede at expiry | Many processes recompute | CPU and DB spike at TTL | `race_condition_ttl`, jitter, warm-up |
| Cache lost on restart | Memory store | Each worker has its own | Shared store |
| Asset 404 | Manifest not shared or not built | Request the path | Rebuild; serve per release |
| Old JS after deploy | Browser/CDN cached HTML or old manifest | Digest mismatch | Correct headers; purge HTML |
| Migration lock wait | Index/default on a large table | DB lock view | Concurrent/expand-contract |
| Two migration runners | Multiple release tasks | Advisory lock error or double run | Singleton release task |
| Pool timeout | Pool < threads × processes | `ConnectionTimeoutError` | Size pool; find leaks |
| Worker OOM | Unbounded concurrency or batch | Restart loop, RSS | Lower concurrency; batch jobs |
| Boot fails in prod only | Missing `RAILS_MASTER_KEY`/`SECRET_KEY_BASE` | Boot log | Inject secret; fail fast |
| Dev mode in container | `RAILS_ENV` unset | `bin/rails about` | Set production explicitly |
| Readiness flaps under load | Heavy dependency in liveness | Restarts under traffic | Separate liveness and readiness |
| Rollback breaks | Schema changed under old code | Old code errors | Forward-fix or compatible rollback |

## Incident handling

1. **Stabilize**: stop the bleeding (roll back code, pause jobs, disable a feature flag) before diagnosing.
2. **Scope**: which release, which hosts, which jobs, which tenants.
3. **Evidence**: logs with correlation ids, queue counts, cache hit rate, migration status, pool usage.
4. **Decide**: roll back, forward-fix or fail over. Write the decision and its risk.
5. **Recover**: verify jobs, cache and assets after the change.
6. **Follow up**: a test or alert that would have caught it.

Use `reliability-incident-response` and `reliability-rollback` for the general method; this file lists the Rails-specific signals.

## Destructive boundaries

- Do not flush a shared cache, purge a queue or run `db:drop`/`db:reset` against a shared environment without explicit owner approval and a backup.
- Do not rotate `SECRET_KEY_BASE` casually: it invalidates sessions and signed cookies.
- Do not commit or log credentials; rotate anything exposed.
- Stop if the queue/cache backend or the release ownership is unknown.

## Reporting

State the symptom, the evidence, the change, the verification, the rollback path and anything not exercised. Never claim a deploy was healthy because the process started.
