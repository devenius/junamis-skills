# Access controls, limits and exposed surfaces

Load this when adding authentication, rate limits, body or header limits, or when auditing admin and status endpoints.

## Authentication at the proxy

| Mechanism | Good for | Limits |
|---|---|---|
| mTLS | Service-to-service, device identity, zero-trust ingress | Lifecycle cost; identity mapping needed |
| Basic auth | Small internal tools, staging gates | Password shared and reused; always over TLS |
| Forward auth | Central policy service (SSO, OPA, custom) | The auth service is now on the critical path; define fail-open or fail-closed |
| JWT validation | Stateless API gateway | Key rotation, algorithm confusion, claim validation |
| OIDC at the gateway | Human SSO for dashboards | Session handling and logout complexity |
| IP allowlist | Admin surfaces, partner ranges | Spoofable if trust is wrong; brittle with mobile users |

Rules:

- The proxy enforces a decision; the application still authorizes the action. Do not treat "authenticated at the edge" as "authorized for this resource".
- Validate JWT algorithms explicitly and reject `none`; validate issuer, audience and expiry.
- Forward auth must define what happens when the auth service is down. Failing open is a security decision that must be explicit.
- Never place credentials in URLs or logs.

### Authelia forward-auth example

Authelia 4.39.28 (2026-09-17) exposes different authorization endpoints per proxy: `/api/authz/auth-request` for nginx `auth_request`, `/api/authz/forward-auth` for Traefik `ForwardAuth`, and `/api/authz/ext-authz` for Envoy-style external authorization. The nginx shape:

```nginx
# Internal subrequest endpoint; never exposed to clients.
location = /internal/authelia/authz {
    internal;
    proxy_pass http://authelia:9091/api/authz/auth-request;
    proxy_set_header X-Original-Method $request_method;
    proxy_set_header X-Original-URL    $scheme://$host$request_uri;
    proxy_set_header X-Forwarded-For   $remote_addr;   # only after realip trust is correct
    proxy_set_header Content-Length   "";
    proxy_pass_request_body off;
}

location / {
    auth_request /internal/authelia/authz;
    auth_request_set $user   $upstream_http_remote_user;
    auth_request_set $groups $upstream_http_remote_groups;
    proxy_set_header Remote-User   $user;
    proxy_set_header Remote-Groups $groups;
    proxy_pass http://app;
}
```

Rules for this pattern:

- `X-Forwarded-For $remote_addr` is correct only when `$remote_addr` already reflects the real client through a narrow `set_real_ip_from`. Otherwise it forwards the proxy's own address.
- `Remote-User` and `Remote-Groups` are identity headers. Overwrite any client-supplied value (the `proxy_set_header` above does), and make the origin unreachable except through this proxy.
- Authelia must be served over HTTPS in production, and protected apps use HTTPS too because the flow depends on cookies.
- `auth_request` fails closed when Authelia is unavailable. Decide and document whether a temporary bypass exists; do not add one silently.
- To redirect unauthenticated users to the portal, capture the upstream `Location` with `auth_request_set $redirection_url $upstream_http_location;` and map it with `error_page 401 =302 $redirection_url;`.

## Rate limiting

nginx `limit_req` implements a leaky bucket:

```
limit_req_zone $binary_remote_addr zone=perip:10m rate=10r/s;
location /login/ {
    limit_req zone=perip burst=5 nodelay;
    limit_req_status 429;
}
```

- The key determines who shares a bucket. `$binary_remote_addr` is compact; behind a CDN it is the CDN unless realip/trusted proxies are correct.
- `burst` allows short spikes; `nodelay` serves them immediately instead of delaying.
- The zone size limits how many keys are tracked; when full, the least recently used state is evicted.
- Default rejection status is 503; set 429 with `Retry-After` where clients honor it.
- The shared-memory zone and the rate are capacity decisions, not arbitrary numbers.

Caddy and Traefik offer rate-limit middleware/modules; confirm what ships in the installed build.

Apply limits per route class: strict on login, password reset and expensive endpoints; generous on static assets. A global per-IP limit can punish NATed users and still miss distributed abuse. Combine with authentication and upstream timeouts.

## Connection and concurrency limits

- `limit_conn` (nginx) caps simultaneous connections per key.
- `max_conns` on an upstream server caps connections to a backend.
- In-flight request limits (Traefik `InFlightReq`) protect slow backends.
- Queue limits and timeouts prevent unbounded waiting.

These protect availability; they do not authenticate.

## Request size limits

| Limit | nginx | Notes |
|---|---|---|
| Body size | `client_max_body_size` | Default is 1m in nginx. Match the application's limit; allow upload routes explicitly. |
| Header buffer | `large_client_header_buffers` | Oversized headers are a memory and smuggling surface. |
| Buffer sizes | `client_body_buffer_size`, `client_header_buffer_size` | Too small spills to disk. |
| Timeouts | `client_body_timeout`, `client_header_timeout`, `send_timeout` | Slowloris resistance. |

Chunked transfer and `Content-Encoding` can bypass a naive body-size expectation. Enforce at both proxy and application, and limit decompressed size.

## Admin and status surfaces

| Surface | Typical exposure | Control |
|---|---|---|
| nginx `stub_status` | Connection counters | Restrict to loopback/management; it reveals load, not secrets, but still aids reconnaissance. |
| nginx commercial API | Dynamic upstream/config changes | Auth, network isolation, audit. |
| Caddy admin API | Full config read/write, default `localhost:2019` | Keep on loopback; it is effectively root for the proxy. |
| Traefik API/dashboard | Routers, services, middleware, sometimes secrets | Disable, or protect with auth and a management network. |
| Metrics (Prometheus) | Traffic, upstream, certificate data | Scrape from a monitoring network; do not publish. |
| Health endpoints | Liveness and readiness | Minimal information; no version or topology leakage. |
| Debug/profiling (pprof) | Heap, goroutine, CPU | Disabled in production or tightly gated. |

nginx example:

```
server {
    listen 127.0.0.1:8081;
    location = /basic_status { stub_status; allow 127.0.0.1; deny all; }
}
```

Verify from an external host that the port is closed, not just that the config says `deny`.

## Header hygiene

Response headers:

- Remove or normalize `Server`, `X-Powered-By`, `X-AspNet-Version` and similar version leaks where practical.
- Set `Strict-Transport-Security` after the HSTS rollout decision.
- Set `X-Content-Type-Options: nosniff`, a `Referrer-Policy`, and a frame policy (`frame-ancestors` CSP or `X-Frame-Options`).
- Do not overwrite application security headers (CSP, CORS) with a weaker proxy default. Know which layer owns each header.

Request headers:

- Strip hop-by-hop headers that should not cross a proxy (`Connection`, `Keep-Alive`, `Proxy-*`, `TE`, `Trailer`, `Transfer-Encoding`, `Upgrade` except where the upgrade is intended).
- Reject duplicate `Content-Length`, conflicting `Content-Length` and `Transfer-Encoding`, and whitespace/obs-fuscation variants.

## Request smuggling defenses

Smuggling arises when two adjacent HTTP parsers disagree about where a request ends.

Primary defenses:

1. Keep proxy and origin on supported, compatible versions; many CVEs are framing bugs.
2. Normalize at the edge: one framing rule, reject ambiguous messages.
3. Do not forward both `Content-Length` and `Transfer-Encoding`.
4. Prefer HTTP/2 end to end or a proxy that correctly translates HTTP/2 to HTTP/1.1 without reusing ambiguous headers.
5. Isolate backends that accept different parsers behind their own proxy.
6. Test with a raw client that sends ambiguous framing, in a lab only.

See RFC 9112 for message body length rules.

## Checklist

- Auth mechanism, policy source and failure behavior are documented.
- Rate limits are keyed on a trustworthy identity and tuned to measured traffic.
- Body, header and timeout limits are explicit and tested at both layers.
- Every admin/status/metrics surface is bound and access-controlled, verified from outside.
- Response header ownership is clear; no weaker proxy value overrides the app.
- Ambiguous framing is rejected and versions are compatible.
- Deny and allow paths both have evidence.
