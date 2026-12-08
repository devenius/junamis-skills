---
name: express-security
description: "Own the Express trust boundary and failure behavior: authentication and authorization middleware placement, tenant scoping, CORS policy, body and upload limits, trusted proxy configuration, secure cookies and sessions, CSRF, security headers, rate limiting, input trust, and a centralized redacted error handler. Use when configuring credentialed CORS, adding auth or per-resource checks, limiting payloads, fixing spoofed client IPs, or unifying error responses. Does not own credential protocols, authorization policy modeling, generic web security, or routing mechanics."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: express
  category: backend
  kind: capability
---

# Express security and the trust boundary

Express itself provides no authentication, no CORS, no body limits beyond the parser defaults and no security headers. Each of those is a middleware decision, and the dangerous failures are configuration mistakes rather than missing features: credentials with a reflected origin, `trust proxy` set to `true`, an auth middleware that authenticates but never authorizes, an error handler that returns a stack trace. This skill owns where those controls sit and how they are configured in Express.

## Purpose and activation

Activate when the task is:

- "configure CORS for our SPA with cookies without allowing every origin";
- "add token authentication and per-resource authorization to these routes";
- "limit JSON and multipart uploads and return a safe 413";
- "our rate limiter sees the proxy IP for every request";
- "validation errors and unexpected exceptions return different shapes and leak stack traces";
- session/cookie hardening, CSRF for cookie-authenticated writes, or security headers.

Outcome: a documented trust boundary (auth mechanism, proxy topology, origins, limits), controls placed in the right order with safe defaults, and abuse tests that assert denial.

## When not to use

- Designing an OAuth/OIDC login flow or session protocol: use `authentication-oauth-oidc` or `authentication-sessions`, and apply only the Express cookie integration here.
- Generic CORS/CSRF/header/rate-limit theory: use `security-web-security`.
- Middleware order mechanics without a trust question ("the parser is after the route"): use `express-routing`.
- Logging, shutdown, health or scaling: use `express-production`.
- Secret storage and rotation: use `security-secrets`.
- Tenant enforcement inside the database: use `database-security`.

## Project discovery

| Area | Evidence |
|---|---|
| Express major | Lockfile version. Middleware behavior and APIs differ across majors; 5.3.0 and 4.22.3 are the current lines at authoring. |
| Auth mechanism | Session cookie, bearer token, Passport strategy, custom middleware, API key; where the principal is attached and typed. |
| Authorization | Role/permission checks, ownership/tenant scoping, middleware vs handler, whether the record is loaded before the check. |
| CORS | Current origin policy, credentials flag, allowed methods/headers, preflight handling, `Vary: Origin`, same-origin deployment. |
| Body/upload | `express.json`/`urlencoded` limits (default 100kb), multipart parser and its file/field/size limits, raw-body routes. |
| Proxy | `app.set('trust proxy', ...)` value, hop count, load balancer/CDN chain, how client IP and protocol are derived. |
| Cookies/session | Cookie options, session store (in-memory or shared), secret source, rotation, `SameSite`. |
| Headers | helmet version and configuration, CSP, HSTS, frame options, referrer policy. |
| Rate limiting | Key function, store (per-process or shared), per-route limits, 429 shape. |
| Errors | Existing error middleware, status mapping, envelope, redaction, correlation IDs, `headersSent` handling. |
| Tests | Whether denial, oversized body, bad origin and spoofed proxy cases exist. |

Read-only discovery:

```bash
npm ls express helmet cors express-session cookie-parser express-rate-limit multer --depth=0
rg -n "trust proxy|helmet|cors\(|session\(|cookie\(|rateLimit|passport|authenticate|authorize|isAuthenticated" src/
rg -n "express\.json\(|express\.urlencoded\(|multer\(|limits:" src/
rg -n "err, req, res, next|res\.status\(5|err\.stack|headersSent" src/
```

## Workflow

1. **Discover the trust boundary.** Record Express major, auth mechanism, session/cookie use, CORS config, proxy topology, body/upload middleware, rate limiter, security headers and the existing error handler.
2. **Model the decision.** Separate authentication, authorization and tenancy. Identify the resource load and the exact deny condition before changing middleware.
3. **Place controls in order.** Parsing and limits before validation; authentication before authorization; authorization before handler side effects; error middleware last. Do not duplicate a check across layers without a reason.
4. **Configure safe defaults.** Allowlisted origins, explicit body/upload bounds, secure cookies, minimal trusted proxy hops, and a redacted error envelope. Keep development conveniences out of production.
5. **Handle failure.** Map each error class to a status and message, log the internal detail with a correlation ID, and return nothing that reveals stack traces, SQL, secrets, or whether a protected resource exists beyond policy.
6. **Verify with abuse cases.** Send malformed, oversized, unauthenticated, wrong-role, wrong-tenant, bad-origin and spoofed-proxy requests. Run the HTTP suite and report which controls were exercised.

## Correctness, security and operations

**Authentication vs authorization.** Authentication attaches a principal; authorization decides access to a specific resource. An authenticated user changing an invoice ID must still be denied unless the invoice belongs to their tenant. Scope every lookup by the principal's tenant, not by an ID from the body or an unsigned header.

**CORS.** Allowlist exact origins. With `credentials: true`, never reflect an arbitrary origin and never use `*`. Set the methods and headers you actually use, answer preflight, and emit `Vary: Origin` so caches do not mix responses. A permissive CORS policy is not authentication.

**Proxy trust.** `trust proxy` tells Express which `X-Forwarded-*` values to believe. The default is off. `true` trusts every hop, so if the app is reachable without the proxy, a client can forge its IP and protocol, bypassing rate limits and secure-cookie decisions. Prefer a hop count or the proxy's IP/CIDR.

**Limits and parsing.** The JSON and URL-encoded parsers default to a 100kb limit; set an explicit, smaller-than-default limit where possible and a larger one only for a known route. Multipart needs its own file-count, field-count and size limits. Enforce limits at the edge as well. Return 413 with a safe body.

**Cookies and sessions.** Use `HttpOnly`, `Secure` (behind HTTPS), an explicit `SameSite`, a narrow `domain`/`path`, and a non-default name. Do not use the in-memory store across replicas. Rotate the session on login to prevent fixation. Cookie-authenticated state changes need CSRF protection; a bearer header is not automatically CSRF-safe if the app also accepts cookies.

**Headers and rate limits.** Helmet sets a sensible header baseline, but a strict CSP must be tailored to the app. Rate limiting is abuse control, not authentication. Key it on a trustworthy client identity and use a shared store when there is more than one process.

**Error handling.** One error middleware, last. Distinguish validation (4xx), authentication (401), authorization (403), not found (404) and unexpected (500). Log detail server-side; return a stable envelope with a correlation ID. If `res.headersSent`, delegate to the default handler instead of writing again.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Any origin with credentials | `Access-Control-Allow-Origin` echoes request + `true` | Exact allowlist; never `*` with credentials |
| `trust proxy: true` on a public origin | Spoofed `X-Forwarded-For` changes IP | Hop count or trusted CIDRs |
| Missing body limit | Memory growth on large payloads | Explicit parser and multipart limits |
| IDOR | Valid user reads another tenant's record | Scope the query by principal; deny test |
| Tenant from body/header | Caller controls tenant | Derive from the authenticated principal |
| Weak cookie | No `HttpOnly`/`Secure`/`SameSite` | Set all three deliberately |
| In-memory session | Login lost across replicas | Shared store |
| Token in query string | Token appears in proxy logs | Authorization header only |
| Stack/SQL leakage | Error body contains internals | Redact; log detail server-side |
| No `headersSent` check | Second-response error | Delegate when headers sent |
| Spoofable rate-limit key | Limits bypassed | Trusted IP + shared store |
| Missing CSRF | Cross-site write succeeds with cookie | Token or strict SameSite + origin check |
| Happy-path-only tests | No denial coverage | Add abuse tests |

If a control cannot be verified without the real proxy topology or auth provider, report it as unverified rather than asserting it is secure.

## Verification and completion criteria

- Unauthenticated request to a protected route returns 401.
- Authenticated wrong-role and wrong-tenant requests return 403/404 without leaking existence.
- Oversized JSON and multipart payloads return 413 with a safe body.
- Disallowed origin gets no CORS grant; preflight for an allowed origin succeeds.
- Spoofed forwarding headers do not change the effective client identity.
- Unexpected error returns the envelope without stack/SQL/secret; logs contain the correlation ID.
- Malformed input returns a validation error, not 500.
- Lint, typecheck and the focused HTTP suite.

Complete when:

- the actual auth mechanism and proxy topology are named;
- authentication and authorization are distinguished, with resource scoping shown;
- origins and limits are explicit, not defaulted by accident;
- the error envelope and redaction policy are defined;
- denial and abuse tests exist and were run by the user.

## Related first-party skills

- `express` — family entry point and discovery.
- `express-routing` — middleware order, parsers and route matching; coordinate rather than duplicate.
- `express-production` — logging, shutdown, health and scaling; proxy trust affects both.
- `authentication`, `authentication-authorization` — identity and policy models.
- `authentication-sessions`, `authentication-service-auth`, `authentication-oauth-oidc` — protocol specifics.
- `security-web-security` — generic CORS/CSRF/header/rate-limit guidance.
- `security-secrets` — session/JWT secret handling and rotation.
- `api-design-rest` — error status and envelope semantics.
- `database-security` — tenant/row-level enforcement behind the middleware.
- `observability-logging` — security audit events and redaction.
- `testing-integration` — HTTP security tests.

## External recommendations

None. `catalog/external-skills.yaml` records no verified recommendation for this capability. Use the official Express security best-practices page, the middleware documentation at installed versions, and first-party authentication/security skills. Express's own page is a baseline, not a complete security program.

## Sources

- Express, *Security best practices* (helmet, `x-powered-by`, cookies, session stores, brute force, dependencies) (accessed 2026-12-08): https://expressjs.com/en/advanced/best-practice-security.html
- Express 5, *Error handling* (propagation, default handler, `headersSent`) (accessed 2026-12-08): https://expressjs.com/en/guide/error-handling.html
- Express 5, *Using middleware* (four-argument error middleware placement) (accessed 2026-12-08): https://expressjs.com/en/guide/using-middleware.html
- Express 5, *Upgrade to Express v5* (async errors, `req.body`, `req.query`) (accessed 2026-12-08): https://expressjs.com/en/guide/migrating-5.html
- Express body-parser middleware, v2.4.0 (JSON `limit` default 100kb, `strict` true; urlencoded `extended` false, `parameterLimit` 1000, `depth` 32; 413 errors) (accessed 2026-12-08): https://expressjs.com/en/resources/middleware/body-parser.html
- Express release v5.3.0, published 2026-10-09 (accessed 2026-12-08): https://github.com/expressjs/express/releases/tag/v5.3.0
- Node.js Release Working Group schedule (accessed 2026-12-08): https://github.com/nodejs/Release

Version note: middleware versions (helmet, cors, express-session, express-rate-limit, multer) change options and defaults. Read the installed version's documentation before applying an example.

## Reference map

| File | Load when |
|---|---|
| [Trust boundary](references/trust-boundary.md) | Separating authn, authz and tenancy and placing the checks. |
| [Edge controls](references/edge-controls.md) | Configuring CORS, limits, proxy trust, cookies, CSRF, headers and rate limits. |
| [Errors](references/errors.md) | Designing the taxonomy, envelope, redaction and `headersSent` behavior. |
| [Failure modes](references/failure-modes.md) | Diagnosing a bypass, leak or misconfiguration. |
| [Sources and version notes](references/sources.md) | Checking a version-gated claim or recording coverage. |
