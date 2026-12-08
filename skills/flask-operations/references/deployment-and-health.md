# Deployment, health and migrations

## When to load this reference

Load when configuring a reverse proxy, defining health checks, running migrations during a deploy, or planning rollback.

## Proxy handling

Behind a reverse proxy or load balancer, the WSGI environ describes the proxy, not the client, unless the proxy forwards headers and the app trusts them.

```python
from werkzeug.middleware.proxy_fix import ProxyFix
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
```

- The counts are the number of trusted proxies for each header, not "enable everything". Over-counting lets a client spoof values.
- Wrap `app.wsgi_app`, not `app`, so the Flask object stays usable.
- Set `TRUSTED_HOSTS` (Flask 3.1+) to the real hostnames so a forged `Host` is rejected with 400.
- Verify: send a request through the proxy and a forged `X-Forwarded-Proto`/`Host` directly to the app; inspect `request.scheme`, `request.host`, `request.remote_addr`.

If the app is not behind a proxy, do not apply `ProxyFix` at all.

## Health checks

| Check | Question | Dependencies | On failure |
|---|---|---|---|
| Liveness | Is the process alive and not deadlocked? | None (no DB, no external calls) | Restart the container |
| Readiness | Can it serve useful traffic now? | Critical dependencies with a short timeout | Remove from load balancing, do not restart |
| Startup | Has initial setup completed? | Migration state if required | Delay readiness |

A liveness check that queries the database turns a database outage into a restart loop. Keep it a cheap local response: `return {"status": "ok"}`. A readiness check may do a bounded `SELECT 1` with a timeout, and must never run a heavy query per probe.

```python
@app.get("/healthz")
def healthz():
    return {"status": "ok"}

@app.get("/readyz")
def readyz():
    db.session.execute(text("SELECT 1"))
    return {"status": "ready"}
```

## Migrations at deploy

Order matters. For backward-compatible changes:

1. Take a verified backup or snapshot.
2. Run the migration once, from a one-shot job or init container, not from every replica.
3. Wait for it to finish successfully.
4. Roll out the new code.
5. Remove old columns or code in a later release (expand/contract).

For a destructive or blocking change:

- Expand: add nullable columns/indexes concurrently, backfill in batches, dual-write.
- Migrate: switch reads, verify, then contract in a later deploy.
- Never run `DROP COLUMN`, a narrowing type change, or a non-null add without a backfill against a populated production table inside a deploy window.
- Test `upgrade`, `downgrade`, `upgrade` on a copy with representative row counts; a downgrade that loses data is not a rollback.

```bash
flask --app project:create_app db upgrade --sql > /tmp/migration.sql   # inspect
flask --app project:create_app db upgrade                              # apply once
```

## Rollback

Define it before deploying:

- **Code rollback:** redeploy the previous image. It only works if the schema stayed backward compatible.
- **Schema rollback:** a reviewed downgrade that preserves data, or restore from the pre-deploy backup.
- **Forward fix:** often safer than a downgrade when data has already been written in the new shape.
- **Feature flag:** disable the new path without redeploying.

State the expected recovery time, what data could be lost, and who decides. Rehearse on a copy.

## Deploy checklist

- [ ] Image pinned, non-root, no secrets inside.
- [ ] Config required at startup; debug/testing false.
- [ ] Proxy hops and trusted hosts match the real topology.
- [ ] Liveness/readiness defined and distinct.
- [ ] Migration runs once, is backward compatible, and was rehearsed.
- [ ] Backup verified before the migration.
- [ ] Rollback command and owner known.
- [ ] Logs and error reporting reachable from the first request.
