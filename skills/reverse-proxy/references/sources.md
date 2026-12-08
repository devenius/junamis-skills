# Reverse-proxy sources and version notes

## When to load this reference

Load this when you need to anchor a claim to a document, check a version, or record what was actually reviewed. Version-dependent claims belong here; do not quote a default without confirming it for the installed release.

## Version anchors

Checked 2026-12-08. Treat these as discovery targets, not as the version installed in the project.

| Product | Latest known at check | Notes |
|---|---|---|
| nginx | Stable 1.30.8, mainline 1.31.10 (announced 2026-11-23) | Stable branches have an even minor number. Defaults changed recently, for example `proxy_http_version` defaults to 1.1 since 1.29.7. |
| Caddy | 2.11.9 (2026-11-05) | The 2.11 line is current. Caddyfile behavior and directives are versioned with the release. |
| Traefik Proxy | 3.8.1 (2026-12-07) | v3 rule syntax is the default; v2 syntax is deprecated. |

Always run the product's own version command (`nginx -v`, `caddy version`, `traefik version`) before relying on a directive or default.

## Source map

| Source | Supports | Edition, date and status | Notes |
|---|---|---|---|
| nginx documentation | Directive syntax, defaults, modules | Living docs; checked 2026-12-08 | https://nginx.org/en/docs/ |
| `ngx_http_proxy_module` | `proxy_pass`, `proxy_set_header`, buffering, caching, timeouts | Living docs | https://nginx.org/en/docs/http/ngx_http_proxy_module.html |
| `ngx_http_upstream_module` | Upstream groups, balancing, passive health, keepalive | Living docs | https://nginx.org/en/docs/http/ngx_http_upstream_module.html |
| `ngx_http_realip_module` | `set_real_ip_from`, `real_ip_header`, `real_ip_recursive` | Living docs | https://nginx.org/en/docs/http/ngx_http_realip_module.html |
| `ngx_http_ssl_module` | TLS directives | Living docs | https://nginx.org/en/docs/http/ngx_http_ssl_module.html |
| `ngx_http_stub_status_module` | Status surface | Living docs | https://nginx.org/en/docs/http/ngx_http_stub_status_module.html |
| Caddy documentation | `reverse_proxy`, automatic HTTPS, command line | Living docs; checked 2026-12-08 | https://caddyserver.com/docs/ |
| Caddy `reverse_proxy` | Upstreams, LB policies, health checks, streaming, header handling | Living docs | https://caddyserver.com/docs/caddyfile/directives/reverse_proxy |
| Caddy command line | `caddy validate`, `caddy reload`, `caddy adapt` | Living docs | https://caddyserver.com/docs/command-line |
| Traefik documentation | Routers, rules, middlewares, entry points, TLS | Living docs; checked 2026-12-08 | https://doc.traefik.io/traefik/ |
| Traefik rules and priority | Matchers and default priority | Living docs | https://doc.traefik.io/traefik/reference/routing-configuration/http/routing/rules-and-priority/ |
| Traefik middlewares | Headers, rate limit, auth, path modifiers | Living docs | https://doc.traefik.io/traefik/reference/routing-configuration/http/middlewares/overview/ |
| RFC 7239 | `Forwarded` header semantics and security | June 2014, Standards Track | https://www.rfc-editor.org/rfc/rfc7239 |
| RFC 9110 / RFC 9112 | HTTP semantics and HTTP/1.1 framing | June 2022, Internet Standard | Framing disagreements are the root of smuggling. |
| OWASP ASVS 5.0.0 | Verification requirements for transport and proxy configuration | Published 2025 | https://asvs.owasp.org/ |
| OWASP Top 10:2021 | Risk framing | 2021 edition | https://owasp.org/Top10/ |
| OWASP Cheat Sheet Series | TLS, headers, proxy hardening | Living | https://cheatsheetseries.owasp.org/ |

## Citation guidance

- For a directive, cite the product, the module or directive page, the installed version, and the date checked.
- For protocol behavior, cite the RFC number and date. Do not describe a draft as a standard.
- For a security control, cite ASVS or the OWASP sheet and the requirement, then say how it was verified here.
- For internal evidence, give host, route, request, response and time. Redact credentials and tokens.

Never cite a source you did not open. A search snippet or a blog summary is not the product documentation.

## Edition-dependent claims

Re-check these before repeating them:

- nginx defaults that changed between stable branches, especially proxy HTTP version, keepalive, and upstream behavior.
- Caddy directive options and Caddyfile adaptation warnings.
- Traefik v2 versus v3 rule syntax and middleware names.
- TLS defaults and supported protocol versions in each product release.
- OWASP ASVS edition and requirement identifiers.
- RFC errata affecting header parsing.

## Retrieval log for this revision

| Date | Check | Result |
|---|---|---|
| 2026-12-08 | nginx documentation | Opened proxy, upstream, realip, ssl, stub_status and limit_req module pages. |
| 2026-12-08 | Caddy documentation | Opened `reverse_proxy` and command-line pages. |
| 2026-12-08 | Traefik documentation | Opened rules/priority and middleware overview pages. |
| 2026-12-08 | RFC 7239 | Opened full text. |
| 2026-12-08 | Version sources | nginx 1.30.8 / 1.31.10, Caddy 2.11.9, Traefik 3.8.1 per release trackers and vendor news. |

This records what was checked, not a claim that every page was read in full. Re-verify before quoting in a deliverable.

## Sources

- nginx, https://nginx.org/en/docs/ and https://nginx.org/2026.html — checked 2026-12-08.
- Caddy, https://caddyserver.com/docs/ and https://caddyserver.com/docs/caddyfile/directives/reverse_proxy — checked 2026-12-08.
- Traefik, https://doc.traefik.io/traefik/ and https://doc.traefik.io/traefik/deprecation/releases/ — checked 2026-12-08.
- IETF, RFC 7239, https://www.rfc-editor.org/rfc/rfc7239 — June 2014.
- IETF, RFC 9110 and RFC 9112, https://www.rfc-editor.org/rfc/rfc9110 and https://www.rfc-editor.org/rfc/rfc9112 — June 2022.
- OWASP, https://owasp.org/Top10/ and https://owasp.org/www-project-application-security-verification-standard/ — checked 2026-12-08.
