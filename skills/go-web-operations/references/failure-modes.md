# Failure modes

Load this when a deployed Go service is unhealthy, unreachable or unobservable.

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Pods restart during a database blip | Deep dependency check in liveness | Probe logs; restart count | Keep liveness local; move the check to readiness |
| Traffic arrives before ready | Missing readiness gate | 5xx spike after start | Readiness endpoint plus startup probe |
| 502s on every deploy | Shutdown missing or grace period too short | Rollout timing | Readiness drain, `Shutdown(ctx)`, longer grace period |
| Requests hang forever | Zero server timeouts | Slow-client test | Set read-header/read/write/idle timeouts |
| Memory grows under keep-alive | Idle connections unbounded or body limits missing | Connection and heap metrics | `IdleTimeout`; body limits in the API layer |
| Shutdown logs an error but exits | `http.ErrServerClosed` treated as failure | Log line at exit | Treat it as success |
| `/debug/pprof` reachable publicly | Mounted on the public mux or default mux served publicly | External request | Remove; use an internal listener; assess exposure |
| Logs contain tokens or bodies | Logging the request wholesale | Log review | Redact; rotate exposed secrets |
| Metric series explode | User ID or raw path in labels | Series count | Bound labels; route template |
| No trace across services | Context not propagated | Trace view | Propagate trace context through clients |
| Config crash loop | Unvalidated or missing env | Startup logs | Validate at boot with a clear message; roll back the revision |
| Image works locally, not in cluster | Non-root permission, missing CA roots, timezone, architecture | Container logs; `file` on the binary | Fix the image; test the exact image |
| Rollback fails | Previous digest unknown or schema incompatible | Rollback rehearsal | Record digests; expand/contract migrations |
| Probe flaps under load | Timeout too short, handler does work | Probe latency | Bound and simplify the check; cache the result |

## Reporting

State the observed evidence (logs, metrics, probe output), the suspected cause, the change made and whether it was verified. If the cluster, container runtime or production access is unavailable, say which check could not run. Never claim a rollout, rollback or profile succeeded when it was not executed.
