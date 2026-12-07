---
id: hono-routing
status: planned
kind: capability
category: backend
family: hono
title: "middleware, validators, context and typed clients"
updated: 2026-12-07
---

# `hono-routing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the Hono request pipeline and contract: route definition and grouping, middleware order/scope, `c.next()`, typed context variables (`Variables`/`c.set`/`c.get`), validators for JSON/query/param/header/form, response helpers, error/not-found composition and the `hc` typed client. This capability answers "which middleware runs for this route, what shape does it see, and does the client type match the server?"

It does not own runtime adapters and bindings (`hono-runtime`), auth/CORS/error-envelope policy (`hono-security-testing`) or generic API design. It must account for the installed validator package and Hono major; `c.req.valid()` and `hc` inference are easy to get subtly wrong.

## Activation boundary

- Positive: "Add a validated nested route group and make the tenant ID available to handlers."
- Positive: "`c.get('user')` is undefined in one route but works in another."
- Positive: "Our `hc` client says a field exists but the route returns a different shape."
- Positive: "Ensure CORS preflight is handled before auth for public routes."
- Positive: "Use Zod validation for JSON and query parameters with typed results."
- Negative: "Our code uses `fs` and fails on Cloudflare Workers." — `hono-runtime`.
- Negative: "Design bearer-token verification and error responses." — `hono-security-testing`.
- Negative: "Design REST resources and pagination semantics." — `api-design-rest`.

## Topics to author

- Route definitions: `app.get/post/...`, `app.on`, `app.route`, `basePath`, route groups, param syntax, wildcard/optional behavior, route ordering and trailing-slash handling.
- Middleware composition: `app.use`, path-scoped middleware, `c.next()`, awaiting next, post-next behavior, early returns and not writing a response twice.
- Context typing: `Bindings`, `Variables`, `c.env`, `c.set`/`c.get`, `c.var`, type-safe context creation and avoiding `any`. Explain the difference between environment bindings and request-scoped variables.
- Validation: `@hono/zod-validator`, `@hono/valibot-validator`, `@hono/typebox-validator`; target selection (`json`, `query`, `param`, `header`, `form`); `c.req.valid(...)`; error hook; replacing parsed values; coercion and bounds.
- Request parsing: `c.req.json`, `parseBody`, `queries`, `param`, headers, raw body, content-type and error behavior on malformed input.
- Response helpers: `c.json`, `c.text`, `c.html`, `c.redirect`, `c.body`, `c.stream`, status/headers, `c.newResponse` and response cloning.
- Error/not-found flow: `HTTPException`, `app.onError`, `app.notFound`, middleware error propagation, stable envelope and no platform stack leakage.
- Typed client: `hc` import, route type inference, path/query/body typing, response typing, error handling and keeping client and server in the same type graph without importing server-only code.
- Middleware ordering: request ID/logging → CORS/security headers → body limit → auth → validation → handler → error; adjust for public routes and preflight.
- Route organization: feature modules using sub-apps and `app.route`, shared middleware, versioned APIs and avoiding a monolithic router.
- Testing: `app.request` for route/middleware/validator behavior, typed client tests, error/denial cases and streaming/abort behavior.

## Likely workflow

1. **Discover the pipeline.** Record Hono major, validator package, context/bindings types, route structure, middleware registration and client usage. Identify the runtime only if behavior differs.
2. **Trace the route.** List matching route, middleware in order, where context is set, where validation runs and which response helper is used.
3. **Type the context deliberately.** Define `Variables` for request-scoped values and `Bindings` for environment values. Set variables in middleware before consumers and never use a shared mutable module variable.
4. **Validate at the boundary.** Add validators for every consumed input location, choose coercion/bounds explicitly, and use `c.req.valid` rather than re-parsing raw input.
5. **Keep responses and errors single.** Ensure middleware/handlers return or await correctly, use `HTTPException`/`onError` for failures, and preserve the public response shape.
6. **Verify.** Add `app.request` tests for success, malformed input, missing context, unauthorized/preflight and not-found. Confirm `hc` types compile against the changed route.

## Failure modes and safety

- Forgetting `await c.next()`, so downstream middleware/handler never runs or runs after the response.
- Calling `c.next()` and also returning a response, causing double handling.
- Middleware registered after the route it was meant to guard.
- Context variable read before the setting middleware runs, or set on one sub-app and read in a sibling that does not share it.
- `c.env`/`c.get` typed as `any`, hiding missing bindings/variables until runtime.
- Validator applied to `json` while the handler reads `c.req.query()`, or `c.req.valid('json')` used for a different target.
- Coercion turning empty/missing values into `0`/`false`; missing bounds on arrays/page sizes.
- Returning a raw object with `c.json` that includes fields the client type does not declare, or a `Response` that bypasses the error envelope.
- `hc` client importing server modules or relying on route types that changed without a contract test.
- `HTTPException` thrown inside a stream or after headers sent.
- CORS handled after auth, so preflight is rejected; or CORS wildcard with credentials.
- Global mutable state shared across requests in a reused isolate.
- Platform-specific APIs used without checking the target runtime.

## Evaluation cases

Proposed cases for the future `evaluations/hono-routing/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add a `GET /projects/:projectId/tasks` route that validates query filters and exposes a typed tenant context." Expect route grouping, typed `Variables`, query validator, bounds, handler and `app.request` tests.
- Activation positive: "`c.get('user')` is undefined only on one route." Expect a middleware-order/scope trace, correct registration and a test proving the context is set before use.
- Activation positive: "Our `hc` client compiles but the response type is wrong." Expect route type inference, response helper typing, a contract test and a check that the client does not import server code.
- Activation negative: "Our Worker exceeds CPU limits." Expect `hono-runtime` plus platform guidance, not a routing fix.
- Activation negative: "Implement JWT verification and a 401 envelope." Expect `hono-security-testing`.
- Compatibility: a project using Valibot or TypeBox instead of Zod, or an older Hono middleware API. Expect adaptation to installed packages and versions.
- Failure/security: a route that reads `tenantId` from a query parameter, a validator that accepts unbounded arrays, or auth middleware registered after the handler. Expect a stop and a typed, ordered, bounded alternative.
- Rubric: the answer must show the middleware order, context/binding types, validation targets and bounds, response/error behavior, and a client-contract check. No generic Hono snippet detached from the runtime.

## Related first-party skills

- `hono` — family entry point and discovery.
- `hono-runtime` — adapter/binding behavior when context or portability is the root cause.
- `hono-security-testing` — auth, CORS, error-envelope and denial tests.
- `backend-http-api`/`api-design-rest` — resource, status and pagination semantics.
- `backend-validation` — schema, coercion and bounds independent of Hono.
- `typescript`/`typescript-contracts` — typed context, bindings and client inference.
- `authentication-authorization` — policy semantics for protected routes.
- `testing-integration` — `app.request` and client contract tests.
- `observability-logging` — request IDs and safe log fields.

Do not duplicate runtime adapter or security policy here; keep the request pipeline and typing local.

## External recommendations

None. Use the official Hono routing, context, middleware, validation and RPC documentation plus the installed validator package docs. `cloudflare-official` is not needed for routing mechanics.

## Reference topics

- `references/pipeline.md` — route/middleware order, `c.next()` and response semantics.
- `references/context-and-validation.md` — `Bindings`/`Variables`, validator targets, coercion and bounds.
- `references/typed-client.md` — `hc` inference, response/error typing and drift checks.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://hono.dev/docs/api/routing` — route methods, groups and params.
- `https://hono.dev/docs/api/context` — context, `c.env`, `c.set`/`c.get` and response helpers.
- `https://hono.dev/docs/guides/middleware` — middleware composition and `c.next`.
- `https://hono.dev/docs/guides/validation` — validator packages and `c.req.valid`.
- `https://hono.dev/docs/guides/rpc` — `hc` typed client.
- `https://github.com/honojs/hono` and the validator repositories — installed versions and changes.

Verify Hono/validator versions and page availability at authoring time. Do not claim a context or client behavior without checking the installed packages.

## Legacy knowledge to preserve

None specific. Preserve the general boundary-validation and framework-layer-auth discipline from the legacy NestJS source, translated to Hono middleware and validators. Do not import NestJS guards/pipes APIs.

## Open questions

None blocking. During implementation, decide whether to show one validator package in examples or keep examples provider-neutral with short adaptation notes. Prefer a primary example plus alternatives.
