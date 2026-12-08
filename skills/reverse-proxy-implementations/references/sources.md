# Implementation sources and version notes

## When to load this reference

Load this when you need an exact URL, a version caveat for a directive or validation command, or the record of what was checked.

## Version anchors

Checked 2026-12-08. Discovery targets only; run the product's own version command.

| Product | Latest known at check | Implementation notes |
|---|---|---|
| nginx | Stable 1.30.8, mainline 1.31.10 (2026-11-23) | HTTP/2 enablement and proxy HTTP-version defaults changed in recent branches. Modules may be absent from a package. |
| Caddy | 2.11.9 (2026-11-05) | Caddyfile options and `reverse_proxy` sub-directives are versioned with the release. |
| Traefik Proxy | 3.8.1 (2026-12-07) | v3 rule syntax is the default; static and dynamic configuration are separate lifecycles. |

## Source map

| Source | Supports | Edition/date | Notes |
|---|---|---|---|
| nginx documentation | Modules and directives | Living | https://nginx.org/en/docs/ |
| nginx `ngx_http_proxy_module` | `proxy_pass`, headers, buffering, cache, timeouts | Living | https://nginx.org/en/docs/http/ngx_http_proxy_module.html |
| nginx `ngx_http_upstream_module` | Pools, balancing, health parameters, keepalive | Living | https://nginx.org/en/docs/http/ngx_http_upstream_module.html |
| nginx `ngx_http_ssl_module` | TLS directives | Living | https://nginx.org/en/docs/http/ngx_http_ssl_module.html |
| Caddy command line | `validate`, `adapt`, `reload`, `fmt`, `run` | Living | https://caddyserver.com/docs/command-line |
| Caddy `reverse_proxy` | Proxy options, lb, health, streaming, headers | Living | https://caddyserver.com/docs/caddyfile/directives/reverse_proxy |
| Traefik rules and priority | Router rule syntax | Living | https://doc.traefik.io/traefik/reference/routing-configuration/http/routing/rules-and-priority/ |
| Traefik middlewares | Headers, rate limit, auth, path modifiers | Living | https://doc.traefik.io/traefik/reference/routing-configuration/http/middlewares/overview/ |
| Traefik entry points | forwardedHeaders and listener options | Living | https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/ |
| Traefik releases | Supported versions | Living | https://doc.traefik.io/traefik/deprecation/releases/ |
| RFC 9110 / RFC 9112 | HTTP semantics and framing | June 2022 | https://www.rfc-editor.org/rfc/rfc9110, https://www.rfc-editor.org/rfc/rfc9112 |
| RFC 7239 | Forwarded header | June 2014 | https://www.rfc-editor.org/rfc/rfc7239 |

## Version-dependent claims

- nginx: `http2` directive versus `listen ... http2`; `proxy_http_version` default; upstream keepalive default; availability of `stub_status` and `realip` modules in a given package; commercial versus OSS features.
- Caddy: `reverse_proxy` option names; whether WebSocket connections close on reload and how `stream_close_delay` behaves; admin API default address.
- Traefik: v2 versus v3 rule syntax; middleware field names; provider behavior; absence of an official config-check command.
- Any default timeout, buffer size or limit quoted from memory rather than the installed version's docs.

## Retrieval log for this revision

| Date | Check | Result |
|---|---|---|
| 2026-12-08 | nginx proxy, upstream, ssl, realip, limit_req, stub_status | Opened; recorded directives and defaults, including the commercial note for active health checks. |
| 2026-12-08 | Caddy command line and `reverse_proxy` | Opened; recorded `validate`/`reload`/`adapt` semantics and proxy options. |
| 2026-12-08 | Traefik rules/priority and middlewares | Opened; recorded rule syntax and middleware families. |
| 2026-12-08 | Version sources | nginx 1.30.8 / 1.31.10, Caddy 2.11.9, Traefik 3.8.1. |

This records what was checked, not that every page was read in full. Config snippets in the references are illustrative patterns, not tested deployments: validate them against the installed version before use.

## Sources

- nginx, https://nginx.org/en/docs/ and https://nginx.org/2026.html.
- Caddy, https://caddyserver.com/docs/ and https://caddyserver.com/docs/caddyfile/directives/reverse_proxy.
- Traefik, https://doc.traefik.io/traefik/ and https://doc.traefik.io/traefik/deprecation/releases/.
- IETF, RFC 9110, RFC 9112 and RFC 7239, https://www.rfc-editor.org/.
