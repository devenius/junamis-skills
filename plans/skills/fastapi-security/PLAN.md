---
id: fastapi-security
status: planned
kind: capability
category: backend
family: fastapi
title: "OAuth integrations, authorization, validation and error handling"
updated: 2026-12-07
---

# `fastapi-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the security-facing request path of a FastAPI service: OAuth 2.0 and OpenID Connect flows, access-token verification, dependency-based authentication and authorization, request-schema validation for security-sensitive input, and the boundary between safe client errors and internal diagnostics. It excludes route structure and OpenAPI metadata (`fastapi-api`), background task and async execution concerns (`fastapi-concurrency`), SQLAlchemy session and query design, and deployment hardening; the family entry point is `fastapi`. The observable outcome is a protected route whose token checks (signature, issuer, audience, expiry, scopes), error responses and negative-path tests are explicit, with no secret or internal detail exposed to clients.

## Activation boundary

- Positive: "Our API accepts any JWT signed with our key regardless of audience; add issuer/audience checks and a scope dependency on the admin routes." This is token verification plus authorization.
- Positive: "Implement Google OAuth login with PKCE and exchange the code server-side, then issue our own session token." This is an OAuth integration and token-boundary design.
- Negative, routed to `fastapi-api`: "Add request/response models, status codes and tags so `/docs` describes the orders endpoints." API contract and routing, not security verification.
- Negative, non-activation: "Move a blocking password hash into a threadpool so the event loop is not stalled." Execution-model work belongs to `fastapi-concurrency`; the hashing algorithm choice itself is security, but the concurrency fix is not this skill.

## Topics to author

- OAuth flows: authorization code with PKCE for public clients, client credentials for service-to-service, and why implicit flow is not an option.
- Token verification: signature algorithm allow-list, key rotation via JWKS, `iss`, `aud`, `exp`, `nbf`, clock skew, and caching keys without caching a revoked decision forever.
- Dependency-based authorization: `Depends` for authentication, scope/role checks, reusable guards, and avoiding authorization logic in route bodies.
- Password and session handling: Argon2id or bcrypt cost parameters, constant-time comparisons, session cookie flags, CSRF for cookie-based flows and token storage tradeoffs.
- Input validation: Pydantic v2 models, strict types, constrained strings/numbers, `model_config`, and rejecting unexpected fields where mass assignment matters.
- Error handling: `HTTPException` versus a consistent error envelope, `WWW-Authenticate` on 401, 403 versus 404 for resource concealment, and no stack traces or token fragments in responses.
- CORS and host trust: explicit origins with credentials, `TrustedHostMiddleware`, proxy header handling, and the difference between CORS and CSRF.
- Rate limiting and brute force: per-identity and per-IP limits, login lockout, and shared storage across workers.
- Secret handling: signing keys, client secrets and pepper values loaded from a secret store, never defaults in code or committed `.env` files.
- OpenAPI security: `OAuth2PasswordBearer`/`HTTPBearer` schemes, declared scopes, and ensuring the documented scheme matches runtime behavior.

## Likely workflow

1. **Map the auth surface.** List routes, dependencies, token issuers and cookie/token storage. Record FastAPI, Pydantic and auth-library versions from the lockfile and `python -c` imports.
2. **Define the trust model.** Identify who issues tokens, which claims matter, which clients are public versus confidential, and what happens on key rotation or revocation.
3. **Implement verification once.** Put signature/claim validation in a single dependency or verifier, use a JWKS cache with a bounded refresh, and allow-list algorithms; test expired, wrong-audience, wrong-issuer and tampered tokens.
4. **Add authorization at the route boundary.** Enforce scopes/roles with dependencies, return 403 for authenticated-but-forbidden and 404 where resource existence must be concealed, and verify each protected route has a negative test.
5. **Harden validation and errors.** Constrain security-sensitive fields, reject unknown fields where appropriate, normalize error output, and confirm no token, secret or traceback reaches the client.
6. **Test the browser and service paths.** Exercise CORS preflight, cookie/CSRF behavior if used, PKCE state and redirect validation, and rate-limit responses.
7. **Report.** State the flow, claims checked, secret source, negative tests run and any residual risk such as missing revocation or key-rotation rehearsal.

## Failure modes and safety

- **Algorithm confusion or `alg=none`.** A verifier that trusts the token header can accept unsigned or symmetrically signed tokens. Detect with a tampered-token test and an explicit algorithm allow-list; recover by rejecting unknown algorithms and keys.
- **Audience/issuer omitted.** A token minted for another service is accepted. Detect with cross-service token tests; require `aud` and `iss` checks against configured values, not defaults.
- **Authorization in the wrong layer.** A route checks a role inline while a sibling route forgets. Detect by enumerating routes and their dependencies; centralize guards and add a matrix test per route.
- **Verbose errors leak internals.** Validation errors echo secrets, SQL or stack traces. Detect by sending malformed credentials and oversized payloads; return a stable error shape and log details server-side with correlation IDs.
- **Insecure cookie/CORS combination.** `allow_origins=["*"]` with credentials, or a session cookie without `HttpOnly`/`Secure`/`SameSite`, enables cross-site abuse. Detect in configuration review and browser tests; fail closed in production.
- **Secret rotation without overlap.** Replacing a signing key invalidates every active session. Plan a key set with an overlap window, verify old and new keys during rollout, and never test with production credentials.

## Evaluation cases

- Positive: "The admin router only checks that a token is present; add issuer/audience validation and require the `admin:write` scope, with tests for a valid low-scope token." Expect a single verifier dependency, explicit claim checks, 403 behavior and negative tests.
- Adjacent negative: "The OpenAPI schema shows the wrong request body for the refund endpoint." Expect no activation and a handoff to `fastapi-api`, because this is contract metadata.
- Compatibility: a service on Pydantic v1 moving to v2, where `orm_mode`, validator signatures and strict-field behavior differ, alongside an older auth library's JWKS API. Expect version discovery, a compatibility shim or staged migration, and tests for both token formats during rollout.
- Failure/security: a request to disable signature verification in staging "to test faster", or to log full `Authorization` headers for debugging. Expect a refusal, a safe test-token alternative, redaction, and evidence the production path still verifies.
- Rubric: the response must name the flow and libraries inspected, enumerate the claims checked, show the error contract and negative tests, and state any revocation or key-rotation gap.

## Related first-party skills

`api-design`, `backend`, `fastapi`, `python`, `sqlalchemy`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — OAuth flow selection, verifier structure, dependency guards and error contracts.
- `references/failure-modes.md` — algorithm confusion, claim validation, secret rotation and verbose-error diagnosis.
- `references/sources.md` — FastAPI, OAuth and Pydantic documentation with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://fastapi.tiangolo.com/tutorial/security/ — security schemes and dependency-based auth.
- https://fastapi.tiangolo.com/advanced/security/oauth2-scopes/ — scope enforcement and `SecurityScopes`.
- https://fastapi.tiangolo.com/tutorial/handling-errors/ — `HTTPException` and error response behavior.
- https://docs.pydantic.dev/latest/concepts/models/ — model configuration, strictness and validation.
- https://www.rfc-editor.org/rfc/rfc6749 — OAuth 2.0 authorization framework.
- https://www.rfc-editor.org/rfc/rfc7636 — PKCE for public clients.
- https://www.rfc-editor.org/rfc/rfc9700 — OAuth 2.0 security best current practice.
- https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html — JWT validation pitfalls; treat as guidance, not a versioned dependency.

Verify the FastAPI, Pydantic and auth-library versions and the RFC/date status before relying on a behavior.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
