# Failure modes and recovery

## When to load this reference

Load when a deployed Flask app misbehaves: wrong URLs behind a proxy, restarts, exhausted connections, failed migrations or missing rollback.

## Diagnostic table

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| Redirects to `http://` or an internal hostname | Missing or wrong `ProxyFix`, untrusted headers | Inspect `request.scheme`/`host`; send forged headers | Set hop counts for the known proxy; set `TRUSTED_HOSTS` |
| Client IP is the proxy | `x_for` not configured | Log `request.remote_addr` | Configure `x_for` to the true proxy depth |
| Container restarts under load | Liveness checks the database or an external service | Read restart reason and probe output | Make liveness local; move dependency checks to readiness |
| `too many connections` / OOM | Workers × threads × pool exceeds DB or memory | Compare server settings with DB `max_connections` and RSS | Lower workers/threads/pool or add replicas with smaller pools |
| 502/504 at the proxy | Server timeout lower than request time, or workers saturated | Compare proxy timeout, Gunicorn timeout and request latency | Raise timeout above p99, fix slow path, add capacity |
| Requests hang after deploy | Migration still running or lock held | Check migration job and DB locks | Wait or cancel safely; roll back code; never kill a DDL blindly |
| Old and new code disagree on schema | Destructive migration deployed with the old code still serving | Errors on old replicas during rollout | Expand/contract: keep both shapes compatible for one release |
| Debug page in production | `DEBUG=True` or the dev server | Inspect effective config and response | Disable, redeploy, rotate anything exposed |
| Secrets in logs | Logging headers/body or tracebacks with config | Search log output for tokens | Redact, rotate leaked secrets, cap body logging |
| Config from the wrong environment | Shared default file, missing required env | Startup summary shows keys/sources | Fail fast on required values; one source per environment |
| Migration cannot be undone | Downgrade drops data | Read the migration's downgrade | Restore the verified backup; prefer forward fix |
| Workers leak memory | Unbounded caches, extension state | RSS trend per worker | Enable `max_requests` with jitter; fix the leak |

## Common mistakes

- Serving with `flask run` or `app.run()` in production.
- Enabling `--preload` while extensions open connections at import.
- Setting `ProxyFix(x_for=1)` when there are two proxies (or none).
- Putting a database query in the liveness probe.
- Running `db upgrade` from each replica at startup.
- Treating `downgrade` as a rollback without checking data loss.
- Baking secrets into an image or a committed `.env`.
- Setting a timeout below the slowest legitimate request and calling the resulting 502 a server bug.
- Assuming async views increase concurrency.

## Blocked and unverified work

Stop and report when:

- the real server command or proxy topology is unknown;
- database limits, row counts or the migration target cannot be inspected;
- a rehearsal would require production data or credentials;
- a rollback path does not exist and the change is destructive.

State exactly what was not run (load test, real platform, production migration) and what evidence would unblock it. Never claim a deployment or benchmark succeeded without executing it.
