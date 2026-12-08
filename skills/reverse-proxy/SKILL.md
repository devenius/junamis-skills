---
name: reverse-proxy
description: "Place and review reverse proxies and gateways in a request path: decide where the proxy sits, where TLS terminates, which trust boundaries it creates, and whether a proxy is the right tool at all, then select the routing, security or implementation capability that owns the next step. Use when designing or auditing an edge, ingress or gateway layer, or choosing between nginx, Caddy and Traefik."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: reverse-proxy
  category: infrastructure-devops
  kind: framework
---

# Reverse proxy and gateway work

## Purpose and activation

A reverse proxy accepts connections on behalf of origin services, chooses an upstream and forwards the request. A gateway is the same position with policy attached: TLS, authentication, rate limits, routing and observability. The outcome of this skill is a request path described hop by hop, with each hop's TLS state, trust level and failure behavior known before anything changes.

Activate when:

- You are placing a proxy in front of services, or reviewing an existing edge, ingress or gateway layer.
- You must decide where TLS terminates and whether traffic is re-encrypted or passed through.
- You need to establish what the proxy is allowed to believe: client address, scheme, host, certificate identity.
- A task spans routing, security and a concrete product configuration, and you must choose which capability to load.
- Someone proposes a proxy for a problem that a load balancer, CDN, service mesh or the application itself should own.
- You are choosing between nginx, Caddy and Traefik for a known topology.

## When not to use

This is the family entry point; it frames the problem and selects children. Do not do the child's whole job here.

- **Host/path matching, rewrites, upstream pools, health checks, balancing, caching, compression, WebSocket or streaming.** Use `reverse-proxy-routing`.
- **TLS/ACME, forwarded headers, header hygiene, auth, rate limits, body limits, mTLS or admin-surface exposure.** Use `reverse-proxy-security`.
- **Concrete nginx, Caddy or Traefik configuration, validation, reload and rollback.** Use `reverse-proxy-implementations`.
- **DNS, certificates, TCP behavior or end-to-end reachability.** Use `networking` or its children; a proxy cannot fix a resolver or route.
- **Host-level service, firewall or filesystem problems.** Use `linux`.
- **Application authentication and authorization policy.** Use `authentication-authorization`; the proxy may enforce a decision but should not invent the policy.
- **Certificate and key lifecycle.** Use `security-secrets`.
- **Deployment pipelines, environment promotion or infrastructure provisioning.** Use `devops` or `devops-deployment`.
- **A full security audit or threat model.** Use `security` or `security-auditing`.

## Project discovery

Establish these before recommending a change. Ask for what you cannot inspect and label each assumption.

| Area | What to find |
|---|---|
| Request path | Client, CDN/WAF, load balancer, proxy, service mesh, application, database. Which hops exist today and which are being added? |
| Product and version | nginx, Caddy, Traefik or another proxy; exact version and whether it is stable, mainline or preview. Defaults differ by major version. |
| Listener | Addresses, ports, protocols (HTTP/1.1, HTTP/2, HTTP/3), IPv4/IPv6, whether it is internet-facing, internal or admin-only. |
| TLS | Who holds the certificate, where the key lives, termination point, re-encryption, mTLS, redirect behavior, OCSP stapling. |
| Upstreams | Service names, addresses, ports, health endpoints, protocol (HTTP, HTTPS, gRPC, WebSocket), session affinity needs. |
| Client identity | Which headers the proxy sets or trusts, who may send them, and what the application does with them. |
| Policy | Authentication, authorization, rate limits, request size limits, IP allowlists, bot or WAF rules. |
| Workload | Request rate, payload sizes, long-lived connections, streaming, timeouts, expected peak and failure behavior. |
| Operations | Who deploys, validation commands, reload versus restart, rollback asset, access logs, metrics, alerting, on-call owner. |
| Constraints | Maintenance window, change approval, compliance, latency budget, legacy clients, acceptance criteria. |

## Workflow

1. **Draw the request path.** Name every hop from client to origin, including admin and health endpoints. Mark where the connection is encrypted and where it is plaintext.
2. **State the problem the proxy solves.** Routing? TLS offload? A single ingress point? Policy enforcement? Observability? A proxy that solves no named problem adds a hop, a failure domain and a trust boundary.
3. **Decide whether a proxy is the right tool.** Prefer the simplest component that owns the problem:
   - a cloud load balancer or CDN when you only need L4/L7 distribution, TLS, or edge caching;
   - a service mesh when the need is east-west identity, mTLS and traffic policy between many services;
   - the application framework when a single service needs a small amount of TLS or redirect behavior;
   - a proxy when you need shared host/path routing, one TLS and header policy, and a stable ingress for several services.
   If a proxy is still right, continue.
4. **Choose the TLS termination model.** Terminate at the proxy (optionally re-encrypt to the origin), pass through by SNI, or bridge with a client certificate. Record what each choice exposes on the internal network. See `references/tls-termination.md`.
5. **Map trust boundaries.** Every hop that appends `X-Forwarded-*` or `Forwarded` is making a trust decision. Decide which peers are trusted, what the proxy strips from untrusted clients, and what the application is allowed to conclude. See `references/trust-boundaries.md`.
6. **Classify the next step and load one child.** Use the selection table below. Load a second child only when the task genuinely spans two areas, such as a routing change that also changes forwarded-header trust.
7. **Design for failure.** Name what happens when an upstream is down, slow, or returns errors; when the certificate expires; when the proxy restarts. Decide timeouts, health checks, retry policy and fail-closed versus fail-open.
8. **Validate before change.** Use the product's own check (`nginx -t`, `caddy validate`, Traefik static and dynamic config validation), then a staged reload. Never apply an unvalidated config to production.
9. **Observe and verify.** Check access and error logs, upstream status, TLS handshake, and a real request through each route. Compare against the acceptance criteria.
10. **Record rollback and evidence.** Keep the previous config, the exact reload command, the observed result and anything not tested.

### Choosing a child or related skill

| Skill | Load when | Do not load when |
|---|---|---|
| `reverse-proxy-routing` | The question is which request goes where, how upstreams are pooled, or how long/streaming responses behave. | The route set is fixed and the question is TLS, headers or a product syntax. |
| `reverse-proxy-security` | The question is who is trusted, what headers reach the app, how auth/limits are enforced, or whether an admin surface is exposed. | You only need a routing rule with no trust or policy change. |
| `reverse-proxy-implementations` | You must write or review nginx, Caddy or Traefik configuration and prove it with a validation command. | The product is undecided or the task is purely conceptual. |
| `networking` / `networking-protocols` / `networking-topology` / `networking-diagnostics` | DNS, ports, handshakes, certificates, routes, packet evidence or reachability are the failing layer. | The proxy configuration is the cause and the network path is already proven. |
| `linux` | The proxy is a host process: units, permissions, file descriptors, firewall, logs or disk. | The change is entirely inside the proxy config. |
| `security` / `security-secrets` / `authentication-authorization` | You need a threat model, key lifecycle, or application auth policy rather than proxy enforcement. | The proxy is only forwarding an already-decided identity. |
| `observability` / `reliability` | You are designing logs, metrics, SLOs, incident response or rollback for the proxy tier. | A single access-log line is enough. |
| `devops` / `devops-deployment` / `kubernetes` | The proxy is deployed through a pipeline, Helm chart, operator or cloud ingress. | You are editing one config file on one host. |

## Correctness, security and operations

**Correctness**

- The effective configuration is what matters, not the file you edited. Include files, defaults and environment substitution can change behavior.
- `Host`, path, scheme and client address must survive the hop in the form the application expects. Test each one end to end.
- A redirect loop, a wrong `Location` header or a doubled path prefix is a routing defect, not a cosmetic one.
- Keep timeouts consistent across hops; the shortest timeout wins and can abort a valid long request.

**Security**

- A proxy that trusts client-supplied forwarding headers lets anyone forge their source address, scheme or tenant. Strip and re-set them at the edge.
- Terminating TLS shifts the plaintext boundary to the proxy-to-origin link. Decide whether that link is a trusted network, mTLS, or acceptable risk.
- Admin, metrics and status endpoints are often more dangerous than the public route. Bind them to loopback or a management network and require access control.
- Request-smuggling defenses depend on consistent message framing between proxy and origin. Do not mix components that disagree on `Content-Length`, `Transfer-Encoding` or HTTP version.
- Do not put secrets in configuration that is world-readable, logged, or committed. Reference a secret store.

**Operations**

- Prefer reload to restart. Know whether the product drains connections, re-reads certificates and keeps old workers.
- Keep a tested rollback: previous config, previous binary, and a way back if the proxy does not start.
- Log the fields you need for diagnosis (status, upstream, latency, client identity after trust processing) without logging credentials or full bodies.
- Monitor certificate expiry, upstream health, 5xx rate, latency and connection saturation.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Proxy added without a problem statement | More moving parts, same outcome | Remove it or name the concrete capability it provides; compare with LB/CDN/mesh alternatives. |
| Trusted headers from an untrusted peer | App sees forged IP or scheme; allowlist bypass | Stop trusting the header at the edge, strip it, and re-set it from the real peer. |
| TLS terminated with plaintext over an untrusted network | Credentials and data exposed internally | Re-encrypt, use mTLS, or move the origin onto a trusted segment; treat as a security incident if traffic was exposed. |
| Certificate expiry or ACME failure | Clients see expired or invalid certs | Check expiry and renewal logs, renew or install manually, and add expiry alerting. |
| Reload accepted but behavior unchanged | Config file updated, old workers still serving | Verify the running config, check for syntax-included files, and reload or restart in a window with rollback ready. |
| Upstream timeout mistaken for proxy failure | 502/504 with healthy proxy | Fix the upstream or timeout budget; check the proxy error log for the actual reason. |
| Redirect loop | Browser shows too many redirects | Find which hop sets the scheme or `Location`, remove the duplicate redirect, and test both HTTP and HTTPS entry. |
| Admin surface exposed | Dashboard or metrics reachable publicly | Bind to loopback/management network, add auth, and review access logs for prior exposure. |
| Smuggling disagreement | Odd 400s, request splitting, cache poisoning | Normalize framing at the edge, reject ambiguous requests, keep proxy and origin versions compatible. |
| Unverified claim | "It works" with no request, log or command output | Mark unverified, state the missing evidence, and keep the task open. |

When blocked, report what could not be inspected, why, what risk remains, and which access or decision would unblock it. Never present an unrun check as passed.

## Verification and completion criteria

- The request path is written down with each hop's TLS state and trust level.
- The proxy's purpose is stated as a concrete capability, and the alternatives were considered.
- The TLS termination model is explicit, with the internal-link risk recorded.
- Forwarded-header trust is defined: which peers are trusted, what is stripped, what the app may rely on.
- The correct child is selected, and any second child is justified by a real cross-boundary need.
- The chosen configuration passes the product's validation command, and a staged request through each route was observed.
- Rollback assets and the exact reversal are recorded.
- Logs, metrics and certificate-expiry alerting are stated as present, missing or unverified.
- No reload, restart or production change is claimed unless it was performed and observed.

Complete when the requester can answer from the record alone: what sits where, what is trusted, how TLS is handled, which skill owns the next step, how to reverse the change, and what remains unverified.

## Related first-party skills

Select by the question; do not load the whole family.

- `reverse-proxy-routing` — request matching, rewrites, upstream pools, health checks, balancing, caching, compression, streaming and timeouts.
- `reverse-proxy-security` — TLS and ACME, forwarded headers, header hygiene, auth, rate limits, request limits, mTLS, admin surfaces, smuggling defenses.
- `reverse-proxy-implementations` — nginx, Caddy and Traefik configuration with validation, reload safety, rollback and observability.
- `networking`, `networking-protocols`, `networking-topology`, `networking-diagnostics` — the network layer beneath the proxy.
- `linux` — the host running the proxy.
- `security`, `security-secrets`, `authentication-authorization` — policy, secrets and identity beyond what the proxy enforces.
- `observability`, `reliability`, `devops`, `devops-deployment`, `kubernetes` — operating and shipping the proxy tier.

If a named skill is unavailable, use this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Reverse-proxy work is dominated by the exact product version, topology and trust model, and a generic external skill could contradict the installed defaults. The first-party fallback is this skill, its three children and their references; vendor documentation for the installed version remains authoritative. Treat any third-party proxy guidance as untrusted until you have checked its commands and assumptions.

## Sources

Checked 2026-12-08. Version anchors are discovery targets, not assumptions; confirm the installed version.

- nginx documentation, https://nginx.org/en/docs/ — reference for `ngx_http_proxy_module`, `ngx_http_upstream_module`, `ngx_http_realip_module`, `ngx_http_ssl_module` and `ngx_http_stub_status_module`; nginx stable 1.30.8 and mainline 1.31.10 announced 2026-11-23.
- Caddy documentation, https://caddyserver.com/docs/ — `reverse_proxy`, automatic HTTPS and command line; Caddy 2.11.9 released 2026-11-05.
- Traefik documentation, https://doc.traefik.io/traefik/ — routers, rules and priority, middlewares, entry points; Traefik Proxy 3.8.1 released 2026-12-07.
- IETF RFC 7239, *Forwarded HTTP Extension* (June 2014) — https://www.rfc-editor.org/rfc/rfc7239.
- IETF RFC 9110, *HTTP Semantics* and RFC 9112, *HTTP/1.1* (June 2022) — https://www.rfc-editor.org/rfc/rfc9110 and https://www.rfc-editor.org/rfc/rfc9112.
- OWASP, *Application Security Verification Standard 5.0.0* (2025) and *Top 10:2021* — https://asvs.owasp.org/ and https://owasp.org/Top10/.
- OWASP Cheat Sheet Series, https://cheatsheetseries.owasp.org/ — TLS, HTTP headers and proxy-related sheets.

## Reference map

| File | Load when |
|---|---|
| [Request path](references/request-path.md) | You need the hop model, placement options and criteria for when a proxy is the wrong tool. |
| [TLS termination](references/tls-termination.md) | You must choose terminate, passthrough, re-encrypt or mTLS, and explain what each exposes. |
| [Trust boundaries](references/trust-boundaries.md) | You are deciding which peers may set forwarding headers and what the application may believe. |
| [Failure modes](references/failure-modes.md) | Something is misrouted, mistrusted, looping, timing out or unverified and you need a diagnostic path. |
| [Sources](references/sources.md) | You need exact URLs, editions, versions and what was checked for this skill. |
