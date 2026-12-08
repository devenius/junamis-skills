# PHP runtime failure modes

## When to load this reference

Load this during a worker, memory, session, upload or opcache incident, or when preparing a production-readiness review.

## Incident triage

| Symptom | Evidence to gather | Likely cause | Safe action |
|---|---|---|---|
| 502 Bad Gateway | FPM error log, socket existence/permissions, `ps` for workers | FPM down, socket mismatch, pool saturated | Restore FPM or the socket; do not restart blindly under load without checking in-flight state |
| 504 Gateway Timeout | nginx/Apache error log, FPM slowlog, app timing | Backend slow, timeout mismatch | Identify the slow dependency; align timeouts after the fix |
| 500 with empty body | `error_log`, framework log, pool `catch_workers_output` | Uncaught exception, fatal error, permission | Fix the error; turn on logging, not display |
| High latency, low CPU | Status page busy processes, DB/HTTP timings | Pool too small or external dependency | Measure; raise capacity only within memory budget |
| Worker RSS grows | `ps` over time, `pm.max_requests` | Leak or unbounded cache | Capture evidence, fix or bound the leak; recycling is a guard |
| OOM kill | `dmesg`, container events, memory peak | `max_children × RSS` exceeds the limit | Lower children or fix the allocation; raise the limit only with evidence |
| Uploads missing | `$_FILES`, `CONTENT_LENGTH`, all limits | `post_max_size` or proxy limit | Align the chain |
| Random logouts | Session path, handler, worker count | Non-shared session storage | Shared path or session service |
| Old code after deploy | `opcache_get_status()`, release symlink | Opcache not reset | Reset opcache as part of release |
| Config change ignored | `php-fpm -t`, `php -i`, pool file | Wrong file, not reloaded, `php_admin_value` | Fix the source, reload, re-check |

## Memory incident method

1. Capture the exact fatal error and the request that caused it.
2. Compare `memory_limit`, peak usage and the container limit.
3. Reproduce with a representative payload; use `memory_get_peak_usage(true)`.
4. Look for whole-file reads, unbounded result sets, recursive structures and static caches.
5. Fix the cause, then decide whether the limit needs to change.
6. Add a regression test or a load check.

## Safety

- During an incident, stabilise and roll back before tuning. Use `reliability-*` skills.
- Do not raise `memory_limit` or `pm.max_children` as the first response; both can push the host into an OOM kill.
- Do not restart all workers under peak load without understanding the impact; prefer a graceful reload.
- Do not expose the FPM status page or socket publicly.
- Do not edit production files in place if an atomic release and rollback are available.
- Preserve logs and evidence before rotating or deleting them.

## Reporting

State the SAPI, pool, effective values, the measured evidence, the change made, the reload performed, and the verification result. If the production configuration cannot be inspected, say so and list the exact values needed.
