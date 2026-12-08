# Upstreams, health checks and load balancing

Load this when you are sizing a backend pool, choosing a balancing method, or an upstream is being marked down incorrectly.

## Pool design

An upstream pool is a set of backends that are interchangeable for a class of request. Group by capability, not by convenience.

- Define what makes a member eligible: same API version, same session store, same data access.
- Decide whether a member can be drained. Removal should be a deliberate operation, not a crash.
- Record the maximum connections and the expected concurrency per member.
- Keep a backup or failover set only if you have tested that it can carry the load.

## Health signals

| Type | How it works | Strength | Weakness |
|---|---|---|---|
| Passive | Real requests fail; the member is marked down for a period | No extra traffic; reflects real behavior | Detects failure only after users are affected |
| Active | Periodic probe to a health endpoint | Detects failure before traffic | Probe can disagree with the real service; extra load |
| Connection-level | Connect error or timeout | Simple | Misses an app that accepts but fails |
| Application-level | Health endpoint checks dependencies | Catches partial failure | Can cascade: all members unhealthy because one dependency is down |

Product notes, version-dependent:

- nginx OSS: `max_fails` and `fail_timeout` provide passive marking. The `health_check` directive for periodic active checks is documented as part of the commercial subscription; do not assume it exists in OSS.
- Caddy: active checks require `health_uri` or `health_port`; passive checks require `fail_duration`. `health_status` and `health_body` let the probe match the app.
- Traefik: health checks are configured on the service and depend on the provider; confirm options for the installed version.

Good health endpoints are cheap, dependency-aware and distinguishable from the public route. A probe that returns 200 while the database is down is worse than no probe.

## Balancing methods

| Method | Use when | Watch out |
|---|---|---|
| Round robin | Stateless, homogeneous backends | Ignores in-flight load and slow members |
| Weighted round robin | Heterogeneous capacity | Weights drift from reality after resizing |
| Least connections | Requests have uneven duration | Connection count is not request cost for keepalive or multiplexed protocols |
| Least response time | Latency matters and is measurable | Can oscillate; depends on a good sample |
| Random / power of two | Large pools, simple and robust | Less predictable than least-conn |
| IP hash | Session affinity without cookies | Clients behind one NAT share a backend; changing the pool remaps users |
| Hash on cookie/header/URI | Cache locality or explicit stickiness | A missing key needs a defined fallback |
| Cookie sticky | Stateful apps that cannot share state | Cookie security, expiry and behavior when a member leaves |

Caddy's default policy is `random`; nginx defaults to weighted round robin; Traefik configures balancing on the service. Confirm the default in the installed version rather than assuming.

## Retries and failover

- Retry only when the request is idempotent or the application can tolerate duplicates. A retried POST can double-charge.
- Bound retries by count and by time; unbounded retries amplify an outage.
- Distinguish connect failures (safe to retry elsewhere) from response failures after the request was sent (not always safe).
- Use `proxy_next_upstream` (nginx) or `lb_retries`/`lb_try_duration` (Caddy) deliberately and record the policy.
- A retry that hits the same broken member is wasted; ensure the balancer excludes it.

## Keepalive

Upstream keepalive reduces TCP and TLS handshakes but must fit the upstream's idle timeout. If the proxy holds a connection longer than the server does, the next request gets a reset. Align keepalive timeouts on both sides and enable HTTP/1.1 or HTTP/2 to the upstream where the product requires it.

## Session affinity

Ask first whether the app can share session state. If it can, affinity is unnecessary complexity. If it cannot:

- Prefer a signed cookie over IP hashing.
- Define what happens when the pinned member is removed: re-pin, fail, or drain connections slowly.
- Test a rolling deploy with a live session.

## Capacity and failure behavior

- Size for the loss of one member: can the rest carry peak?
- Decide whether the pool fails open (serve degraded), closed (reject), or queues.
- Watch the connection queue and upstream response time, not only the error rate.
- Record the behavior when every member is down: error page, stale cache, or last-resort backend.

## Verification

- Fail one member in a test environment and observe marking, recovery and user impact.
- Remove a member during a live session and observe affinity behavior.
- Compare per-member request counts to confirm the balancing method.
- Check the health endpoint from the proxy's network position, with the same `Host` and TLS the real service uses.
