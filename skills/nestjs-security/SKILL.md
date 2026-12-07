---
name: nestjs-security
description: "Enforce request security in NestJS: guard, interceptor and exception-filter order, authentication and authorization integration, tenant and resource checks, deny-by-default registration, error envelopes and redaction, CORS, proxy trust, body limits, cookies, CSRF and rate limiting. Use when a guard is bypassed or runs in the wrong order, authorization lives only in a service, validation errors leak SQL, or edge controls disagree with the proxy. Identity mechanisms stay in authentication-*; the threat model in security."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nestjs
  category: backend
  kind: capability
---

# NestJS request security

## Purpose and activation

Own how identity, permission and failure are enforced in a NestJS execution context. The deliverable is a named enforcement point for every route, a typed principal and tenant context, a deny-by-default decision, resource-level checks that cannot be skipped, one non-leaky error envelope, edge controls set from validated configuration, and tests for every denial path.

Activate when:

- A guard works on one controller but a new route, gateway or microservice handler is unprotected.
- An interceptor logs or caches before authentication, or sees an empty `request.user`.
- Authorization is implemented in a service and bypassed by another transport or caller.
- A valid token lets a user read another tenant's record by changing an ID.
- Validation errors return `500`, stack traces, SQL or the whole request body.
- CORS reflects any origin, `trust proxy` is `true`, or rate limits reset on every replica.
- Cookie-authenticated writes have no CSRF defence, or tokens appear in URLs and logs.
- Security decisions rely on a mutable singleton and leak a principal between requests.

The task belongs here when the question is **where and how a NestJS request is allowed or denied, and how it fails**. Designing the login flow, token format, session lifetime or policy language belongs to `authentication-*`; the general threat model belongs to `security`.

## When not to use

- **OIDC/OAuth flows, PKCE, token validation and refresh rotation.** Use `authentication-oauth-oidc`; this skill integrates the resulting principal.
- **Password hashing, MFA, recovery and lockout.** Use `authentication-credentials`.
- **Session lifetime, rotation, device lists and cookie policy design.** Use `authentication-sessions`; this skill sets Nest cookie and CSRF mechanics.
- **RBAC/ABAC/ReBAC selection, permission model and policy testing.** Use `authentication-authorization`; this skill places the check in Nest.
- **API keys, workload identity and service-to-service credentials.** Use `authentication-service-auth`.
- **Tenant filters, row ownership and transaction boundaries in the data layer.** Use `nestjs-persistence` and `database-security` (planned); a route guard does not filter rows.
- **Generic header, CORS, CSRF and transport hardening policy.** Use `security` and `security-web-security` (planned); this skill applies the Nest configuration.
- **Input schema design and coercion.** Use `nestjs-controllers` and `backend-validation`; validation is a boundary control, not authorization.
- **Gateway handshake, rooms and per-event authentication.** Use `nestjs-realtime`.
- **Guard/filter test harness and containers.** Use `nestjs-testing`.
- **A live incident.** Stabilize first with `reliability` and `reliability-incident-response`.

## Project discovery

Record evidence before changing enforcement.

| Area | Evidence to collect |
|---|---|
| Runtime | Installed `@nestjs/core` major, adapter, Node major, whether HTTP, GraphQL, WebSocket or microservice transports coexist. |
| Authn stack | Passport strategies, custom guards, `@nestjs/authentication`, JWT/session packages, token source and verification options. |
| Principal | Where the user, roles, permissions and tenant are attached; whether `request.user` is typed; whether context is request-scoped. |
| Global enforcement | `APP_GUARD`, `APP_INTERCEPTOR`, `APP_FILTER`, `APP_PIPE`, `useGlobal*` calls, registration order and module import order. |
| Route inventory | Every controller, resolver, gateway and message handler; health, metrics, docs and admin routes; routes excluded from the global prefix. |
| Authorization | Role/permission checks, policy objects, resource lookups, list filters, admin/export/bulk paths, 401/403/404 convention. |
| Error shape | Existing filter, status mapping, machine codes, validation normalization, correlation ID, stack/SQL exposure. |
| Edge | CORS origins and credentials, proxy topology and `trust proxy`, body/header limits, cookie attributes, CSRF, throttler storage, security headers. |
| Secrets | Where JWT keys, cookie secrets and CORS origins come from; startup validation; rotation path. |
| Audit | Which allow/deny decisions are logged, retention, redaction rules, request IDs, SIEM destination. |
| Acceptance | The denial matrix, order test, leakage scan and edge preflight that prove completion. |

### Version gates

| Installed version | Behaviour that changes the design | Discovery and fallback |
|---|---|---|
| Nest 12.1 | `app.enableCsrfProtection()` provides built-in Fetch Metadata/Origin CSRF protection; `app.useSecurityHeaders()` applies Helmet 8 defaults. | On older majors, use platform CSRF middleware and `helmet`/`@fastify/helmet`; verify the installed versions. |
| Nest 12 | `HttpException` options accept `errorCode`, serialized in the response body. | On older majors, put a stable `code` in the response object yourself and keep it consistent. |
| Nest 12 + `@nestjs/authorization` | The package documents `@Policy()`/`@Can()` with a deny-by-default global guard. | Verify the package is installed and its major; otherwise implement the same shape with `Reflector` metadata and a global guard. |
| `@nestjs/throttler` 5+ | `ttl` is milliseconds; named throttler sets; `@Throttle`/`@SkipThrottle` take objects keyed by name. | On v4 and earlier, `ttl` was seconds and decorators took positional arguments. |
| Fastify 5.12.1+ via `@nestjs/platform-fastify` 12 | A numeric `trustProxy` hop count trusts no proxy; `request.ip` is the proxy address. | Pass the proxy address/range, or keep the default tracker; never assume `ips[0]` works on Fastify. |
| Nest 12.2 | The built-in filter respects `http-errors` `expose: false` for 5xx statuses. | On older majors, verify the actual body before relying on message suppression. |

Discovery: read `main.ts`, the root module providers, the auth module and `package.json`/lockfile. Do not infer the guard order from file names; list the actual `APP_GUARD` registrations.

## Workflow

1. **Map the enforcement surface.** For every entry point record: authentication required, authorization rule, tenant source, rate limit, body limit and transport. A route missing from the inventory is the most common bypass.
2. **Separate the three questions.** Who is the principal (authentication), may this principal perform this action on this resource (authorization), and which data scope applies (tenancy). Name the resource lookup and the deny condition before writing code.
3. **Place the check at the right layer.** Use middleware for request identity and correlation, a guard for pre-handler allow/deny, an interceptor for cross-cutting context/audit/response work, a pipe for shape, and a filter for error mapping. See the layer table.
4. **Make denial the default.** Register one global authentication guard and one global authorization guard via `APP_GUARD`; require an explicit public/anyone marker. Verify a newly added controller is closed until it declares its rule.
5. **Check the resource, not only the route.** Load the record and authorize against its owner/tenant/state, or filter by tenant in the query. Keep the check close to the load so no caller can skip it.
6. **Establish context once.** Attach a typed principal and tenant in the authentication guard or middleware. Prefer an explicit parameter or a request-scoped provider; if using `AsyncLocalStorage`, enter it at the boundary and never share a mutable singleton.
7. **Normalize failure.** Map validation, authentication, authorization, not-found, conflict and unexpected errors to one envelope. Choose 401 versus 403 versus 404 once and apply it everywhere. Redact internals and log the decision with a correlation ID.
8. **Harden the edge.** Set CORS allowlists, `trust proxy`, body limits, secure cookies, CSRF, security headers and rate limits from validated config. State which control belongs to the proxy/platform and which to Nest.
9. **Verify denial paths and order.** Test unauthenticated, wrong role, wrong tenant, missing resource, expired token and validation failure. Prove guard/interceptor order with an integration test, not by reading decorators.

### Execution order

| Stage | Runs | Can see | Short-circuit |
|---|---|---|---|
| Middleware | Before routing metadata is applied | Raw request/response | Ends the request; only global filters handle its errors |
| Guards | Global → controller → route | `ExecutionContext`, handler metadata, principal | `false` becomes `403`; a thrown exception goes to filters |
| Interceptors (pre) | Global → controller → route | Handler and result stream | Can replace the result or throw; cannot authorize after the handler ran |
| Pipes | Global → controller → route → parameters (last parameter first) | Argument value and metadata | Throws `400`/`422` before the handler |
| Handler | Controller/service | Validated arguments and principal | Throws to filters |
| Interceptors (post) | Route → controller → global (LIFO) | Result or error | Can map the response; must not swallow errors silently |
| Exception filters | Route → controller → global | Exception and `ArgumentsHost` | Produces the response; filters do not chain |

Guards run after middleware and before interceptors and pipes. An interceptor therefore cannot authenticate a request before a guard, and a guard cannot rely on a pipe having validated a parameter. Use `context.getHandler()`/`getClass()` with `Reflector` for metadata and `context.getType()` for transport branching.

### Enforcement placement

| Need | Layer | Why not another layer |
|---|---|---|
| Parse a bearer token, attach principal | Middleware or authentication guard | A pipe cannot reject before the handler cleanly; an interceptor runs after guards. |
| Route-level role/permission | Guard with metadata decorator | Interceptors are too late; services are bypassable. |
| Record-level ownership/tenant | Service next to the load, or a policy check in the service | A guard would load the record twice and cannot see the handler's result. |
| List scoping | Query filter in the repository/service | Filtering after load leaks counts and breaks pagination. |
| Audit allow/deny | Interceptor or guard for decisions; service for domain events | A filter sees only failures. |
| Response redaction | Response DTO/serializer, plus log redaction | A filter cannot fix a successful response. |
| Error shape | Global exception filter | Per-controller `try/catch` drifts. |
| Rate limit | `ThrottlerGuard` plus shared storage | In-process counters do not survive replicas. |

### Status convention

| Case | Status | Rule |
|---|---|---|
| No credentials or invalid/expired token | `401` | Include `WWW-Authenticate`; do not reveal whether the account exists. |
| Authenticated but not permitted | `403` | Use when resource existence is not secret. |
| Not permitted and existence is secret | `404` | Apply consistently for that resource class. |
| Record absent | `404` | Same body shape as the hidden case. |
| Validation failure | `400`/`422` | Choose one convention with `api-design-rest`; never `500`. |
| Conflict or state error | `409` | Include a stable machine code. |

Never trust a tenant ID, role, user ID or permission from the body, query or an unsigned header. Derive it from the verified principal and the loaded resource.

## Correctness, security and operations

- **Correctness.** Global guards registered with `APP_GUARD` run in registration order and may be registered more than once; module import order matters when one guard depends on another having set the principal. `useGlobalGuards()` cannot inject dependencies from a module. A guard that returns `false` yields `403`, not `401`; throw `UnauthorizedException` explicitly when authentication is missing.
- **Security.** Default deny. Treat authentication as proof of identity, not permission. Check the resource after loading it and filter lists in the query. Verify JWT algorithm, issuer, audience and expiry with the project's library; never accept `none` or a token whose key comes from the token. Keep secrets in validated configuration; fail startup when missing. CORS is not authorization; CSRF is required for cookie-authenticated writes; `SameSite` reduces but does not replace it. Refuse CORS `*` or origin reflection with credentials. Trust `X-Forwarded-*` only from a known proxy. Rate-limit on a non-spoofable key with shared storage; key login by account and IP.
- **Performance.** Use singleton guards and interceptors where possible; request-scoped providers propagate scope to their consumers. Do not load a record twice for a route check and the handler. Bound body/header size before parsing. Use shared, atomic rate-limit storage, and make audit logging asynchronous but loss-aware. Avoid per-request regex compilation and unbounded permission lookups.
- **Operability.** Log the decision (allow/deny), route template, principal id, tenant id, correlation id and reason code; never log tokens, cookies, passwords or full authorization headers. Alert on denial spikes, 401/403 ratios, rate-limit saturation and CSRF rejections. Keep proxy and application limits in one reviewed configuration. Document which layer owns each control and what happens on rotation or store outage.
- **Version-dependent advice.** Built-in CSRF and security headers, `errorCode`, the authorization package, throttler decorator shape, proxy semantics and filter behaviour differ by major. Confirm the installed version before naming an API or default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Guard scope gap | New route or gateway is unprotected | Global deny-by-default guard; inventory test that enumerates routes. |
| Wrong order | Interceptor logs unauthenticated requests or sees no principal | Move authentication before audit; prove order with an integration test. |
| Route-only authorization | ID change reads another tenant | Resource-level check or tenant-filtered query; negative test. |
| 401/403 confusion | Missing token returns 403; denied user returns 401 | Throw `UnauthorizedException` for absent/invalid credentials; reserve `403` for a known principal. |
| Body-supplied tenant | Caller changes `tenantId` in JSON | Derive tenant from principal/resource; reject the field as unknown input. |
| JWT laxity | `alg: none`, missing issuer/audience or a default secret accepted | Pin algorithms and claims, require config, rotate keys, test forged tokens. |
| CORS reflection | Any origin reads authenticated responses | Allowlist; never combine `origin: true` with credentials; `Vary: Origin`. |
| Proxy spoof | Rate limit bypass via `X-Forwarded-For` | Set `trust proxy` to the known proxy address/range; verify `request.ip`. |
| Filter leak | Stack, SQL or constraint name in the body | Catch-all filter with safe mapping; log detail server-side; test a forced error. |
| Global filter swallows validation | Every failure becomes `500` | Preserve `HttpException` status and field details; catch-all first, specific filters after. |
| Per-replica throttle | Limit resets across pods | Shared store (for example Redis), atomic increment, documented `429` and `Retry-After`. |
| Cookie CSRF | Cross-site form post succeeds | Enable built-in CSRF or a token scheme; keep `SameSite`; test a foreign `Origin`. |
| Singleton principal | One user's identity appears for another | No mutable request state on singletons; request scope or `AsyncLocalStorage`. |

## Verification and completion criteria

- **Denial matrix:** for every protected route assert no token (`401`), expired token (`401`), wrong role (`403`), wrong tenant (`403`/`404` as decided), missing record (`404`) and valid owner (success). Assert the body code, not only the status.
- **Order:** an integration test asserts that authentication ran before the audit interceptor and before the handler for a valid, an invalid and a missing token.
- **Default deny:** add a temporary route without a rule and confirm it is closed; enumerate mounted routes and compare with the protection inventory.
- **Resource checks:** change the ID in the path and the tenant in the body/query; assert denial and that no row from the other tenant appears in a list or export.
- **Error envelope:** force a validation error, a domain error and an unexpected error; assert the envelope, `Content-Type`, correlation ID and absence of stack/SQL/secrets.
- **Edge:** send a preflight from an allowed and a disallowed origin with and without credentials; send a cross-site write and assert CSRF rejection; spoof `X-Forwarded-For` and confirm the rate-limit key does not change.
- **Throttling:** exceed the limit on two replicas using shared storage; assert one counter and a documented `429`. Confirm an allowlisted health probe is not throttled or is explicitly exempt.
- **Evidence:** record the versions, adapter, commands and anything not exercised. Never claim a security control is verified because it is configured.

Complete when every entry point has a named authentication and authorization rule, denial is the default, record and tenant checks are tested, failures use one redacted envelope, edge controls are explicit, and the denial/order tests pass.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `nestjs` | Stack, adapter or child selection is unclear | Family discovery. |
| `nestjs-architecture` | Provider scope, module order or request-context design is the issue | This skill chooses the enforcement point. |
| `nestjs-controllers` | DTO validation, response mapping or error content is the main question | This skill owns access and failure policy. |
| `nestjs-persistence` | Tenant filters, ownership queries or transaction boundaries matter | This skill enforces at the request boundary. |
| `nestjs-realtime` | Gateway handshake, rooms or per-event auth is involved | This skill covers shared guards and filters. |
| `nestjs-testing` | Guard/filter order or E2E auth setup needs a harness | This skill names the scenarios. |
| `authentication` | The identity lifecycle or mechanism selection is open | This skill integrates the principal. |
| `authentication-authorization` | The permission model, policy language or object checks are being designed | This skill places checks in Nest. |
| `authentication-sessions` | Session lifetime, rotation or cookie policy is unresolved | This skill applies cookie/CSRF mechanics. |
| `authentication-service-auth` | API keys, workload identity or signed service requests are involved | This skill verifies at the boundary. |
| `security` | The threat model or control selection is unclear | This skill implements the Nest control. |
| `security-web-security` (planned) | CSP, CSRF, CORS or browser policy needs deeper review | This skill configures Nest and the adapter. |
| `api-design-rest` | Error status or envelope semantics are still being chosen | This skill normalizes them. |
| `observability-logging` (planned) | Audit events, request IDs or redaction are missing | This skill names the security signals. |

## External recommendations

None for this capability. Official NestJS guards, interceptors, exception filters, authentication, authorization, CORS, CSRF, security-header and rate-limiting documentation plus the first-party authentication skills are sufficient. The optional `nestjs-community` family recommendation is not required; if selected by the family skill, verify its per-skill license and never bundle its content.

## Sources

- NestJS, *Guards*, *Interceptors*, *Exception filters*, *Request lifecycle*, *Authentication*, *Authorization*, *CORS*, *CSRF protection*, *Security headers*, *Rate limiting* — https://docs.nestjs.com/ — accessed 2026-12-07.
- NestJS v11 documentation archive — https://docs.nestjs.com/v11 — accessed 2026-12-07.
- `@nestjs/throttler` documentation and changelog — https://docs.nestjs.com/security/rate-limiting, https://github.com/nestjs/throttler — accessed 2026-12-07.
- OWASP, *ASVS 5.0.0*, published 2025-05-30; *API Security Top 10*, 2023 edition; *Authorization*, *Session Management*, *CSRF Prevention* and *HTTP Security Response Headers* cheat sheets — accessed 2026-12-07.
- RFC 6750, *The OAuth 2.0 Authorization Framework: Bearer Token Usage*, October 2012; RFC 7519, *JSON Web Token (JWT)*, May 2015; RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 — accessed 2026-12-07.
- W3C, *Fetch Metadata Request Headers* (Working Draft) — https://www.w3.org/TR/fetch-metadata/ — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Execution order](references/execution-order.md) | Placing a guard/interceptor/filter, proving order, handling HTTP/GraphQL/WS/RPC contexts and request scope |
| [Authorization patterns](references/authz-patterns.md) | Separating authentication, authorization and tenancy; route versus resource checks; deny-by-default and policy hooks |
| [Error envelope](references/error-envelope.md) | Mapping exceptions, normalizing validation errors, choosing statuses, redacting and auditing |
| [Edge hardening](references/edge-hardening.md) | CORS, proxy trust, body limits, cookies, CSRF, security headers and rate limiting |
| [Sources and version notes](references/sources.md) | Confirming a guard, filter, throttler or adapter behaviour for the installed versions |
