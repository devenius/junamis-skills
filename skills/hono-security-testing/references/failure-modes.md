# Failure modes: auth, CORS, errors and tests

## When to load this reference

Load when a request is rejected unexpectedly, when a protected response leaks, or when a security test passes for the wrong reason.

## Authentication and authorization

| Symptom | Cause | Fix |
|---|---|---|
| Any token accepted | Only decoded, not verified | Verify signature with an allowlisted algorithm |
| `alg: none` accepted | Algorithm taken from the token | Fix `alg` in the middleware |
| Token from another service accepted | No `iss`/`aud` check | Set `verification.iss`/`.aud` |
| Expired token accepted | `exp` not checked or huge skew | Keep `exp` verification; small skew |
| `jwtPayload` untyped | `Variables` missing `JwtVariables` | Add the type |
| Secret from `c.env` undefined | Middleware built at module scope | Build inside a wrapper with `c.env` |
| Valid token, wrong tenant's record returned | Tenant from request or post-load check | Filter by principal in the query |
| Role check alone | No ownership check | Check the resource too |
| Auth works on one route only | Middleware scoped or registered after | Register above the guarded routes |
| Cookie accepted without CSRF | Missing token/SameSite | Add CSRF protection |

## CORS and preflight

| Symptom | Cause | Fix |
|---|---|---|
| Preflight 401 | Auth before CORS | CORS first, `OPTIONS` public |
| Browser blocks response | Missing `Access-Control-Allow-Origin` or wrong origin | Allowlist the real origin |
| Credentials rejected | Wildcard origin with `credentials: true` | Explicit origin |
| Wrong cached CORS header | Missing `Vary: Origin` | Add it |
| Custom header blocked | Not in `allowHeaders` | Add it |
| Client cannot read a header | Not in `exposeHeaders` | Add it |
| Works in curl, fails in browser | CORS is browser-only | Test with preflight semantics |

## Errors and leakage

| Symptom | Cause | Fix |
|---|---|---|
| HTML error page | Platform fallback or default handler | `onError`/`notFound` envelope |
| Stack trace in response | Returning `err` or `err.stack` | Log server-side, return a generic message |
| Inconsistent 401/403/404 shapes | Multiple handlers | One envelope and status mapping |
| Malformed JSON → 500 | Parse error uncaught | Catch and return 400 |
| Secret in logs | Logging `c.env`, headers or body | Redact |
| `getResponse()` missing headers | It ignores context | Build a new response |
| Client sees internal IDs | Including DB fields directly | Serialize a public shape |

## Headers and limits

| Symptom | Cause | Fix |
|---|---|---|
| Handler header overwritten | `secureHeaders` after it, `overwrite: true` | Order middleware or set `overwrite: false` |
| `X-Powered-By` present | `poweredBy` after `secureHeaders` | Reorder |
| Oversized body reaches handler | No `bodyLimit` or platform limit higher | Add and align limits |
| `onError` not called for a large body | Server rejected before Hono | Configure the server/platform limit |
| Rate limit bypassed | Key on spoofable IP | Key on principal or trusted connection info |
| IP restriction useless | Trusting `X-Forwarded-For` | Use the platform's connection info |

## Test failures that lie

| Symptom | Cause | Fix |
|---|---|---|
| Validator test passes with `{}` | Missing `Content-Type`, empty body validated | Assert the parsed body, not only the status |
| Auth test passes without auth | Route does not actually require the middleware | Assert 401 without a token |
| Cross-tenant test passes | Fixture belongs to the same tenant | Use distinct tenants |
| Expiry test passes | Same token for all cases, no clock control | Inject the clock |
| Test uses a production secret | Copied `.env` | Use local fixtures |
| Flaky tests | Shared mutable state or real network | Isolate state; use `app.request` |
| Streaming test hangs | Stream not closed on abort | Handle the abort signal |

## Diagnosing an unexpected 401

1. Is the middleware registered for this exact path and method?
2. Is the scheme present (`Bearer `)?
3. Is the secret the one that signed the token?
4. Is `alg` the same?
5. Do `iss`/`aud`/`typ` match?
6. Is the clock sane?
7. Is a second middleware overwriting the principal?

Report the answers, not a guess.

## Reporting

```text
Skill: hono-security-testing
Hono: <version>
Runtime: <runtime>
Auth: <mechanism>
Principal: <type and setter>
Authorization: <check and query filter>
CORS/CSRF/headers: <configuration>
Tests: <denial cases run>
Not verified: <browser behavior, deployed bindings, rate limits>
```
