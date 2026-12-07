---
id: express-security
status: planned
kind: capability
category: backend
family: express
title: "errors, auth, CORS, body limits and proxy trust"
updated: 2026-12-07
---

# `express-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the Express trust boundary and failure behavior: authentication and authorization middleware, CORS policy, body and upload limits, trusted proxy configuration, secure cookies, CSRF, security headers, rate limiting and the centralized error handler that turns failures into safe responses. This capability answers "who is allowed to call this, what may they send, and what does the client learn when it fails?"

It does not own credential protocol design (`authentication-*`), authorization policy modeling (`authentication-authorization`), generic web security (`security-web-security`) or the routing mechanics themselves (`express-routing`). It owns the Express-specific placement and configuration of those decisions, including the difference between an auth middleware that runs and an authorization check that actually scopes the resource.

## Activation boundary

- Positive: "Configure CORS for our SPA with cookies without allowing every origin."
- Positive: "Add JWT authentication and per-resource authorization to these Express routes."
- Positive: "Limit JSON and multipart uploads and return a safe 413 instead of crashing."
- Positive: "Our rate limiter sees the proxy IP for every request."
- Positive: "Validation errors and unexpected exceptions return different shapes and leak stack traces."
- Negative: "Design an OAuth/OIDC login flow" — `authentication-oauth-oidc`.
- Negative: "The router is mounted after the auth middleware" — `express-routing` for order mechanics.
- Negative: "Add graceful shutdown and structured request logs" — `express-production`.

## Topics to author

- Authentication middleware: session/cookie versus bearer token, Passport or custom middleware, attaching a typed principal, rejecting before route work, and avoiding auth logic in controllers.
- Authorization: role/permission checks, resource ownership and tenant scoping after loading the record, middleware versus handler-level decisions, and preventing an authenticated user from accessing another tenant's ID.
- CORS: allowlist, credentials, methods/headers, preflight, `Vary: Origin`, same-origin deployment, and why reflecting arbitrary origins with credentials is unsafe.
- Body and upload limits: `express.json`/`urlencoded` limits, multipart parser limits (files, fields, size), streaming uploads, temporary storage and 413 behavior. Limits belong at the edge as well as in Express.
- Proxy trust: `app.set('trust proxy', ...)`, hop counts versus boolean, forwarded-header parsing, interaction with secure cookies, rate limiting and request IP logging. Explain the spoofing risk of trusting all hops.
- Cookies and sessions: `HttpOnly`, `Secure`, `SameSite`, domain/path, signed cookies, session store, fixation and rotation. Avoid in-memory stores in multi-replica deployments.
- CSRF: when cookie-based auth needs it, token strategy, same-site behavior, and why bearer tokens in headers are not automatically CSRF-safe if the app also accepts cookies.
- Security headers: helmet/CSP, HSTS, frame options, MIME sniffing, referrer policy and the tradeoffs of a strict CSP. Verify the middleware version.
- Rate limiting and abuse controls: key selection behind a proxy, shared store for replicas, per-route limits, 429 shape, and not using rate limiting as the only auth control.
- Error handling: a single error middleware, mapping validation/domain/auth errors to statuses, stable envelopes, redaction of stack/SQL/secrets, `headersSent` handling, and correlation IDs.
- Input trust: never trust `req.body`, `req.query`, `req.params` or headers for identity/tenant/role; parameterized queries belong to the data layer.
- Testing: unauthenticated, wrong-role, wrong-tenant, malformed/oversized body, bad origin/preflight, proxy-header spoofing and error-leak tests.

## Likely workflow

1. **Discover the trust boundary.** Record Express major, auth mechanism, session/cookie use, CORS configuration, proxy topology, body/upload middleware, rate limiter, security headers and existing error handler.
2. **Model the decision.** Separate authentication, authorization and tenancy. Identify the resource load and the exact deny condition before modifying middleware.
3. **Place controls in order.** Parsing/limits before validation; authentication before authorization; authorization before handler side effects; error middleware last. Do not duplicate the same check in several layers without a reason.
4. **Configure safe defaults.** Allowlisted origins, explicit body/upload bounds, secure cookies, minimal trusted proxy hops and a redacted error envelope. Keep development conveniences out of production configuration.
5. **Handle failure.** Map each error class to a status and message; log the internal detail with a correlation ID; return nothing that reveals stack traces, SQL, secrets or whether a protected resource exists beyond policy.
6. **Verify with abuse cases.** Send malformed, oversized, unauthenticated, wrong-tenant and spoofed-proxy requests. Run the HTTP suite and report which controls were exercised.

## Failure modes and safety

- CORS reflecting any origin while allowing credentials; or wildcard `*` with cookies.
- `trust proxy` set to `true` behind an untrusted hop, letting clients spoof `X-Forwarded-For` and bypass rate limits or secure-cookie decisions.
- Body or multipart limits omitted, enabling memory exhaustion or disk filling.
- Auth middleware authenticates but the handler never checks resource ownership; IDOR.
- Tenant/user ID taken from the body or an unsigned header.
- Session secret default, cookie without `HttpOnly`/`Secure`/`SameSite`, or session stored in process memory across replicas.
- Bearer token accepted from a query parameter and logged by proxies.
- Error handler returns `err.stack`, SQL text or internal IDs; or converts every error to 500 and hides validation details.
- `headersSent` not checked, causing a second response attempt.
- Rate limiting keyed on a spoofable IP or implemented per-process without shared state.
- CSRF protection missing for cookie-authenticated state changes.
- Security headers assumed sufficient without a CSP appropriate to the app.
- Tests that only cover the happy path and never assert denial.

## Evaluation cases

Proposed cases for the future `evaluations/express-security/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Set up CORS for `app.example.com` with credentials and make sure preflight works." Expect an explicit allowlist, correct methods/headers, `Vary`, no wildcard-with-credentials, and an origin-denial test.
- Activation positive: "A valid user can read another tenant's invoice by changing the ID." Expect resource-level authorization, tenant scope from the principal, a deny test and a note that middleware order alone is insufficient.
- Activation positive: "Return consistent JSON errors for validation, auth, not-found and unexpected failures without leaking internals." Expect an error taxonomy, single error middleware, redaction and tests for each class.
- Activation negative: "Our route handler is registered before the parser." Expect `express-routing`.
- Activation negative: "Implement refresh-token rotation and device sessions." Expect `authentication-sessions`, with only the Express cookie integration here.
- Compatibility: an Express 4 app with an older helmet/CORS version, or an app behind a CDN with multiple proxy hops. Expect version and topology discovery before config.
- Failure/security: a proposal to set `trust proxy` to `true`, allow all origins with credentials, skip body limits, or return stack traces. Expect a stop and a scoped alternative.
- Rubric: the answer must name the actual auth and proxy topology, distinguish authentication from authorization, set explicit limits and origins, define the error envelope and redaction, and include denial/abuse tests. No unsupported security guarantee.

## Related first-party skills

- `express` — family entry point and discovery.
- `express-routing` — middleware order, parsers and route matching; coordinate rather than duplicate.
- `express-production` — logging, shutdown, health and scaling; proxy trust affects both.
- `authentication`/`authentication-authorization` — identity and policy models.
- `authentication-sessions`, `authentication-service-auth`, `authentication-oauth-oidc` — protocol specifics.
- `security-web-security` — generic CORS/CSRF/header/rate-limit guidance.
- `security-secrets` — session/JWT secret handling and rotation.
- `api-design-rest` — error status and envelope semantics.
- `database-security` — tenant/row-level enforcement behind the middleware.
- `observability-logging` — security audit events and redaction.
- `testing-integration` — HTTP security tests.

Do not rewrite the credential protocol or policy engine; this capability owns enforcement points and Express configuration.

## External recommendations

None. Use the official Express security best-practices page, the relevant middleware documentation at installed versions, and first-party authentication/security skills. Express's own best-practices page is a baseline, not a complete security program.

## Reference topics

- `references/trust-boundary.md` — auth/authz/tenancy, middleware placement and resource checks.
- `references/edge-controls.md` — CORS, body/upload limits, proxy trust, cookies, CSRF, headers and rate limits.
- `references/errors.md` — taxonomy, envelope, redaction and `headersSent` behavior.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://expressjs.com/en/advanced/best-practice-security.html` — baseline security guidance; verify scope and date.
- `https://expressjs.com/en/guide/error-handling.html` — error propagation and safe handlers.
- `https://expressjs.com/en/4x/api.html#app.set` and the 5.x equivalent — `trust proxy` and application settings.
- `https://expressjs.com/en/resources/middleware/cors.html` — CORS options; verify installed middleware version.
- `https://expressjs.com/en/resources/middleware/body-parser.html` — parser limits and behavior.
- `https://expressjs.com/en/resources/middleware/session.html` — session configuration and stores.
- `https://github.com/expressjs/express` and the middleware repositories — release notes.

Verify every middleware version and URL at authoring time. Do not state that a configuration is secure without testing the relevant abuse case.

## Legacy knowledge to preserve

None specific in the legacy NestJS source. Preserve the general rule that auth belongs in framework middleware/guards rather than business services, and that validation must run at the boundary. Do not import NestJS-specific APIs into Express guidance.

## Open questions

None blocking. During implementation, decide whether to recommend a specific session store or rate-limit store; prefer requirements and project-native options over vendor coupling.
