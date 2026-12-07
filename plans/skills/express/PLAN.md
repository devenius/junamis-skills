---
id: express
status: planned
kind: framework
category: backend
family: express
title: "Build Express APIs and services"
updated: 2026-12-07
---

# `express` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Express work: discover the installed Express major, runtime, module system, validation, auth, data layer and deployment shape, then route to `express-routing`, `express-security` or `express-production` as the task requires. Express is a minimal HTTP framework; most production behavior comes from middleware choices, so the family's main job is to prevent generic advice from ignoring the project's actual middleware stack.

It does not duplicate the routing/middleware-order mechanics, the security middleware design or the shutdown/scaling mechanics owned by its children. It also does not own framework-neutral API design, database transactions, authentication protocols or deployment pipelines.

## Activation boundary

- Positive: a broad request such as "review this Express API", "add a feature to our Express service" or "is this Express app production-ready" where the concrete child is not yet known.
- Positive: a new Express service that needs a baseline for routing, validation, error handling, security, configuration and tests.
- Positive: an existing Express repository whose major version, middleware stack or runtime must be discovered before routing.
- Negative: a narrow task with a known child, such as "our auth middleware runs after the route handler"; route directly to `express-routing` or `express-security`.
- Negative: a NestJS, Fastify or Hono application, or a general Node.js HTTP question that belongs to `nodejs`/`backend`.
- Negative: a request to choose a database, identity provider, message broker or hosting platform.

## Topics to author

- Stack discovery: Express major (the v4/v5 behavior differences matter), Node.js runtime, CommonJS versus ESM, TypeScript or JavaScript, package manager, framework wrappers and whether the app is embedded in another server.
- Middleware inventory: body parsers and limits, cookie parser, session store, CORS, helmet, compression, proxy trust, static files, logging, rate limiting, auth and validation. Record registration order because order is behavior.
- Routing discovery: app-level versus router-level mounting, global prefix, route parameter syntax, async handler style, 404 handling, error middleware and versioning.
- Validation stack: Zod, Joi, `express-validator`, JSON Schema, TypeBox or hand-written checks; where validation runs and whether the parsed result replaces `req.body`/`req.query`.
- Data and service discovery: ORM/query builder, connection lifecycle, transaction style, cache, broker and whether handlers call services or embed queries.
- Child selection: request lifecycle, middleware and validation to `express-routing`; auth, CORS, proxy trust, body limits and error responses to `express-security`; shutdown, logging, testing, scaling and health to `express-production`.
- Selective composition with `backend` for service boundaries and HTTP semantics, `nodejs` for process/runtime behavior, `typescript` for typed handlers and contracts, `api-design`/`api-design-rest` for resources and error envelopes, `authentication`/`authentication-authorization` for identity and policy, `database`/`database-transactions` for data invariants, `message-queues` for async work, `testing` for strategy, and `observability` for logs, metrics and traces.
- Version-sensitive guidance: v4 versus v5 async error propagation, path-to-regexp syntax, removed APIs, built-in parsers and router behavior. Require the installed major before giving migration advice.
- New-app baseline versus existing-app preservation: prefer the project's conventions and the smallest middleware set that satisfies the requirement.
- Evidence: route table, middleware order, validation coverage, error shape, test command and what was not exercised.

## Likely workflow

1. **Discover the app.** Read `package.json`, lockfile, entry point, app/router modules, middleware registration, environment handling, test scripts and deployment manifests. Record Express major, Node major, module system, adapter/embedded server and data stack.
2. **Classify the task.** Determine whether the problem is request lifecycle (routing), trust boundary (security) or operation (production). Name the primary child and any cross-domain skill that owns the underlying decision.
3. **Trace the request path.** For the affected route, list middleware in execution order, where validation and auth occur, how errors reach the error handler and what response shape results.
4. **Choose the smallest change.** Add or reorder only the middleware needed, preserve existing public contracts, and avoid introducing a new framework layer to solve a local bug.
5. **Implement and verify.** Add success, validation, unauthorized and failure tests at the HTTP boundary. Run the project's lint, typecheck and tests.
6. **Report.** State the route/middleware change, the security and operational impact, the exact evidence and any version-dependent risk.

## Failure modes and safety

- Assuming v5 behavior in a v4 app (or the reverse), especially automatic async error forwarding, path syntax and removed response APIs.
- Middleware registered after routes, so auth, parsing or CORS never runs for the affected endpoints.
- Validation applied to `req.body` but not `req.query`/`req.params`, or a parsed/coerced value discarded instead of used.
- Error middleware with the wrong arity, registered before routes, or sending a response after headers are sent.
- `trust proxy` enabled globally, allowing spoofed IPs and bypassing rate limits or secure-cookie decisions.
- Body limit absent on JSON, URL-encoded or multipart routes; uncontrolled file upload.
- CORS configured by reflecting any origin with credentials.
- Authentication treated as authorization; a valid session does not prove access to the requested record.
- In-memory sessions or rate limits that break with multiple replicas.
- Blocking the event loop with synchronous crypto, large JSON serialization or unbounded loops.
- Claiming production readiness without checking shutdown, health and logging.

## Evaluation cases

Proposed cases for the future `evaluations/express/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add a validated `POST /orders` endpoint to our Express API and return a consistent error shape." Expect discovery of Express major and validation stack, routing/validation design, error-handler placement and HTTP tests.
- Activation positive: "Review this Express service before we expose it to the internet." Expect a middleware/order inventory, a security and production gap list routed to the correct children, and prioritized fixes rather than a rewrite.
- Activation negative: "Our NestJS guard is not applied to a new controller." Expect `nestjs-security`, not `express`.
- Activation negative: "Choose between Postgres and DynamoDB for this domain." Expect `database`/`database-modeling`.
- Compatibility: an Express 4 app with custom async wrappers or an Express 5 migration candidate. Expect version discovery and a focused compatibility assessment, not a blanket upgrade.
- Failure/security: a proposal to set `app.set('trust proxy', true)`, disable body limits, or return `err.stack` to clients. Expect a stop and a scoped, safe alternative.
- Rubric: the answer must name the installed Express major and middleware stack, describe the request path, select children with reasons, include a security-negative test, and specify a measurable verification. It must not assume TypeScript, a specific validator or a specific deployment platform.

## Related first-party skills

Children, advisory and independently selectable:

- `express-routing` — routers, mount order, request lifecycle, params/query/body parsing and validation. Select for route structure and "middleware does not run" problems.
- `express-security` — error responses, auth middleware, CORS, body limits and proxy trust. Select for trust-boundary and failure-shape problems.
- `express-production` — graceful shutdown, logging, testing, health and scaling. Select for operational readiness.

Cross-domain composition, only as required: `backend`/`backend-http-api` for HTTP semantics; `nodejs`/`nodejs-runtime` for process and event-loop behavior; `typescript`/`typescript-contracts` for typed handlers; `api-design`/`api-design-rest` for resources, pagination and errors; `authentication`/`authentication-authorization` for identity and policy; `database`/`database-transactions` for persistence; `message-queues` for background work; `testing`/`testing-integration` for strategy; `observability`/`observability-logging` for telemetry. Do not load all of them for one route.

## External recommendations

None. Use the official Express documentation, the v4/v5 API reference and the migration guide at the installed version. No community middleware recommendation is bundled or assumed.

## Reference topics

- `references/routing.md` — discovery checklist, v4/v5 differences, child-selection matrix and composition examples.
- `references/implementation.md` — baseline middleware order, validation placement and error-handling conventions.
- `references/failure-modes.md` — order, async-error, proxy, body-limit and shutdown diagnostics.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://expressjs.com/` — official documentation entry point.
- `https://expressjs.com/en/4x/api.html` and `https://expressjs.com/en/5x/api.html` — version-specific API reference; confirm the installed major before citing behavior.
- `https://expressjs.com/en/guide/routing.html` — routing and router mounting.
- `https://expressjs.com/en/guide/using-middleware.html` — middleware order and error middleware.
- `https://expressjs.com/en/guide/error-handling.html` — error propagation and async behavior.
- `https://expressjs.com/en/guide/migrating-5.html` — v4-to-v5 differences; verify against the installed release.
- `https://expressjs.com/en/advanced/best-practice-security.html` and `https://expressjs.com/en/advanced/best-practice-performance.html` — baseline guidance, not a complete security program.
- `https://github.com/expressjs/express` — release notes and compatibility evidence.

Verify version and access date at authoring time. Do not invent middleware behavior or claim a version is current.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from the three children once authored, and do not reintroduce framework-specific claims from unrelated legacy Node.js material.

## Open questions

None blocking. During implementation, decide whether the family should carry a minimal baseline middleware example; if so, keep it version-neutral and delegate exact security configuration to `express-security`.
