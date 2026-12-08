# Routing sources and version notes

## When to load this reference

Load this when you need an exact URL, a version note, or the record of what was checked while writing the routing guidance.

## Version anchors

Checked 2026-12-08. Discovery targets only; confirm the installed version.

| Product | Latest known at check | Routing-relevant notes |
|---|---|---|
| nginx | Stable 1.30.8, mainline 1.31.10 (2026-11-23) | `proxy_http_version` defaults to 1.1 since 1.29.7; upstream keepalive is on by default since 1.29.7. Older branches behave differently. |
| Caddy | 2.11.9 (2026-11-05) | `reverse_proxy` options and Caddyfile adaptation are versioned. |
| Traefik Proxy | 3.8.1 (2026-12-07) | v3 rule syntax is the default; v2 syntax is deprecated. |

## Source map

| Source | Supports | Edition/date | Notes |
|---|---|---|---|
| nginx `ngx_http_upstream_module` | Pools, balancing, passive health, keepalive, sticky | Living docs | https://nginx.org/en/docs/http/ngx_http_upstream_module.html |
| nginx `ngx_http_proxy_module` | `proxy_pass`, rewrites, buffering, caching, timeouts | Living docs | https://nginx.org/en/docs/http/ngx_http_proxy_module.html |
| nginx `ngx_http_limit_req_module` | Rate-limit context (owned by security) | Living docs | https://nginx.org/en/docs/http/ngx_http_limit_req_module.html |
| Caddy `reverse_proxy` | Upstreams, LB policies, health checks, streaming, headers | Living docs | https://caddyserver.com/docs/caddyfile/directives/reverse_proxy |
| Traefik rules and priority | Host/path/header matchers, default priority | Living docs | https://doc.traefik.io/traefik/reference/routing-configuration/http/routing/rules-and-priority/ |
| Traefik middlewares | Path modifiers, compress, retry, buffering | Living docs | https://doc.traefik.io/traefik/reference/routing-configuration/http/middlewares/overview/ |
| RFC 9110 | HTTP semantics and caching vocabulary | June 2022 | https://www.rfc-editor.org/rfc/rfc9110 |
| RFC 9111 | HTTP caching | June 2022 | https://www.rfc-editor.org/rfc/rfc9111 |
| RFC 6455 | WebSocket protocol | December 2011 | https://www.rfc-editor.org/rfc/rfc6455 |

## Claims that depend on the installed version

- Default balancing method.
- Default proxy HTTP version and upstream keepalive.
- Whether active health checks are available in the installed edition.
- Location/server-name precedence details (nginx), directive ordering (Caddy), rule syntax (Traefik).
- Whether WebSocket connections are closed on reload, and whether a close delay exists.

## Retrieval log for this revision

| Date | Check | Result |
|---|---|---|
| 2026-12-08 | nginx upstream, proxy and limit_req pages | Opened; recorded defaults and the commercial note for active `health_check`. |
| 2026-12-08 | Caddy `reverse_proxy` | Opened; recorded upstream, LB, health, streaming and header behavior. |
| 2026-12-08 | Traefik rules/priority and middleware overview | Opened; recorded default priority by rule length and middleware families. |
| 2026-12-08 | Version sources | nginx 1.30.8 / 1.31.10, Caddy 2.11.9, Traefik 3.8.1 per vendor pages and trackers. |

This records what was checked, not that every page was read in full. Re-verify before quoting.

## Sources

- nginx documentation, https://nginx.org/en/docs/ and https://nginx.org/2026.html.
- Caddy documentation, https://caddyserver.com/docs/ and https://caddyserver.com/docs/caddyfile/directives/reverse_proxy.
- Traefik documentation, https://doc.traefik.io/traefik/.
- IETF, RFC 9110, RFC 9111 and RFC 6455, https://www.rfc-editor.org/.
