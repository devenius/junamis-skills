# Compose and proxy design

Use this reference when deciding what the single-host topology must achieve and how the edge is organized. It stays at the architecture level: for Compose keys, merge rules, health-check fields, network drivers, volume options and secret delivery, load `docker-compose`. For proxy directives, load `reverse-proxy-routing`, `reverse-proxy-security` or `reverse-proxy-implementations`.

## 1. What the service graph must achieve

The Compose file is a description of intent. Before syntax, decide:

- **One responsibility per service.** The database is not baked into the app image; the worker is not the API.
- **One owner per service.** Each has a name, a contact and an update path.
- **One public door.** Only the edge proxy is reachable from the internet; everything else is internal or loopback.
- **State survives recreation.** Every stateful path lives on persistent storage with a named owner, not the container layer.
- **Secrets are per service and out of the image.** One identity per service, delivered at runtime, never committed.
- **Readiness means "can serve".** Liveness, readiness and startup answer different questions and must not be collapsed.
- **Restart is recovery, not scheduling.** Restart policy covers crashes; it does not replace a readiness gate.
- **Shutdown drains.** The app stops accepting work, finishes or requeues, and exits within its grace period.

These are topology requirements. `docker-compose` owns how to express them (dependency conditions, health-check keys, networks, volumes, secrets, profiles, resource keys, override precedence).

## 2. Network and trust topology

| Zone | May be reached from | Holds |
|---|---|---|
| Public edge | Internet, on 80/443 only | Proxy |
| Application | Edge proxy | Frontend, API |
| Data | Application services | Database, cache |
| Work | Application and broker | Workers, scheduler |
| Admin | Operator only, via SSH or private overlay | Dashboards, metrics, maintenance |

Design consequences:

- Use user-defined internal networks per trust level; never attach unrelated stacks to one default network.
- Avoid host networking as a convenience: it removes isolation and creates port conflicts.
- Bind admin and metrics to loopback or a private address, never the public listener.
- The proxy is the only component that may set forwarding headers, and only after stripping client-supplied ones.
- A private network changes reachability, not authentication. Each hop still authenticates.

`docker-compose` owns the network syntax; `reverse-proxy-security` owns header trust.

## 3. Data and credential ownership

- Each dataset has exactly one authoritative owner; derived copies (cache, search index) have an invalidation rule.
- Each volume has a documented owner, growth expectation, retention and backup method.
- Each service has its own database user or token, scoped to what it does. The API user is not the worker user.
- Credentials are delivered at runtime, rotated on a schedule, and have a documented break-glass path.
- Backup credentials are separate from production credentials, and the repository passphrase is stored away from the backup.

`docker-compose` covers secret delivery; `security-secrets` covers storage, rotation and leak response.

## 4. Readiness contract

State for each service: what proves it is alive, what proves it can serve, and what proves it finished starting. A probe that always returns success is worse than none; test it by breaking the dependency on purpose. Keep application timeouts and retries even when dependency ordering is correct. Field-level details are in `docker-compose`.

## 5. Edge proxy

The proxy owns TLS, host/path routing, header hygiene, timeouts, body limits and access logs. It is a trust boundary and a single point of failure on this host.

- Terminate TLS at the proxy; re-encrypt to the origin if the internal link is not trusted.
- Strip client-supplied `Forwarded`, `X-Forwarded-*` and `X-Real-IP`, then set them from the real peer.
- Treat only the proxy as a trusted source for real-IP handling.
- Set connect, read and send timeouts and a maximum body size; a long timeout hides a hanging upstream.
- Keep admin, metrics and status endpoints off the public listener.
- Log access with rotation; alert on certificate expiry and 5xx rate.
- Validate the configuration with the product's own command before reload, and keep the previous one for rollback.

## 6. Routing matrix

Write it before configuring:

| Host / path | Upstream | TLS | Auth | Notes |
|---|---|---|---|---|
| example.com/ | frontend | yes | public | Static/SSR |
| example.com/api/ | api | yes | app auth | Rate-limited |
| admin.example.com | admin | yes | SSO + MFA | Private or loopback upstream |
| /metrics | - | - | - | Never public; internal scrape only |

Every route has an owner and a reason. A route without auth or a purpose is a finding.

## 7. Startup and shutdown intent

Startup: data stores ready, migration complete, API and workers ready, then proxy. Shutdown reverses: stop new work at the proxy, drain the app, finish or requeue workers, stop the database last. A grace period the app ignores ends in SIGKILL and possible data loss. Express the order with `docker-compose`; verify it with a real restart.

## 8. Validation

- `docker compose config` for the merged model.
- The proxy's own validation command.
- A disposable start, health wait, representative request and graceful stop.
- A negative check: an unpublished port is unreachable from outside.
