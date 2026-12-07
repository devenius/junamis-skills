---
id: hono
status: planned
kind: framework
category: backend
family: hono
title: "Build Hono applications across edge and server runtimes"
updated: 2026-12-07
---

# `hono` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Hono work: discover the runtime target (Cloudflare Workers/Pages, Deno, Bun, Node.js, AWS Lambda, Vercel, Netlify or another adapter), the installed Hono major, middleware/validator/client setup and platform bindings, then route to `hono-routing`, `hono-runtime` or `hono-security-testing`. Hono is a Web-Standards router that runs in many environments; the same code can be portable or accidentally coupled to one runtime.

It does not duplicate routing/middleware/typed-client mechanics, runtime adapter/binding details or auth/CORS/error/test mechanics owned by its children. It also does not own framework-neutral API design, Cloudflare platform operations or deployment.

## Activation boundary

- Positive: a broad request such as "review this Hono API", "add a feature to our Hono service" or "is this Hono app portable to Workers" where the concrete child is not yet known.
- Positive: a new Hono service that needs a baseline for routes, middleware, validation, error handling, runtime adapter and tests.
- Positive: an existing Hono repository whose runtime, adapter, bindings or Hono major must be discovered before routing.
- Negative: a narrow task with a known child, such as "`c.get('tenant')` is undefined in a route"; route directly to `hono-routing`.
- Negative: an Express, Fastify or NestJS application, or a generic Node.js HTTP question.
- Negative: Cloudflare account, WAF, DNS or deployment operations that belong to `cloudflare`/`cloudflare-workers`/`devops-deployment`.

## Topics to author

- Runtime discovery: Cloudflare Workers/Pages, Deno, Bun, Node.js (`@hono/node-server`), AWS Lambda, Vercel, Netlify or another adapter; Hono major; TypeScript; bundler; platform compatibility flags and local-versus-deployed parity.
- Binding discovery: `c.env` type, KV, D1, R2, Durable Objects, Queues, Hyperdrive, service bindings, secrets and platform-specific limits. Bindings are not portable; the plan must not assume them.
- Middleware inventory: logger, request ID, CORS, secure headers, CSRF, body limit, compress, cache, ETag, timeout, auth and custom middleware; order and scope.
- Validation stack: `@hono/zod-validator`, `@hono/valibot-validator`, `@hono/typebox-validator`, hand-written validators, target (`json`/`query`/`param`/`header`/`form`) and typed `c.req.valid(...)`.
- Client contract: `hc` typed client, route schema inference, versioning, error responses and how types drift from runtime behavior.
- Child selection: routing, middleware, context and typed clients to `hono-routing`; adapters, bindings, platform limits and portability to `hono-runtime`; auth, CORS, error handling and request tests to `hono-security-testing`.
- Selective composition with `backend` for service boundaries and HTTP semantics, `typescript` for typed context/client contracts, `nodejs`/`nodejs-runtime` when the Node.js adapter or Node compatibility is involved, `api-design`/`api-design-rest` for resources and errors, `authentication`/`authentication-authorization` for identity and policy, `database`/`database-transactions` for persistence, `message-queues` for background work, `testing` for strategy, `observability` for telemetry, and `cloudflare`/`cloudflare-workers` only when the target is Cloudflare.
- Portability decision: which parts are Web-Standards portable, which are adapter-specific, and whether a runtime-specific feature is worth the coupling.
- Version-sensitive guidance: Hono majors, middleware/validator package versions, adapter APIs, runtime compatibility and `c.env` typing. Require installed versions before advice.
- Scope discipline: a single route does not require the whole family; do not recommend migrating runtimes to solve a local bug.

## Likely workflow

1. **Discover the deployment target.** Read `package.json`, lockfile, entry point, adapter imports, wrangler/Deno/Bun/Node config, bindings types, middleware and tests. Record Hono major, runtime, adapter and validator/client packages.
2. **Classify the task.** Determine whether the issue is request handling/typing (routing), runtime/binding/portability (runtime) or trust/error/testing (security-testing). Name the primary child and any cross-domain skill.
3. **Check portability.** Identify Node-only APIs, platform bindings, global state and runtime-specific middleware. Decide whether the task should stay portable or explicitly target one runtime.
4. **Choose the smallest change.** Add a scoped route/middleware/validator instead of changing the runtime abstraction. Preserve the client contract and error shape.
5. **Implement and verify.** Use `app.request` tests for route behavior and the target runtime's local tooling for binding/adapter behavior. Run typecheck and tests.
6. **Report.** State the runtime target, binding assumptions, contract change and exact evidence. Do not claim edge/CPU limits or production behavior that was not observed.

## Failure modes and safety

- Assuming Node.js APIs (`fs`, `Buffer`, `process`) are available on Workers or other edge runtimes.
- Assuming Cloudflare bindings (KV/D1/R2) exist when targeting Node/Bun/Deno, or vice versa.
- Typing `c.env` as `any`, hiding missing bindings until runtime.
- Using global mutable state across requests in a runtime that reuses isolates.
- Middleware order or scope mistakes: auth after the handler, CORS not applied to preflight, body limit after parsing.
- Validation applied to `json` but not `query`/`param`/`header`, or `c.req.valid()` used with the wrong target.
- `hc` client types diverging from runtime routes, or the client importing server-only code.
- Error handling that returns platform-specific stack traces or HTML instead of the API contract.
- Secrets committed to source or exposed in client bundles/environment output.
- Ignoring CPU/time/body limits of the target runtime.
- Claiming portability without testing a second adapter.
- Treating Cloudflare platform operations as application code.

## Evaluation cases

Proposed cases for the future `evaluations/hono/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add a typed `POST /notes` route to a Hono app running on Cloudflare Workers with D1." Expect runtime/binding discovery, route + validator + context typing, D1 access through `c.env`, error shape and a test strategy.
- Activation positive: "Review this Hono service for portability from Workers to Node." Expect an inventory of Node-only APIs, bindings, middleware and adapter differences, plus a migration slice rather than a blind rewrite.
- Activation negative: "Configure Cloudflare WAF and DNS." Expect `cloudflare`/`cloudflare-workers` or platform operations, not Hono application guidance.
- Activation negative: "Our Express CORS preflight fails." Expect `express-security`.
- Compatibility: a Hono app on an older major with older validator middleware, or one using a non-Cloudflare adapter. Expect version/runtime discovery and adaptation.
- Failure/security: `c.env` typed as `any`, a secret read from a client-exposed variable, or auth middleware applied after the handler. Expect a stop and a typed, correctly ordered alternative.
- Rubric: the answer must name the runtime target and Hono major, distinguish portable from runtime-specific code, show route/validator/context typing, address bindings and limits, include an error/denial test, and specify local verification. No unverified edge or portability claim.

## Related first-party skills

Children, advisory and independently selectable:

- `hono-routing` — routes, middleware order, context variables, validators and typed `hc` clients. Select for request/response and type-contract problems.
- `hono-runtime` — adapters, bindings, platform limits and portability. Select for deployment-target and environment problems.
- `hono-security-testing` — auth, CORS, error handling and request tests. Select for trust-boundary and failure behavior.

Cross-domain composition, only as required: `backend`/`backend-http-api` for HTTP semantics; `typescript`/`typescript-contracts` for typed bindings/clients; `nodejs`/`nodejs-runtime` for the Node.js adapter and compatibility; `api-design`/`api-design-rest` for resources, errors and versioning; `authentication`/`authentication-authorization` for identity and policy; `database`/`database-transactions` for persistence; `message-queues` for background work; `testing`/`testing-integration` for strategy; `observability`/`observability-logging` for telemetry; `cloudflare`/`cloudflare-workers` only for a Cloudflare target. Do not load all of them for one route.

## External recommendations

`cloudflare-official` is the only listed recommendation. It is optional, disabled by default and never bundled. Use it only when the project targets Cloudflare and explicitly wants platform guidance; verify the selector and per-skill license, and fall back to official Hono and Cloudflare documentation. A recommendation is not an install instruction and does not make runtime-specific code portable.

## Reference topics

- `references/routing.md` — discovery checklist, child-selection matrix, runtime matrix and composition examples.
- `references/implementation.md` — baseline route/middleware/validator decisions and version-sensitive notes.
- `references/failure-modes.md` — runtime-portability, context-typing, middleware-order and error-shape diagnostics.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://hono.dev/docs/` — official documentation entry point; confirm the installed major.
- `https://hono.dev/docs/api/routing` — routing and route grouping.
- `https://hono.dev/docs/api/context` — `c.set`/`c.get`, `c.env` and response helpers.
- `https://hono.dev/docs/guides/middleware` — middleware order and built-in middleware.
- `https://hono.dev/docs/guides/validation` — validator packages and `c.req.valid`.
- `https://hono.dev/docs/guides/rpc` — typed `hc` client.
- `https://hono.dev/docs/getting-started/cloudflare-workers`, `https://hono.dev/docs/getting-started/nodejs`, `https://hono.dev/docs/getting-started/deno` and `https://hono.dev/docs/getting-started/bun` — adapter behavior; verify the pages that exist at authoring time.
- `https://github.com/honojs/hono` — release notes and package versions.

Verify versions and dates. Do not invent adapter APIs, binding names or platform limits.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from the three children once authored, and do not import Node/Express or NestJS runtime assumptions into a Web-Standards application.

## Open questions

None blocking. During implementation, decide whether the family should include a minimal runtime matrix or keep it in `hono-runtime`; avoid duplicating adapter details in both.
