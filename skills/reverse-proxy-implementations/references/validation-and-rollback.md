# Validation, reload and rollback

Load this before changing a live proxy.

## The sequence

1. **Record the current state.** Version, config file checksum, effective config dump, process start time, active connections, error-log tail.
2. **Stage the new config.** Write it beside the current one, not over it.
3. **Validate statically.**
4. **Inspect the effective result.** Diff against the current effective config.
5. **Test on a staging listener or scratch instance.**
6. **Reload, do not restart, if the product supports it.**
7. **Observe.** Error log, 5xx rate, latency, upstream health, certificate state.
8. **Roll back immediately** on a defined trigger.
9. **Record** the outcome.

## Per-product commands

```bash
# nginx
nginx -v
sha256sum /etc/nginx/nginx.conf
nginx -T > /tmp/nginx-effective-before.txt
nginx -t
nginx -T > /tmp/nginx-effective-after.txt
diff -u /tmp/nginx-effective-before.txt /tmp/nginx-effective-after.txt
nginx -s reload
# rollback
cp /etc/nginx/nginx.conf.bak /etc/nginx/nginx.conf && nginx -t && nginx -s reload

# Caddy
caddy version
caddy adapt --config Caddyfile --pretty > /tmp/caddy-before.json
caddy validate --config Caddyfile
caddy reload --config Caddyfile
# rollback
caddy reload --config Caddyfile.bak

# Traefik
traefik version
yamllint traefik.yml
# dynamic files are watched; static changes need a restart/rolling deploy
```

## What each check proves

| Check | Proves | Does not prove |
|---|---|---|
| `nginx -t` | Syntax, referenced files open | Routes, upstreams, TLS handshake |
| `nginx -T` | Effective config after includes | The running process loaded it |
| `caddy adapt` | Caddyfile parses and maps to JSON | Modules provision, ports bind |
| `caddy validate` | Modules load and provision offline | Works with the running instance's resources |
| `caddy reload` | Provisions in the running process, applies on success | Every route behaves correctly |
| Traefik scratch start | Static config parses, entry points bind | Dynamic providers are correct |
| Traefik API/dashboard | Dynamic objects accepted or rejected | Application-level correctness |
| `curl` through the route | End-to-end behavior for that request | All hosts, paths and clients |

## Reload versus restart

Prefer reload when it is graceful and re-reads what changed.

- nginx: `nginx -s reload` starts new workers and drains old ones; long-lived connections may persist on old workers.
- Caddy: `caddy reload` goes through the admin API and keeps the old config on failure; WebSocket connections may be closed unless a close delay is configured.
- Traefik: dynamic file/label changes reload in place; static changes need a restart or rolling deploy.

A restart is acceptable only in a maintenance window or with a load balancer that drains the instance first. Say which one you did.

## Rollback trigger

Define it before you start. Examples:

- Error rate above baseline for five minutes.
- Any 5xx on a health check.
- Certificate handshake failures.
- Latency above the agreed budget.
- Auth failures above a threshold after a security change.

Rollback means restore the previous config *and* reload, then verify the old behavior. Keep the previous binary or image too if the change included an upgrade.

## Evidence template

```text
Environment:
Product/version:
Config file and checksum before:
Validation command and output:
Effective-config diff:
Requests tested (host, path, status, upstream, latency):
Observed logs/metrics:
Reload command and time:
Rollback command:
Result: complete | rolled back | blocked
Not verified:
```

## Container caveats

- A mounted file may be replaced by a new inode; some runtimes keep the old one. Confirm what the process sees.
- `docker restart` is an outage; `nginx -s reload` inside the container may be the only graceful option.
- Config baked into an image requires a new image and a rollout, not a file edit.

## Blocked work

If you cannot validate because the product is absent, the host is unreachable, or you lack a staging path, say so. Deliver the reviewed config, name the exact check the owner must run, and do not call it validated.
