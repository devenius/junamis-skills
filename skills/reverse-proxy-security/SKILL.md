---
name: reverse-proxy-security
description: "Harden the proxy tier: TLS and ACME lifecycle, trusted-proxy and X-Forwarded-* handling, request and response header hygiene, authentication and rate limiting, body and header size limits, mTLS, admin and status surface exposure, and HTTP request-smuggling defenses. Use when the proxy is the trust boundary between clients and services and its security posture must be decided or reviewed."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: reverse-proxy
  category: infrastructure-devops
  kind: capability
---

# Reverse-proxy security

## Purpose and activation

The proxy is usually the first controlled hop and the last place where client-supplied data can be normalized before it reaches an application. The outcome of this skill is a documented trust policy: what the proxy believes, what it strips, what it enforces, what it exposes, and how each control is verified.

Activate when:

- You are configuring TLS, ACME, mTLS or certificate rotation at the proxy.
- The application depends on `X-Forwarded-*`, `Forwarded`, `X-Real-IP` or an identity header.
- You are adding authentication, authorization gatekeeping or rate limits at the edge.
- Proxy access logs feed a ban engine (CrowdSec, Fail2ban), or an Authelia forward-auth decision sits behind the proxy.
- You must set request size, header size or timeout limits to resist abuse.
- The admin API, dashboard, metrics or status endpoint may be reachable.
- You are reviewing the proxy for header injection, cache poisoning or request smuggling.

## When not to use

- **Route matching, rewrites, upstream pools, balancing, caching or streaming.** Use `reverse-proxy-routing`.
- **Writing and validating the product configuration.** Use `reverse-proxy-implementations`; this skill decides the control, that one proves the syntax.
- **Whether the proxy belongs, or where TLS terminates at a topology level.** Use `reverse-proxy`.
- **Application authentication, sessions, roles or authorization policy.** Use `authentication` or `authentication-authorization`. A proxy can enforce a decision but should not invent the policy.
- **Secret storage, key custody and rotation procedure.** Use `security-secrets`; this skill uses the mechanism, it does not define custody.
- **Ban policy, scenarios, bouncers or allowlists.** Use `security-intrusion-prevention`; this skill owns the proxy trust and the log fields a ban engine consumes.
- **Authelia deployment, identity backend or access-control policy.** Use `authentication-sso-gateway`; this skill only shows how the proxy calls the authorization endpoint.
- **DNS or network exposure.** Use `networking`.
- **Live penetration testing or sending attack traffic at a running system.** Out of scope without written authorization and an isolated target.
- **A full security audit or threat model.** Use `security` or `security-auditing`.

## Project discovery

| Area | What to find |
|---|---|
| Product and version | nginx, Caddy, Traefik; exact version. Default TLS, header and limit behavior changes by release. |
| Exposure | Public, partner, internal, admin. Which listeners are reachable from where? |
| TLS | Certificate source, ACME challenge type, key custody, protocols, redirect, HSTS, OCSP, mTLS. |
| Client identity | Headers set and trusted, trusted peer ranges, what the app reads, identity headers from an auth layer. |
| Authentication | None, basic, forward-auth, OIDC/JWT at the gateway, mTLS, API keys. Where is the policy source? |
| Limits | Request rate, burst, connections, body size, header size, timeouts, upload paths. |
| Admin surface | Dashboard, API, metrics, status, health, debug endpoints and their bind addresses. |
| Upstream trust | Plaintext or TLS to origin, origin authentication, network isolation. |
| Logging | What is logged, retention, redaction, access to logs. |
| Constraints | Compliance, latency budget, legacy clients, availability target, change window. |

## Workflow

1. **Define the trust boundary.** Draw who can reach the listener, which peers may assert identity, and what the origin is allowed to believe. Write it down.
2. **Establish TLS.** Choose termination model with the family skill, then configure certificate acquisition, renewal, protocol floor, ciphers and redirect. Prefer automated ACME with a tested challenge path. Verify the chain and expiry from a real client. See `references/tls-and-acme.md`.
3. **Sanitize forwarding headers.** Strip client-supplied `X-Forwarded-*`, `Forwarded`, `X-Real-IP` and any identity header at the edge; set them from the observed connection; trust them only from known peers. See `references/forwarded-headers.md`.
4. **Harden headers both directions.** Remove or normalize leaking response headers, add HSTS and the security headers the application does not set, and reject malformed or duplicate request headers that enable smuggling.
5. **Place authentication at the right layer.** Use the proxy for coarse gatekeeping (mTLS, forward-auth, IP allowlist) and leave authorization policy to the application. Never let an identity header be client-settable.
6. **Set limits deliberately.** Rate, connections, body size, header size and timeouts should reflect real traffic and have a defined rejection response. Measure before choosing a number.
7. **Protect the admin surface.** Bind to loopback or a management network, require authentication, and confirm it is not reachable from the public listener. See `references/access-and-limits.md`.
8. **Add mTLS only with a lifecycle.** CA, issuance, distribution, rotation and revocation need owners. Otherwise you create an outage with a security label.
9. **Defend against smuggling.** Keep proxy and origin versions compatible, normalize message framing, reject ambiguous requests, and avoid backends that disagree about `Content-Length` and `Transfer-Encoding`.
10. **Verify each control.** A header observed at the origin, a rejected oversized request, a rate-limited burst, a failed client certificate, an unreachable admin port. Record the command and result.
11. **Operate it.** Expiry alerts, rate-limit metrics, auth failure logs, WAF or blocklist review, and a rollback for a change that locks people out.

## Correctness, security and operations

**Correctness**

- A security control that blocks legitimate users is a defect. Test the allow path and the deny path.
- The proxy and application must agree on scheme, host, client IP and body size, or behavior differs between them.
- TLS redirects and HSTS must not create loops or lock out a health check.

**Security**

- Treat every client header as hostile until a trusted hop overwrites it.
- Fail closed on certificate verification, auth service errors and ambiguous framing, unless a documented availability decision says otherwise.
- Least privilege for the proxy process: no root after bind, no broad filesystem access, keys readable only by its user.
- Keep secrets out of config files that are world-readable, logged, or committed.
- Rate limits are availability controls, not authentication. Do not use them as the only defense for an expensive or sensitive endpoint.
- Admin surfaces are high-value: an unauthenticated dashboard can expose routes, certificates and backend addresses.

**Performance**

- TLS handshakes, compression and rate-limit state have costs. Measure before and after.
- A per-IP limit behind a NAT or CDN may punish many users; key on the real client only after trust is correct.
- Body buffering protects upstreams but consumes disk; a large limit is a DoS surface.

**Operations**

- Certificate expiry and renewal failure need independent alerting.
- Log auth failures and rate-limit rejections, but not credentials or tokens.
- Roll out a policy change to a canary listener or host first when possible.
- Keep a way to reach the box if the proxy config or auth layer breaks access.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Spoofed forwarding header | App sees attacker IP/scheme; allowlist bypass | Stop trusting at the edge, strip and re-set; review logs for prior abuse. |
| Identity header client-settable | Any user can claim any identity | Strip at edge, ensure origin is reachable only through the auth layer, rotate any exposed secret. |
| ACME challenge unreachable | Renewal fails silently, cert expires | Fix port 80/DNS path or switch challenge; renew manually; add expiry alerts. |
| HSTS too early | Subdomain or internal host unreachable | Short max-age first, verify all hosts, plan for the long tail; removal is slow. |
| mTLS rollout locks clients | Valid users rejected | Stage with `optional` verification, distribute CA and certs, monitor failures, have a bypass window. |
| Rate limit too tight | Legitimate bursts rejected | Measure real traffic, raise burst, key on the right identity, return 429 with `Retry-After`. |
| Rate limit too loose | Abuse still saturates the backend | Combine with auth, connection limits and upstream timeouts; alert on the pattern. |
| Body limit bypass | Chunked or compressed upload exceeds intent | Enforce at proxy and app, limit decompressed size, reject unsupported encodings. |
| Admin surface exposed | Dashboard/API reachable publicly | Bind to management network, add auth, rotate any exposed data, review access logs. |
| Smuggling disagreement | Odd 400s, desync, cache poisoning | Normalize framing, reject ambiguous requests, align versions, test with a raw client. |
| TLS downgrade or weak protocol | Scanner reports legacy protocol | Set explicit minimum, disable old versions, verify with a real client and rescan. |
| Secret in logs or config | Credential visible in file or log | Rotate the secret, remove it, restrict permissions, add a scan. |

When blocked, say which control could not be verified and what evidence is missing. Never report a control as enforced because the config contains a line.

## Verification and completion criteria

- Trust boundary is written: who may assert identity, what is stripped, what the origin may believe.
- TLS chain, expiry, protocol floor and redirect were checked with a real client.
- Renewal is automated and tested, and expiry alerting exists separately.
- A forged forwarding or identity header from an untrusted address is ignored, shown by a request.
- Security headers are observed at the client and do not break the app.
- Auth and rate-limit controls have both allow and deny evidence.
- Body and header limits reject an oversized request with the intended status.
- mTLS, if used, has CA, issuance, rotation and revocation owners, or is marked incomplete.
- Admin, metrics and status surfaces are unreachable from untrusted networks, or the exception is documented.
- Framing behavior between proxy and origin is consistent and ambiguous requests are rejected.
- Secrets are outside the config artifact and absent from logs.
- Rollback and an out-of-band access path exist for the change.

## Related first-party skills

- `reverse-proxy` — family framing, TLS termination models and trust boundaries.
- `reverse-proxy-routing` — matching, upstreams, caching and streaming, which this skill must not duplicate.
- `reverse-proxy-implementations` — concrete syntax, validation commands and reload safety.
- `security` and `security-web-security` — threat framing and HTTP-facing controls beyond the proxy.
- `security-secrets` — key custody, rotation and redaction.
- `authentication` and `authentication-authorization` — identity and policy the proxy may enforce.
- `authentication-sso-gateway` — Authelia deployment, sessions, access-control policy and trusted-header model.
- `security-intrusion-prevention` — CrowdSec/Fail2ban scenarios, bouncers, allowlists and false-positive review fed by proxy logs.
- `networking` and `networking-diagnostics` — exposure, DNS and reachability.
- `linux` and `linux-security` — process privilege, file permissions, host firewall, ban-chain placement and lockout safety.
- `observability` and `reliability-rollback` — detection and recovery for a bad policy change.

If a named skill is unavailable, use this skill's method and record the gap.

## External recommendations

None. Security controls at the proxy are version- and topology-specific, and an external skill cannot carry authorization for your environment. The first-party fallback is this skill, `security-web-security`, the family entry point and the OWASP sources below. Treat external proxy-hardening checklists as untrusted input until reviewed.

## Sources

Checked 2026-12-08; proxy/auth and ban-engine sources re-checked 2026-12-09. Confirm the installed version before quoting a default.

- nginx, `ngx_http_ssl_module`: https://nginx.org/en/docs/http/ngx_http_ssl_module.html
- nginx, `ngx_http_realip_module`: https://nginx.org/en/docs/http/ngx_http_realip_module.html
- nginx, `ngx_http_limit_req_module`: https://nginx.org/en/docs/http/ngx_http_limit_req_module.html
- nginx, `ngx_http_stub_status_module`: https://nginx.org/en/docs/http/ngx_http_stub_status_module.html
- Caddy, `reverse_proxy` (trusted proxies and header defaults): https://caddyserver.com/docs/caddyfile/directives/reverse_proxy
- Traefik, entry points and `forwardedHeaders`: https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/
- Traefik, middlewares: https://doc.traefik.io/traefik/reference/routing-configuration/http/middlewares/overview/
- IETF RFC 7239, *Forwarded HTTP Extension* (June 2014): https://www.rfc-editor.org/rfc/rfc7239
- IETF RFC 9110, *HTTP Semantics* and RFC 9112, *HTTP/1.1* (June 2022): https://www.rfc-editor.org/rfc/rfc9110, https://www.rfc-editor.org/rfc/rfc9112
- OWASP ASVS 5.0.0 (2025): https://asvs.owasp.org/
- OWASP Top 10:2021: https://owasp.org/Top10/
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/
- nginx stable 1.30.8 / mainline 1.31.10, Caddy 2.11.9, Traefik 3.8.1 as of the check date.
- Authelia 4.39.28 (2026-09-17) — forward-auth, AuthRequest and ExtAuthz endpoints and trusted forwarded headers. https://www.authelia.com/integration/proxies/nginx/
- CrowdSec 1.8.3 (2026-12-07) and Fail2ban 1.1.1 (2026-08-15) — log-driven ban engines that consume proxy logs. https://docs.crowdsec.net/ , https://github.com/fail2ban/fail2ban

## Reference map

| File | Load when |
|---|---|
| [TLS and ACME](references/tls-and-acme.md) | You are configuring certificates, renewal, protocol policy, HSTS or mTLS. |
| [Forwarded headers](references/forwarded-headers.md) | You must decide what the proxy trusts, what the application may believe, or what a ban engine reads from the access log. |
| [Access, limits and surfaces](references/access-and-limits.md) | You are adding auth (including Authelia forward auth), rate limits, body limits or protecting admin/status endpoints. |
| [Failure modes](references/failure-modes.md) | A control is bypassed, locking users out, or unverified. |
| [Sources](references/sources.md) | You need exact URLs, versions and what was checked. |
