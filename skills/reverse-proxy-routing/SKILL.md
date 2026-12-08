---
name: reverse-proxy-routing
description: "Design and review reverse-proxy routing: host and path matching order, rewrites and trailing-slash semantics, upstream pools, passive and active health checks, load-balancing algorithms, response caching, compression, WebSocket upgrades, streaming and timeout budgets. Use when a request reaches the wrong backend, an upstream pool behaves unevenly, or a long-lived or streamed response stalls."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: reverse-proxy
  category: infrastructure-devops
  kind: capability
---

# Reverse-proxy routing, upstreams and traffic behavior

## Purpose and activation

Routing is the decision "which upstream gets this request, and how is it transformed on the way". The outcome of this skill is a route table you can explain: match order, rewrite result, upstream set, health policy, balancing method, cache policy, and the timeout budget for each class of request.

Activate when:

- Requests reach the wrong service, or a route works for one host or path and fails for another.
- You are adding upstreams, health checks or a balancing algorithm.
- A rewrite changes the path the backend sees, or a redirect points at the wrong place.
- You need caching or compression at the proxy and must decide what is safe to cache.
- WebSocket, server-sent events, gRPC or large uploads fail or stall through the proxy.
- Timeouts produce 504s, or a slow upstream takes down the whole route.

## When not to use

- **TLS, ACME, forwarded-header trust, auth, rate limits, request limits, mTLS or admin surfaces.** Use `reverse-proxy-security`.
- **Writing or validating the nginx, Caddy or Traefik file itself.** Use `reverse-proxy-implementations`; this skill decides the behavior, that one proves the syntax.
- **Whether a proxy belongs here at all, or TLS termination model.** Use `reverse-proxy`.
- **DNS, TCP reachability or packet loss.** Use `networking` or `networking-diagnostics`.
- **Application-level routing, feature flags or tenant resolution inside the app.** Use the application's own skill or `authentication-authorization` for identity-based decisions.
- **Cache design for application data.** Use `database` or the application caching guidance; a proxy cache is an edge concern with different invalidation semantics.

## Project discovery

| Area | What to find |
|---|---|
| Product and version | nginx, Caddy, Traefik; exact version. Matching order, default balancing and directive availability differ by version. |
| Route inventory | Hosts, paths, methods, headers, priorities, default route, catch-all behavior. |
| Backends | Addresses, protocol, health endpoint, expected status, connection limits, keepalive support. |
| Rewrites | What path and query the backend expects versus what the client sends. Trailing-slash behavior is a common defect. |
| Session needs | Sticky sessions required? Cookie or IP based? What breaks if a request lands elsewhere? |
| Content | Static, dynamic, API, WebSocket, SSE, gRPC, file upload/download. Each has different buffering and timeout needs. |
| Cache safety | Is the response private, authenticated, tenant-specific, or dependent on a header? Is there a `Vary`? |
| Load and latency | Request rate, payload sizes, upstream latency distribution, long-lived connection count. |
| Failure policy | Retry or not, idempotency, circuit breaking, queueing, fail-open or fail-closed. |
| Evidence | Access and error logs, upstream status, metrics, a test environment. |

## Workflow

1. **Write the route table before touching config.** One row per route: matcher, priority, rewrite, upstream pool, cache, timeout class. Include the default route and what an unmatched request gets.
2. **Fix match order.** Explicitly decide precedence between exact, prefix and regex or wildcard rules. Overlapping rules are the most common routing bug. See `references/routing.md`.
3. **Define the rewrite contract.** For each route, state the exact path and query the backend receives for a representative request. Test the boundary cases: no trailing slash, trailing slash, encoded characters, query strings, and a path that shares a prefix with another route.
4. **Build upstream pools.** Group backends by capability, not by convenience. A pool needs at least one health signal and a defined behavior when all members are down. See `references/upstreams.md`.
5. **Choose health checking.** Prefer passive checks (real traffic) for simple deployments and active checks where you can afford the extra requests. Know whether your edition supports active checks; nginx OSS has passive `max_fails`/`fail_timeout`, while periodic active `health_check` is a commercial feature in the upstream documentation.
6. **Choose balancing deliberately.** Round-robin for homogeneous stateless backends; least-connections for uneven request cost; hashing or sticky cookies only when session state requires it, and record what happens when a member leaves.
7. **Decide caching and compression.** Cache only responses that are safe to share. Never cache authenticated or `Set-Cookie` responses by accident. Compression interacts with streaming and range requests.
8. **Set a timeout budget.** Connect, send, read and idle timeouts must be consistent with the upstream's own budget and the client's patience. The shortest timeout wins. Define separate classes for normal API calls, uploads, streaming and WebSocket.
9. **Handle upgrades and streaming.** WebSocket needs `Upgrade`/`Connection` forwarded, HTTP/1.1 to the upstream where required, response buffering off, and an idle timeout longer than the longest expected quiet period. SSE and gRPC streaming need buffering and compression off.
10. **Validate and stage.** Run the product's config check, then test each route in a non-production environment with the real `Host` and path. Compare backend logs with what the route table predicts.
11. **Observe.** Log upstream address, status, latency and cache status. Alert on 5xx rate, upstream health changes and latency. Record rollback.

## Correctness, security and operations

**Correctness**

- Matching order is explicit and tested with overlapping routes. A catch-all that shadows a specific route is a defect.
- Rewrite behavior is verified against the backend's expectation, not inferred from the config text.
- Upstream names resolve to the intended addresses; stale DNS or a service name pointing at the wrong namespace is a routing bug.
- Retries apply only to idempotent requests unless you deliberately accept duplicate side effects.
- The balancing method and session affinity are consistent with how the application stores state.

**Security**

- Routing must not expose an internal service by a wildcard or default route.
- Cache keys must include the host, path, query and any header that changes the response (for example `Authorization` or a tenant header). Otherwise one user's response is served to another.
- Do not forward hop-by-hop or client-controlled headers blindly; `reverse-proxy-security` owns the header policy.
- Health and status endpoints should not reveal backend topology to untrusted clients.
- Path normalization and encoded-character handling must agree between proxy and backend to avoid bypassing a route-based allowlist.

**Performance**

- Buffering trades memory and disk for client speed; it changes time-to-first-byte and can hide a slow backend. Tune per route.
- Compression costs CPU and can delay small responses; do not compress already-compressed or streaming content.
- Keepalive to upstreams reduces connection churn but must match the upstream's idle timeout.
- Cache hit ratio is meaningless without a correct key and a safe invalidation story.

**Operations**

- Routes are configuration: review them, version them, and test them. A one-line matcher change can expose a service.
- Change one route class at a time and keep the previous config.
- Watch the error log during rollout; 502/504 spikes usually identify the bad route quickly.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Overlapping matchers | Some paths go to the wrong backend | Enumerate rules by priority, add an explicit test for the overlap, and simplify to one owner per path. |
| Trailing-slash rewrite | Backend sees a doubled or missing prefix | Write the expected path for both slash variants and adjust the rewrite contract. |
| Sticky sessions after a member leaves | Users logged out or carts lost | Decide whether the cookie is re-pinned or the session store is shared; do not silently break affinity. |
| Health check marks everything down | 502 even though backends respond | Check the health path, expected status, host header and source address; ensure the probe matches the real service. |
| Active checks unsupported in edition | Directive rejected or ignored | Use passive checks or the supported edition; do not assume a commercial directive exists in OSS. |
| Cache poisoning | One tenant sees another's data | Purge the cache, fix the key and `Vary`, and disable caching until verified. |
| Cache stampede | Origin overload after expiry | Add request coalescing or lock, jitter, or stale-while-revalidate where supported. |
| WebSocket drops | 101 then close after N seconds | Raise idle/read timeout, disable buffering, check proxy protocol version. |
| Streaming buffered | Response arrives all at once | Disable response buffering and compression for that route; tune flush interval. |
| Timeout too short | 504 under normal slow calls | Measure the upstream, set a budget, and distinguish slow from stuck. |
| Retry storm | Backend worsens under retries | Bound retries, add backoff and a circuit breaker, restrict to idempotent methods. |
| Uneven balancing | One backend saturated | Check weights, connection reuse, least-conn semantics and health state. |

When blocked, report which route or pool could not be tested, what evidence is missing, and what access would unblock it. Do not claim a route works because the config parses.

## Verification and completion criteria

- A route table exists with matcher, priority, rewrite, pool, cache and timeout per row.
- Overlapping routes have an explicit precedence test.
- For each route class, a real request was sent with the expected `Host` and path, and the backend log shows the expected path and client identity.
- Upstream health behavior was observed by failing a member in a test environment, or is marked unverified.
- Balancing and session behavior is stated, including what happens when a member is removed.
- Cache safety is proven: an authenticated or per-tenant response is not served across identities.
- WebSocket and streaming routes were tested with a long-lived connection, or marked unverified.
- Timeout values are justified against measured upstream latency.
- Rollback is recorded and logs/metrics cover upstream status and latency.

## Related first-party skills

- `reverse-proxy` — family framing, request-path model, TLS termination and trust boundaries.
- `reverse-proxy-security` — the security half of the same configuration: headers, auth, limits, mTLS.
- `reverse-proxy-implementations` — concrete nginx, Caddy and Traefik syntax plus validation and reload.
- `networking`, `networking-protocols`, `networking-diagnostics` — DNS, TCP, TLS and reachability beneath routing.
- `linux` — host sockets, processes and logs.
- `observability` — metrics and logs for upstream health and latency.
- `reliability` — retries, circuit breaking and failure isolation when the backend is degraded.
- `security-web-security` and `authentication-authorization` — cache-key privacy and application identity policy.

If a named skill is unavailable, apply this skill's method and record the gap.

## External recommendations

None. Routing behavior is specific to the product and version in front of you, and a generic external skill could encode another version's matching order or defaults. The first-party fallback is this skill, the family entry point and `reverse-proxy-implementations`, with vendor documentation as the authority for the installed release.

## Sources

Checked 2026-12-08. Confirm the installed version before quoting a default.

- nginx, `ngx_http_proxy_module`: https://nginx.org/en/docs/http/ngx_http_proxy_module.html
- nginx, `ngx_http_upstream_module`: https://nginx.org/en/docs/http/ngx_http_upstream_module.html
- nginx, `ngx_http_limit_req_module` (request rate context): https://nginx.org/en/docs/http/ngx_http_limit_req_module.html
- Caddy, `reverse_proxy` directive: https://caddyserver.com/docs/caddyfile/directives/reverse_proxy
- Traefik, rules and priority: https://doc.traefik.io/traefik/reference/routing-configuration/http/routing/rules-and-priority/
- Traefik, HTTP middlewares: https://doc.traefik.io/traefik/reference/routing-configuration/http/middlewares/overview/
- IETF RFC 9110, *HTTP Semantics* (June 2022): https://www.rfc-editor.org/rfc/rfc9110
- nginx stable 1.30.8 / mainline 1.31.10 (2026-11-23), Caddy 2.11.9 (2026-11-05), Traefik 3.8.1 (2026-12-07) per vendor release pages and trackers.

## Reference map

| File | Load when |
|---|---|
| [Routing rules](references/routing.md) | You need match order, rewrite semantics, redirects and overlap handling. |
| [Upstreams and health](references/upstreams.md) | You are designing pools, health checks, balancing or session affinity. |
| [Caching, compression and streaming](references/caching-and-streaming.md) | You must decide what is safe to cache or compress, or a long-lived response stalls. |
| [Failure modes](references/failure-modes.md) | A route is misdirected, uneven, cached incorrectly or timing out. |
| [Sources](references/sources.md) | You need exact URLs, versions and what was checked. |
