---
id: express-routing
status: planned
kind: capability
category: backend
family: express
title: "routers, middleware order, request lifecycle and validation"
updated: 2026-12-07
---

# `express-routing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the Express request path: `app`/`Router` composition, mounting and prefixes, middleware registration order, parameter and body parsing, route matching, async handler behavior, validation placement, 404 handling and the transition to error middleware. This capability answers "which code runs for this request, in what order, and with what parsed input?"

It does not own the trust-boundary configuration (CORS, auth, proxy trust, body limits as a security control, error leakage) — that is `express-security` — or shutdown, logging and scaling, which belong to `express-production`. It adapts to the installed Express major because v4 and v5 differ in async error propagation, path syntax and removed APIs.

## Activation boundary

- Positive: "Our auth middleware runs after the route handler for `/admin`; why?"
- Positive: "Add nested routers for `/organizations/:orgId/projects` and preserve parent params."
- Positive: "A rejected promise in an async handler hangs the request instead of returning 500."
- Positive: "Validate query filters and coerce pagination without losing the parsed values."
- Positive: "Our 404 handler catches API routes but also swallows static assets."
- Negative: "Configure CORS for credentialed browser requests" — `express-security`.
- Negative: "Add graceful shutdown and structured logging" — `express-production`.
- Negative: "Design the REST resource model and status codes" — `api-design-rest`.

## Topics to author

- App and router composition: `express.Router`, `app.use(path, router)`, `router.use`, `mergeParams`, mounting order, nested prefixes and route-specific middleware.
- Middleware order: application-level versus router-level, pre-route versus post-route, the terminal 404 handler and the four-argument error handler placed last. Include a concrete trace of a request through the stack.
- Express major differences: v4 async handlers require explicit `next(err)`/wrappers; v5 forwards rejected promises and changes path syntax; removed methods and response signatures. Require the installed major before recommending a pattern.
- Path and parameter semantics: named params, optional/wildcard patterns, regex constraints, decoding, duplicate query keys, arrays, and path-to-regexp version differences.
- Body and query parsing: `express.json`/`express.urlencoded` options, raw body, content-type handling, `req.query` parser configuration, and where parsed values are stored.
- Validation: schema location, validating `body`/`query`/`params`/`headers`, replacing parsed values safely, coercion and bounds, unknown-field policy, and returning a machine-readable validation error.
- Async control flow: promises, `next(err)`, avoiding double responses, timeouts, cancellation signals and not mixing callbacks with `await`.
- Responses: status codes, JSON shape, `Location`, pagination, content negotiation, `HEAD`/`OPTIONS`, streaming and ending the response exactly once.
- Route organization: resource routers, versioning, health/meta routes, static/upload routes, route conflict detection and feature modules without importing a framework.
- Testing: `supertest` (or equivalent) against the real app/router, middleware-order assertions, validation failure, 404 and async error cases.

## Likely workflow

1. **Discover the version and graph.** Record Express major, module system, app entry point, router mounts, parser configuration, validator and test setup.
2. **Trace the affected path.** List the middleware and handlers that run for the method/path, in order, including router-level middleware and the 404/error terminals.
3. **Fix the lifecycle, not just the handler.** Move middleware, add the missing parser/validator, wrap or convert async handlers for the installed major, and ensure errors reach the error middleware once.
4. **Define the input contract.** Validate and coerce at the boundary; do not trust `req.body`/`req.query` shapes deeper in the stack. Keep validation errors distinct from domain errors.
5. **Protect response semantics.** Return the intended status and shape, avoid leaking internal fields, and make sure only one code path responds.
6. **Verify.** Add HTTP tests for success, malformed input, unknown route, async rejection and method mismatch. Run the project's tests and report the exact command.

## Failure modes and safety

- Middleware registered after the route it was meant to protect; or a router mounted at the wrong prefix so a path is shadowed.
- In Express 4, an async handler rejects and the request hangs because the error never reaches `next`.
- Error middleware declared with three arguments, so Express treats it as normal middleware, or registered before routes.
- Sending a response and then calling `next()`, causing double-send warnings or corrupted output.
- `express.json()` missing for a JSON route, or a global parser rejecting a route that needs raw body.
- Validation assigned to a local variable but the handler still reads the original unvalidated `req.body`.
- Coercion that turns missing values into `0`/`false`, or accepts unbounded arrays and page sizes.
- Route patterns that changed between path-to-regexp versions, or optional params that no longer match.
- `mergeParams` omitted in a nested router, so `:orgId` is unavailable.
- The 404 handler placed before later routes, or a catch-all route intercepting assets and health checks.
- Unbounded synchronous work in the request path.

## Evaluation cases

Proposed cases for the future `evaluations/express-routing/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Our `requireAuth` middleware is skipped for `PATCH /users/:id`." Expect a middleware-order trace, the corrected mount/registration, and a test proving unauthorized requests are rejected.
- Activation positive: "Nested project routes cannot see `:orgId`." Expect `mergeParams`, mount structure and a test for the nested path.
- Activation positive: "Express 4 async handlers hang on rejection." Expect a version-aware fix (wrapper/`next(err)` or an upgrade decision), not v5-only advice.
- Activation negative: "Browser preflight fails because CORS is missing." Expect `express-security`.
- Activation negative: "We need to drain requests on SIGTERM." Expect `express-production`.
- Compatibility: an Express 4 app with custom async wrappers or a proposed Express 5 migration. Expect explicit version handling and a focused compatibility test.
- Failure/security: a handler that reads `req.query.limit` without a bound, or validates only the body while trusting `req.params.id` for authorization. Expect a stop and a validated, bounded contract.
- Rubric: the answer must show the actual middleware order, name the installed Express major, validate all relevant input locations, preserve single-response semantics, and include HTTP-level failure tests. No generic Express snippet detached from the project.

## Related first-party skills

- `express` — family entry point and discovery.
- `express-security` — auth middleware, CORS, proxy trust, body limits and error leakage; coordinate where routing meets the trust boundary.
- `express-production` — shutdown, logging, health and scaling.
- `backend-http-api` — resource routing, status codes and pagination semantics.
- `api-design-rest` — public API contract design.
- `backend-validation` — schema, coercion and bounds independent of Express.
- `typescript-contracts` — typed request/response contracts if TypeScript is used.
- `nodejs` — event loop, promises and process behavior.
- `testing-integration` — HTTP test strategy.

Do not restate CORS/auth configuration or REST resource design here; link to the owning skill and apply only the routing adaptation.

## External recommendations

None. Use the official Express routing, middleware, error-handling and API-reference pages at the installed major. No external middleware is assumed.

## Reference topics

- `references/request-lifecycle.md` — middleware order, router mounts, async flow and terminal handlers.
- `references/validation.md` — location coverage, coercion, unknown fields and error shape.
- `references/v4-v5.md` — behavior differences that affect routing and async errors.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://expressjs.com/en/guide/routing.html` — routing and `express.Router`.
- `https://expressjs.com/en/guide/using-middleware.html` — middleware order and router-level middleware.
- `https://expressjs.com/en/guide/error-handling.html` — async errors and the four-argument handler.
- `https://expressjs.com/en/4x/api.html` and `https://expressjs.com/en/5x/api.html` — version-specific `req`/`res`/router behavior.
- `https://expressjs.com/en/guide/migrating-5.html` — path syntax, async errors and removed APIs.
- `https://github.com/expressjs/express` — release notes.

Verify the installed major and documentation date. Do not claim a behavior that belongs only to the other major.

## Legacy knowledge to preserve

None specific. Preserve the general Node.js discipline of not blocking the event loop and not trusting unvalidated input; both are relevant but owned by `nodejs` and `backend-validation`.

## Open questions

None blocking. During implementation, decide whether to include a small async-wrapper example for Express 4 or describe the pattern without endorsing a package. Avoid adding a dependency recommendation.
