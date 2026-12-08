---
name: hono-security-testing
description: "Enforce and verify the Hono trust boundary: bearer, basic, JWT and cookie authentication, authorization and tenant scoping, CORS and preflight, CSRF, secure headers, body limits and rate limits, plus one error envelope through HTTPException, onError and notFound. Covers app.request tests for success, denial, malformed input, oversized bodies, cross-tenant access and error-shape regressions. Use when adding auth to a Hono route, fixing a rejected preflight, validating a JWT, scoping a record to a tenant, or proving failure behavior. Does not own credential protocol design, policy modeling, runtime bindings or generic web security."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: hono
  category: backend
  kind: capability
---

# Hono security, errors and request testing

Hono gives you middleware primitives, not a security policy. `jwt()` verifies a token only with the options you pass; `cors()` reflects what you configure; `csrf()` covers form-style requests, not every state change; and a valid token says nothing about which record a caller may read. This skill covers the Hono enforcement points, their order, the error contract clients see, and the `app.request` tests that prove denial as well as success.

## Purpose and activation

Activate when the task is:

- adding bearer, basic, JWT or cookie authentication to Hono routes and attaching a typed principal;
- verifying a JWT's signature, algorithm, issuer, audience, expiry and not-before claims, or handling key rotation;
- separating authentication, authorization and tenancy, and scoping a query to the verified principal;
- configuring CORS, preflight, CSRF, secure headers, body limits or rate limits;
- designing one error envelope across `HTTPException`, `app.onError` and `app.notFound`;
- writing `app.request` tests for 401, 403, 404, malformed JSON, oversized body, bad origin, expired token or cross-tenant access, or investigating runtime-specific error output and trust-proxy/client-IP behavior at the edge.

Outcome: a stated auth mechanism, an ordered pipeline, explicit CORS/CSRF/header/limit configuration, a safe error contract, and denial tests that run in the project's harness.

## When not to use

- Full OIDC/OAuth login, PKCE, refresh rotation or session-store design: use `authentication-oauth-oidc` or `authentication-sessions`.
- The identity model or policy semantics independent of Hono: use `authentication` or `authentication-authorization`.
- Generic CORS/CSRF/header/rate-limit theory: use `security-web-security`.
- Secret storage and rotation: use `security-secrets`.
- A missing D1/KV binding, `c.env` typing or a platform limit: use `hono-runtime`.
- `hc` inference or middleware ordering unrelated to auth: use `hono-routing`.
- Tenant enforcement inside the database: use `database-security`.

## Project discovery

| Area | Evidence |
|---|---|
| Hono major | Lockfile. 5.0.0 latest at authoring; 4.13.x common. Middleware behavior can change across majors. |
| Runtime | Adapter and entry point; preflight and client IP differ at the edge |
| Auth mechanism | `bearerAuth`, `basicAuth`, `jwt` from `hono/jwt`, cookie/session middleware, custom verifier, external IdP |
| Principal | Where it is attached (`c.set`), its type, where it is consumed |
| Authorization | Role/permission checks, ownership, tenant filter in the data query |
| CORS / CSRF | `cors()` options, origin allowlist, `csrf()` or token scheme, cookie attributes |
| Headers and limits | `secureHeaders()`, `bodyLimit()`, multipart size, timeouts, rate limiting |
| Errors | `HTTPException`, `onError`, `notFound`, envelope, correlation ID |
| Tests | Runner, `app.request`, env injection, cookie handling, denial cases |

```bash
npm ls hono @hono/zod-validator --depth=0
rg -n "bearerAuth|basicAuth|jwt\(|getCookie|setCookie|csrf|cors\(|secureHeaders|bodyLimit|rateLimit" src/
rg -n "c\.set\(|c\.get\(|jwtPayload|Variables|Bindings" src/
rg -n "onError|notFound|HTTPException|err\.stack|console\.(log|error)" src/
rg -n "app\.request\(|MOCK_ENV|sign\(" test/ tests/ src/ 2>/dev/null
```

## Workflow

1. **Discover the security stack.** Record Hono major, runtime, auth mechanism, token/session storage, CORS/CSRF/header middleware, error handlers, bindings/secrets and existing tests.
2. **Model the decision.** Separate authentication ("who"), authorization ("may they") and tenancy ("which records"). Identify the resource load and deny condition before adding middleware.
3. **Order the pipeline.** Request ID/logging → CORS/security headers → body limit → authentication → authorization → validation → handler → error handler. Make preflight public and keep auth errors in the envelope.
4. **Verify identity correctly.** Use the platform's crypto/JWT support with an algorithm allowlist and issuer/audience checks. Cache keys safely and plan rotation.
5. **Scope the resource.** Derive tenant/user from the verified principal, apply the filter in the data access, and test a cross-tenant attempt.
6. **Test the failures.** Use `app.request` for 401, 403, 404, malformed/oversized body, bad origin/preflight, expired token and not-found. Run typecheck and the suite; report what was exercised.

## Authentication middleware

```ts
import { jwt } from 'hono/jwt'

const app = new Hono<{ Bindings: Bindings; Variables: JwtVariables }>()

app.use('/api/*', jwt({
  secret: 'REPLACE_WITH_ENV_SECRET', // never a literal; read it from the runtime binding
  alg: 'HS256',
  verification: { iss: 'https://issuer.example', aud: 'my-api' },
}))
```

- `jwt()` reads the `Authorization` header by default (custom `headerName`) or a cookie named by `cookie`; the scheme must be present (`Bearer <token>`).
- `alg` is required. Allow exactly the issuer's algorithm; never let the token header choose it.
- `verification.iss`, `.aud`, `.exp`, `.nbf`, `.iat` and `.typ` are checked only when configured (exp/nbf/iat default to `true` when the claims exist). Set issuer and audience explicitly.
- `jwtPayload` is typed through `JwtVariables`; map it to your own principal. `bearerAuth({ token })` compares static tokens and `verifyToken(token, c)` allows dynamic checks; `basicAuth({ username, password })` has `verifyUser` and `onAuthSuccess`.
- For a secret from `c.env`, build the middleware in a wrapper: `app.use('/api/*', (c, next) => jwt({ secret: c.env.JWT_SECRET, alg: 'HS256' })(c, next))`.
- Do not hand-roll signature verification or JWKS fetching; use the installed Hono JWK support or the identity library the project trusts.

## Authorization and tenancy

A valid token proves identity, not ownership.

```ts
app.get('/projects/:id', auth, async (c) => {
  const user = c.get('user')
  const project = await db.project.findFirst({ where: { id: c.req.param('id'), tenantId: user.tenantId } })
  if (!project) return c.json({ error: 'not found' }, 404)
  return c.json(project)
})
```

- Never take `tenantId`/`userId` from the body or query when they can come from the principal.
- Filter in the data access, not after loading, to avoid leakage through timing, logs or serialization.
- Return 404 when another tenant's existence is sensitive; 403 when the caller may know it exists but may not act. Roles are coarse; check the specific action.

## CORS and preflight

```ts
app.use('/api/*', cors({
  origin: ['https://app.example.com'],
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true, maxAge: 600,
}))
```

- `origin` defaults to `*`; with `credentials: true` a wildcard is invalid. Use an explicit allowlist or a validating function, never unchecked reflection.
- `allowMethods` defaults to `['GET','HEAD','PUT','POST','DELETE','PATCH','QUERY']`; `allowHeaders` and `exposeHeaders` to `[]`; `maxAge` is unset.
- Register CORS before auth so `OPTIONS` preflight is not rejected.
- When the origin is dynamic, ensure `Vary: Origin` so caches do not mix responses.

## CSRF, headers and limits

- `csrf()` checks `Origin` and `Sec-Fetch-Site` for unsafe methods carrying form content types. It does not protect bearer-token JSON APIs and depends on those headers surviving proxies. Cookie-authenticated writes also need a token scheme and correct `SameSite`/`Secure`/`HttpOnly`.
- `secureHeaders()` sets security headers with defaults (HSTS `max-age=15552000; includeSubDomains`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, and others) and removes `X-Powered-By`. Configure CSP for real asset sources. `overwrite` (default `true`) controls whether handler-set headers are replaced.
- `bodyLimit({ maxSize, onError })` checks `Content-Length` first and streams otherwise. The server's own limit may be lower; bound multipart fields too.
- Rate limiting is platform-level or custom/third-party middleware; verify the installed name and options rather than assuming a built-in.
- `X-Forwarded-For` is spoofable unless a trusted proxy sets it. Prefer the platform's connection info (`getConnInfo` from the runtime adapter where available) and document the trust boundary.

## Error handling

```ts
app.onError((err, c) => {
  const requestId = c.get('requestId')
  if (err instanceof HTTPException) {
    return c.json({ error: err.message, requestId }, err.status)
  }
  console.error({ requestId, err })
  return c.json({ error: 'internal error', requestId }, 500)
})
app.notFound((c) => c.json({ error: 'not found' }, 404))
```

- One envelope, stable fields, correct status taxonomy (400 malformed, 401 unauthenticated, 403 forbidden, 404 absent, 409 conflict, 413 too large, 422 semantic, 429 rate limited, 500 unexpected).
- No stack traces, SQL, binding names, internal IDs or platform HTML. Correlation ID yes; secret no. Never log tokens, cookies, full bodies or personal data.
- `HTTPException.getResponse()` ignores headers already set on the context; build a response if you need them. In Hono 5, non-`Error` throws reach `onError` wrapped, with the original in `cause`.

## Testing

```ts
const res = await app.request('/api/projects/1', { headers: { Authorization: `Bearer ${token}` } }, { DB: fakeDb, JWT_SECRET: 'test-secret' })
expect(res.status).toBe(200)
```

| Case | Assert |
|---|---|
| No token / malformed token | 401, envelope, no protected data; never 500 |
| Wrong algorithm, expired, not-yet-valid, wrong issuer/audience | 401 |
| Valid token, other tenant or missing role | 403 or 404, never the record |
| Preflight allowed / denied origin | Correct CORS headers / no permissive header |
| Cookie state change without CSRF / malformed JSON / oversized body | Rejected / 400 / 413 |
| Unknown route / handler throws | 404 / 500 envelope without internals |

Test isolation: deterministic local keys, a mocked JWKS or test key pair, fake bindings, no production data or secrets. Assert denial, not only the happy path. Harnesses differ: `@cloudflare/vitest-plugin` on Workers, `Deno.test` on Deno, `bun:test` on Bun; `app.request` works everywhere.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Token decoded, not verified | Any token accepted | Fix `alg` and add issuer/audience checks |
| Tenant taken from the request | Query/body drives the filter | Derive it from the principal |
| Preflight rejected | 401 on `OPTIONS` | CORS before auth |
| Error leaks internals | Stack, SQL or platform HTML | One envelope; log server-side |
| Denial untested | Only the happy path passes | Add the denial suite |
| Secret in logs or bundle | `c.env` or token logged | Redact; server-side only |

## Verification and completion criteria

- Tests for each applicable denial row above, run in the project's harness, plus a CORS allowed/denied test and a cross-tenant test.
- Typecheck of the principal and context types.
- A check that no secret or token appears in responses or logs.

Complete when the runtime and auth mechanism are named, authentication/authorization/tenancy are distinguished, pipeline order and error envelope are explicit, CORS/CSRF/limits are deliberate, and denial tests exist.

## Related first-party skills

- `hono` — family entry and discovery.
- `hono-routing` — middleware order, context typing and validation mechanics.
- `hono-runtime` — bindings, secrets and platform trust/limits.
- `authentication`, `authentication-authorization` — identity and policy models.
- `authentication-service-auth`, `authentication-sessions`, `authentication-oauth-oidc` — protocol specifics.
- `security-web-security` — generic CORS/CSRF/header/rate-limit guidance; `security-secrets` for secret storage.
- `api-design-rest` — error status and envelope semantics.
- `database-security` — tenant/row-level enforcement behind the middleware.
- `testing-integration` — request-level test design.
- `observability-logging` — security events and redaction.

## External recommendations

None recorded for this skill. When the runtime is Cloudflare, the family entry `hono` records `cloudflare-official` (optional, disabled by default, never bundled); verify its selector and per-skill license before use. Prefer the official Hono auth/CORS/error documentation, the runtime's security documentation and first-party authentication skills.

## Sources

- Hono 5.0.0 documentation, *JWT Auth Middleware* (`headerName`, `cookie`, `alg`, `verification` iss/aud/nbf/iat/exp/typ; accessed 2026-12-08): https://hono.dev/docs/middleware/builtin/jwt
- Hono, *Bearer Auth Middleware* (`token`, `verifyToken`, `prefix`, error options; accessed 2026-12-08): https://hono.dev/docs/middleware/builtin/bearer-auth
- Hono, *Basic Auth Middleware* (`verifyUser`, `onAuthSuccess`, multiple users; accessed 2026-12-08): https://hono.dev/docs/middleware/builtin/basic-auth
- Hono, *CORS Middleware* (options and defaults, credentials, dynamic origin; accessed 2026-12-08): https://hono.dev/docs/middleware/builtin/cors
- Hono, *CSRF Protection* (Origin and Sec-Fetch-Site, unsafe methods, form content types; accessed 2026-12-08): https://hono.dev/docs/middleware/builtin/csrf
- Hono, *Secure Headers Middleware* (header defaults, `overwrite`; accessed 2026-12-08): https://hono.dev/docs/middleware/builtin/secure-headers
- Hono, *Body Limit Middleware* (`maxSize`, `onError`, streaming check; accessed 2026-12-08): https://hono.dev/docs/middleware/builtin/body-limit
- Hono, *HTTPException* (throw/handle, `getResponse`; accessed 2026-12-08): https://hono.dev/docs/api/exception
- Hono, *Testing* (`app.request`, env injection; accessed 2026-12-08): https://hono.dev/docs/guides/testing
- Hono, *Middleware* guide (order and `next()`; accessed 2026-12-08): https://hono.dev/docs/guides/middleware
- npm dist-tags (`hono` 5.0.0 latest; checked 2026-12-08): https://registry.npmjs.org/-/package/hono/dist-tags

Version-dependent note: middleware options change across Hono majors (for example `secureHeaders` `overwrite` and the `jwt` verification options). Confirm the installed version before applying an example.

## Reference map

| File | Load when |
|---|---|
| [Auth and policy](references/auth-and-policy.md) | Designing authentication, authorization and tenancy for a Hono route. |
| [Edge controls](references/edge-controls.md) | Configuring CORS, CSRF, secure headers, body limits, rate limits and client-IP trust. |
| [Errors and tests](references/errors-and-tests.md) | Building the error envelope and the `app.request` denial suite. |
| [Failure modes](references/failure-modes.md) | Diagnosing auth, CORS, JWT, error-leak and test-isolation problems. |
| [Sources and version notes](references/sources.md) | Checking a version-gated option or recording what a review covered. |
