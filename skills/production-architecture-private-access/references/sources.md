# Sources

All pages checked **2026-12-09** unless a page states its own validation date. Versions are the newest release visible on that date and must be confirmed against the installed system. No product was installed or tested while authoring this skill.

## Versions

| Component | Version | Release date | Source |
|---|---|---|---|
| Tailscale client | 1.106.4 | 2026-12-04 | https://github.com/tailscale/tailscale/releases |
| Headscale | 0.29.8 | 2026-11-26 | https://github.com/juanfont/headscale/releases |
| Authelia | 4.39.28 | 2026-09-17 | https://github.com/authelia/authelia/releases |

## Mesh overlay

- Tailscale, *Access control* (last validated 2025-05-29): https://tailscale.com/docs/features/access-control
- Tailscale, *Subnet routers*: https://tailscale.com/docs/features/subnet-routers
- Tailscale, *Exit nodes*: https://tailscale.com/docs/features/exit-nodes
- Tailscale, *Key expiry*: https://tailscale.com/docs/features/access-control/key-expiry
- Tailscale, *Zero trust concepts*: https://tailscale.com/docs/concepts/zero-trust
- Tailscale changelog: https://tailscale.com/changelog
- Headscale, *Policy*: https://headscale.net/stable/ref/policy/
- Headscale, *Routes*: https://headscale.net/stable/ref/routes/
- Headscale, *Configuration*: https://headscale.net/stable/ref/configuration/
- Headscale, *Requirements and assumptions*: https://headscale.net/stable/setup/requirements/
- WireGuard, *Quick start*: https://www.wireguard.com/quickstart/
- WireGuard, *Installation*: https://www.wireguard.com/install/

## Proxy and authentication gateway

- Authelia, *Forwarded headers* (last updated 2026-09-25): https://www.authelia.com/integration/proxies/forwarded-headers/
- Authelia, *Proxies* (required headers): https://www.authelia.com/integration/proxies/introduction/
- Authelia, *Access control*: https://www.authelia.com/configuration/security/access-control/
- Authelia, *Session*: https://www.authelia.com/configuration/session/introduction/
- Authelia, *Storage*: https://www.authelia.com/configuration/storage/introduction/
- Authelia, *Trusted header SSO*: https://www.authelia.com/integration/trusted-header-sso/introduction/
- nginx, `ngx_http_realip_module`: https://nginx.org/en/docs/http/ngx_http_realip_module.html
- nginx, `ngx_http_proxy_module`: https://nginx.org/en/docs/http/ngx_http_proxy_module.html
- Caddy, `reverse_proxy`: https://caddyserver.com/docs/caddyfile/directives/reverse_proxy
- Caddy, global options (`trusted_proxies`): https://caddyserver.com/docs/caddyfile/options
- Traefik, entry points and forwarded headers: https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/

## Standards and guidance

- IETF RFC 7239, *Forwarded HTTP Extension* (June 2014): https://www.rfc-editor.org/rfc/rfc7239
- IETF RFC 9110, *HTTP Semantics* (June 2022): https://www.rfc-editor.org/rfc/rfc9110
- IETF RFC 9112, *HTTP/1.1* (June 2022): https://www.rfc-editor.org/rfc/rfc9112
- OWASP ASVS 5.0.0 (2025): https://asvs.owasp.org/
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/

## Repository context (read-only)

- `skills/networking-mesh-vpn/` for overlay, ACL and key mechanics.
- `skills/reverse-proxy-security/` for forwarded-header and admin-surface hardening.
- `skills/authentication-sso-gateway/` for forward-auth, sessions, storage and policy.

## Confidence notes

- Product behavior is documentation-level. No overlay, proxy or gateway was deployed or attacked in this pass.
- Exact proxy directive syntax is version-specific and is deliberately not asserted here; check the installed release against the vendor documentation.
- Cloud provider VPN, CDN and load-balancer header behavior was not independently verified. Confirm it in the provider console and with an observed request before trusting it.
