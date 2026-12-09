# Security sources and version notes

## When to load this reference

Load this when you need an exact URL, a version caveat, or the record of what was reviewed while writing the security guidance.

## Version anchors

Checked 2026-12-08; Authelia, CrowdSec and Fail2ban anchors checked 2026-12-09. Discovery targets only.

| Product | Latest known at check | Security-relevant note |
|---|---|---|
| nginx | Stable 1.30.8, mainline 1.31.10 (2026-11-23) | Defaults such as `ssl_protocols` and `proxy_http_version` are version-dependent; security releases are frequent. |
| Caddy | 2.11.9 (2026-11-05) | Automatic HTTPS is on by default for hostnames; admin API defaults to loopback. |
| Traefik Proxy | 3.8.1 (2026-12-07) | `forwardedHeaders.insecure` is documented as test-only; v3 rule syntax is default. |
| Authelia | 4.39.28 (2026-09-17) | HTTPS is mandatory; `X-Forwarded-*` must come only from trusted proxies. |
| CrowdSec | 1.8.3 (2026-12-07) | Proxy log parsers and firewall bouncer consume the trusted client address. |
| Fail2ban | 1.1.1 (2026-08-15) | Filter regexes run over the proxy log line. |

## Source map

| Source | Supports | Edition/date | Notes |
|---|---|---|---|
| nginx `ngx_http_ssl_module` | TLS directives and defaults | Living docs | https://nginx.org/en/docs/http/ngx_http_ssl_module.html |
| nginx `ngx_http_realip_module` | Trusted peers, header choice, recursion | Living docs | Not built by default. https://nginx.org/en/docs/http/ngx_http_realip_module.html |
| nginx `ngx_http_limit_req_module` | Leaky-bucket rate limiting | Living docs | https://nginx.org/en/docs/http/ngx_http_limit_req_module.html |
| nginx `ngx_http_stub_status_module` | Status surface | Living docs | https://nginx.org/en/docs/http/ngx_http_stub_status_module.html |
| Caddy `reverse_proxy` | Default forwarded-header handling, `trusted_proxies` | Living docs | https://caddyserver.com/docs/caddyfile/directives/reverse_proxy |
| Traefik entry points | `forwardedHeaders.trustedIPs`, `insecure`, `notAppendXForwardedFor` | Living docs | https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/ |
| Traefik middleware overview | Headers, rate limit, IP allowlist, auth, buffering | Living docs | https://doc.traefik.io/traefik/reference/routing-configuration/http/middlewares/overview/ |
| RFC 7239 | `Forwarded` semantics and privacy/security | June 2014 | https://www.rfc-editor.org/rfc/rfc7239 |
| RFC 9110 | HTTP semantics | June 2022 | https://www.rfc-editor.org/rfc/rfc9110 |
| RFC 9112 | HTTP/1.1 message framing, body length | June 2022 | Root of smuggling disagreements. https://www.rfc-editor.org/rfc/rfc9112 |
| OWASP ASVS 5.0.0 | Verification requirements | 2025 | https://asvs.owasp.org/ |
| OWASP Top 10:2021 | Risk framing | 2021 | https://owasp.org/Top10/ |
| OWASP Cheat Sheet Series | TLS, headers, HTTP security | Living | https://cheatsheetseries.owasp.org/ |
| Authelia nginx integration | AuthRequest endpoint, required headers, trusted proxies | Living docs | https://www.authelia.com/integration/proxies/nginx/ |
| Authelia proxy authorization | ForwardAuth / AuthRequest / ExtAuthz endpoint mapping | Living docs | https://www.authelia.com/reference/guides/proxy-authorization/ |
| Authelia forwarded headers | Trusted proxies and `X-Forwarded-For` spoofing | Living docs | https://www.authelia.com/integration/proxies/forwarded-headers/ |
| CrowdSec acquisition and nginx collection | Log source and parser match | Living docs | https://docs.crowdsec.net/u/getting_started/post_installation/acquisition/ |
| Fail2ban repository | Filter/jail/action configuration | 1.1.1 | https://github.com/fail2ban/fail2ban |

## Edition-dependent claims

Re-check before repeating:

- nginx TLS defaults and which modules are built in a given package.
- Whether active health checks or dynamic upstream APIs require a commercial subscription.
- Caddy `trusted_proxies` option names and default header behavior.
- Traefik forwarded-header options and rule syntax across 3.x minors.
- OWASP ASVS edition and requirement identifiers.
- RFC errata for header parsing.

## Retrieval log for this revision

| Date | Check | Result |
|---|---|---|
| 2026-12-08 | nginx ssl, realip, limit_req, stub_status | Opened; recorded defaults and module build notes. |
| 2026-12-08 | Caddy `reverse_proxy` | Opened; recorded default X-Forwarded handling and trusted proxies guidance. |
| 2026-12-08 | Traefik entry points and middlewares | Opened; recorded forwardedHeaders options and middleware families. |
| 2026-12-08 | RFC 7239 | Opened full text; security and privacy sections reviewed. |
| 2026-12-08 | Version sources | nginx 1.30.8 / 1.31.10, Caddy 2.11.9, Traefik 3.8.1. |
| 2026-12-09 | Authelia nginx/forward-auth docs | Opened; recorded AuthRequest endpoint, header requirements and trusted-proxy warning. |
| 2026-12-09 | CrowdSec acquisition/nginx parser and Fail2ban docs | Opened; recorded log-format matching and filter behaviour. |

This records what was checked, not that every page was read in full.

## Sources

- nginx, https://nginx.org/en/docs/ and https://nginx.org/2026.html.
- Caddy, https://caddyserver.com/docs/ and https://caddyserver.com/docs/caddyfile/directives/reverse_proxy.
- Traefik, https://doc.traefik.io/traefik/.
- IETF, RFC 7239, RFC 9110 and RFC 9112, https://www.rfc-editor.org/.
- OWASP, https://owasp.org/Top10/, https://asvs.owasp.org/ and https://cheatsheetseries.owasp.org/.
