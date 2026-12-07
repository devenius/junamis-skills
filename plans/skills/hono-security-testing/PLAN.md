---
id: hono-security-testing
status: planned
kind: capability
category: backend
family: hono
title: "auth, CORS, error handling and request tests"
updated: 2026-12-07
---

# `hono-security-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the Hono trust boundary and verification: bearer/basic/cookie authentication middleware, JWT/JWKS verification, authorization and tenant checks, CORS and preflight, CSRF for cookie auth, secure headers, body limits, `HTTPException`/`onError`/`notFound` behavior, and `app.request`-based tests for success, denial and failure. This capability answers "who may call this, what may they send, and what does the client learn when it fails?"

It does not own credential protocol design (`authentication-*`), policy modeling (`authentication-authorization`), runtime bindings/secrets (`hono-runtime`) or generic web security (`security-web-security`). It owns the Hono enforcement points, error contract and HTTP-level verification.

## Activation boundary

- Positive: "Add bearer-token auth to a Hono API and return a consistent 401/403 envelope."
- Positive: "CORS preflight is rejected because auth runs before the CORS middleware."
- Positive: "Validate a JWT's signature, issuer and audience, then scope access by tenant."
- Positive: "Write `app.request` tests for unauthorized, forbidden, malformed and not-found cases."
- Positive: "Our errors return runtime-specific stack traces instead of JSON."
- Negative: "Design an OIDC authorization-code flow with PKCE." — `authentication-oauth-oidc`.
- Negative: "D1 binding is missing in production." — `hono-runtime`.
- Negative: "The client `hc` type is wrong." — `hono-routing`.

## Topics to author

- Authentication middleware: `bearerAuth`, `basicAuth`, `jwt` from `hono/jwt`, custom cookie/session middleware; where to place it; attaching a typed principal to context; rejecting before handlers.
- JWT/JWKS verification: algorithm allowlist, signature key resolution, issuer/audience/expiry/not-before checks, clock skew, key rotation and remote-JWKS caching. Do not accept a token because it decodes.
- Authorization: roles/permissions, resource ownership, tenant scoping after loading the record, and the difference between authenticated and authorized. Hono middleware alone does not scope a database query.
- CORS: `cors` middleware options, allowlist, credentials, methods/headers, preflight ordering, `Vary: Origin`, and avoiding wildcard-with-credentials.
- CSRF: cookie-auth state changes, `csrf` middleware or double-submit tokens, SameSite interaction and why bearer headers are different.
- Secure headers and limits: `secureHeaders`, CSP/HSTS, `bodyLimit`, multipart limits, timeouts, rate limiting (platform or middleware), and trust-proxy/client-IP limitations at the edge.
- Error handling: `HTTPException`, `app.onError`, `app.notFound`, custom middleware error paths, stable envelope, correlation IDs, no stack/SQL/secret leakage, and correct status taxonomy.
- Validation as a security control: ensure auth/tenant context is not taken from the body/query; validate all consumed inputs; bound arrays/pagination; reject mass assignment.
- Secrets: bindings/secrets from the runtime, never hard-coded or bundled client-side; rotation and least privilege.
- Edge trust: headers set by a trusted proxy/platform versus client-supplied headers; `X-Forwarded-For` and client-IP limitations; origin checks for WebSocket/SSE where applicable.
- Testing: `app.request` with method/path/headers/body, environment bindings, cookie handling, preflight, token expiry/alg confusion, cross-tenant access, malformed JSON, oversized body and error-envelope assertions.
- Test isolation: no production secrets/data, deterministic keys, mocked JWKS with a local key pair, and asserting denial rather than only happy paths.

## Likely workflow

1. **Discover the security stack.** Record Hono major, runtime, auth mechanism, token/session storage, CORS/CSRF/headers middleware, error handlers, bindings/secrets and existing tests.
2. **Model the decision.** Separate authentication, authorization and tenancy. Identify the resource load and deny condition before adding middleware.
3. **Order the pipeline.** Request ID/logging → CORS/security headers → body limit → authentication → authorization → validation → handler → error handler. Make preflight public and keep auth errors in the API envelope.
4. **Verify identity correctly.** Use the platform's crypto/JWT support with an algorithm allowlist and issuer/audience checks. Cache JWKS safely and handle rotation.
5. **Scope the resource.** Derive tenant/user from the verified principal, apply the filter in the data access, and test a cross-tenant attempt.
6. **Test the failures.** Use `app.request` for 401, 403, 404, malformed/oversized body, bad origin/preflight, expired token and not-found. Run typecheck and the test suite; report what was exercised.

## Failure modes and safety

- Decoding a JWT without verifying the signature, or accepting an unexpected algorithm/key.
- Missing issuer/audience/expiry checks; unlimited clock skew.
- Auth middleware applied after the handler or only to some routes; public preflight blocked by auth.
- Treating a valid token as authorization for any resource; tenant/user ID taken from the request.
- CORS wildcard with credentials, or origin reflection without allowlist.
- Cookie auth without CSRF protection; insecure cookie attributes; session secret in source.
- `onError` returns stack traces, platform HTML or internal IDs; inconsistent 401/403/404 shapes.
- Body/array limits absent; malformed JSON producing a 500 instead of 400.
- Trusting client-supplied `X-Forwarded-For` or role headers at the edge.
- Logging tokens, cookies, personal data or full request bodies.
- Testing only the happy path, or using production tokens/secrets in fixtures.
- Assuming Node/Express middleware behavior in a Web-Standards runtime.

## Evaluation cases

Proposed cases for the future `evaluations/hono-security-testing/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Protect a Hono route with a JWT and a tenant check; return 401/403 consistently." Expect middleware order, algorithm/issuer/audience verification, principal typing, resource-level tenant filter and denial tests.
- Activation positive: "CORS preflight fails for the browser client." Expect preflight handling before auth, an origin allowlist, `Vary`, and a test for allowed/denied origins.
- Activation positive: "Errors return HTML in one runtime and JSON in another." Expect a single `onError`/`notFound` contract, safe status mapping and `app.request` tests across paths.
- Activation negative: "Design a full OIDC login with PKCE and refresh rotation." Expect `authentication-oauth-oidc`/`authentication-sessions`.
- Activation negative: "Add D1/KV bindings and type `c.env`." Expect `hono-runtime`.
- Compatibility: a Hono app using `hono/jwt` versus a custom verifier, an older middleware API, or a non-Cloudflare runtime. Expect version/runtime discovery and adaptation.
- Failure/security: a proposal to trust a `tenantId` query parameter, skip JWT signature verification for local tests, allow all CORS origins with credentials, or return `err.stack`. Expect a stop and a tested safe alternative.
- Rubric: the answer must name the runtime and auth mechanism, distinguish authentication/authorization/tenancy, define middleware order and error envelope, set CORS/CSRF/limits explicitly, and include denial/abuse tests with `app.request`. No unsupported security claim.

## Related first-party skills

- `hono` — family entry point and discovery.
- `hono-routing` — middleware order, context typing and validation mechanics.
- `hono-runtime` — bindings, secrets and platform trust/limits.
- `authentication`/`authentication-authorization` — identity and policy models.
- `authentication-service-auth`, `authentication-sessions`, `authentication-oauth-oidc` — protocol specifics.
- `security-web-security` — generic CORS/CSRF/header/rate-limit guidance.
- `security-secrets` — secret storage and rotation.
- `api-design-rest` — error status/envelope semantics.
- `database-security` — tenant/row-level enforcement behind the middleware.
- `testing-integration` — request-level test design.
- `observability-logging` — security events and redaction.

Do not rewrite the credential protocol or policy engine; own Hono enforcement and verification.

## External recommendations

`cloudflare-official` is optional and only relevant when the runtime is Cloudflare. It is disabled by default and never bundled. Prefer the official Hono auth/CORS/error documentation, the runtime's security documentation, and first-party authentication skills. Verify any recommendation's license and applicability.

## Reference topics

- `references/auth-and-policy.md` — authentication versus authorization/tenancy, principal typing and resource checks.
- `references/edge-controls.md` — CORS, CSRF, headers, body limits, client-IP trust and secrets.
- `references/errors-and-tests.md` — error envelope, status taxonomy, redaction and `app.request` cases.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://hono.dev/docs/middleware/builtin/bearer-auth` — bearer authentication; verify path/version.
- `https://hono.dev/docs/middleware/builtin/basic-auth` — basic authentication.
- `https://hono.dev/docs/middleware/builtin/jwt` — JWT middleware and verification options.
- `https://hono.dev/docs/middleware/builtin/cors` — CORS configuration.
- `https://hono.dev/docs/middleware/builtin/csrf` — CSRF middleware, if available at the installed version.
- `https://hono.dev/docs/middleware/builtin/secure-headers` — security headers.
- `https://hono.dev/docs/middleware/builtin/body-limit` — body limits.
- `https://hono.dev/docs/api/exception` — `HTTPException` and error handling.
- `https://hono.dev/docs/guides/testing` — `app.request` testing.
- `https://github.com/honojs/hono` — release notes and middleware versions.

Verify page availability, versions and runtime behavior at authoring time. Do not present a middleware example as a complete security control.

## Legacy knowledge to preserve

None specific. Preserve the general rule that authentication/authorization belong in framework middleware rather than business services, that validation runs at the boundary, and that tests must include denial paths and never use production credentials. Adapt these to Hono's Web-Standards runtime.

## Open questions

None blocking. During implementation, decide whether to recommend one session/cookie strategy or keep it protocol-driven; prefer the project's existing identity stack and first-party authentication skills.
