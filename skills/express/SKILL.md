---
name: express
description: "Build and review Express APIs and services: discover the installed Express major (4 vs 5), Node runtime, module system and middleware stack, then make the smallest change with an HTTP-level test. Use for broad Express work such as a new service baseline, a production-readiness review, or a request that spans routing, security and operations. Routes narrow problems to the express-routing, express-security or express-production child. Does not own generic API design, authentication protocols, databases or deployment platforms."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: express
  category: backend
  kind: framework
---

# Express

Express is a thin routing and middleware layer, not a complete framework. Almost every production behavior comes from the order and configuration of middleware you or a dependency registered. This means two Express apps of the same version can behave completely differently, and advice that ignores the actual stack will usually be wrong. The family entry point exists to inventory that stack first, then route the work to the child that owns it.

## Purpose and activation

Activate when the task is:

- broad: "review this Express API", "add a feature to our Express service", "is this app production-ready";
- a new Express service that needs a baseline for parsing, validation, error handling, security, configuration and tests;
- an existing repository whose Express major, middleware stack or runtime must be discovered before any advice;
- a change that crosses routing, the trust boundary and operations, where the primary child is not obvious;
- a migration or upgrade question that begins with "which Express version are we on?".

Outcome: a recorded stack inventory, a primary child selected with reasons, a scoped change, and evidence from an HTTP test that exercises the real app. A broad request is not permission to rewrite the middleware stack.

## When not to use

- The framework is NestJS, Fastify, Hono or Koa: use the matching framework skill, or `nodejs` for a plain HTTP question.
- The task is narrowly about routers, middleware order, params or validation: use `express-routing`.
- The task is narrowly about authn/authz middleware, CORS, body limits, proxy trust or error leakage: use `express-security`.
- The task is narrowly about shutdown, logging, health, clusters or load: use `express-production`.
- The task is generic HTTP semantics, resource naming, pagination or error envelopes: use `backend-http-api` or `api-design`.
- The task is choosing a database, identity provider, broker or hosting platform: use `database`, `authentication`, `message-queues` (planned) or `devops`.
- Users are failing in production right now: stabilise and roll back with `reliability-incident-response` first.

## Project discovery

Read the repository before recommending anything.

| Area | Evidence |
|---|---|
| Express major | `package.json`, lockfile and resolved `express` version. 5.3.0 is the stable `latest` release (2026-10-09); 4.22.3 is `latest-4` (2026-09-14). v4 and v5 differ in async errors, path syntax and removed APIs. |
| Node.js | `node --version`, `engines`. Express 5 requires Node 18 or higher. Node 26.14.0 is Active LTS at authoring; Node 24 and 22 are Maintenance LTS. The authoring environment is not a requirement. |
| Language | JavaScript or TypeScript, CommonJS or ESM, build/transpile step, type packages (`@types/express`). |
| Middleware | Every `app.use`/`router.use` in order: `express.json`/`urlencoded` limits, cookie parser, session store, CORS, helmet, compression, static, proxy trust, logging, rate limiter, auth, validation. |
| Routing | App-level vs router mounts, global prefix, route param syntax, async handler style, 404 handler, four-argument error handler, versioning. |
| Validation | Zod, Joi, `express-validator`, JSON Schema, TypeBox or handwritten; where it runs and whether parsed values replace `req.body`/`req.query`. |
| Data and services | ORM/query builder, connection lifecycle, transactions, cache, broker; whether handlers call services or embed queries. |
| Runtime | `app.listen` call site, `trust proxy`, timeouts, health routes, signal handling, container command, replicas, probes. |
| Tests | Runner, HTTP test library (Supertest or fetch), fixtures, and whether tests use the real middleware stack. |

Read-only discovery commands (the user runs builds and tests):

```bash
node --version
npm ls express --depth=0
rg -n "app\.use|router\.use|app\.(get|post|put|patch|delete|all)\(" src/
rg -n "trust proxy|express\.json|express\.urlencoded|cookieParser|session|helmet|cors|rateLimit" src/
rg -n "next\(err|async \(|catch \(" src/
```

If `package.json` and the lockfile disagree, treat the lockfile as the installed truth and say so.

## Workflow

1. **Discover the app.** Record Express major, Node major, module system, middleware order, data stack and deployment shape from the table above.
2. **Classify the task.** Decide whether the problem is the request lifecycle (routing), the trust boundary (security), or an operation (production). Name the primary child and any cross-domain owner.
3. **Trace the request path.** For the affected route, list middleware in execution order, where validation and auth run, how an error reaches the error handler, and the resulting response shape.
4. **Choose the smallest change.** Add or reorder only the middleware needed. Preserve existing public contracts and do not introduce a new framework layer to fix a local bug.
5. **Preserve version behavior.** Before recommending a pattern, state the installed major. Do not apply v5-only advice to a v4 app (or the reverse).
6. **Implement and verify.** Add HTTP tests for success, validation failure, unauthorized and unexpected error. Run the project's lint, typecheck and focused tests.
7. **Report.** State the route/middleware change, its security and operational impact, the exact evidence, and what was not exercised.

### Child selection

| Primary question | Child | Select when |
|---|---|---|
| Which code runs for this request, in what order, with what parsed input? | `express-routing` | Router structure, middleware order, params/query/body, async errors, 404/error terminals, validation placement |
| Who may call this, what may they send, and what do they learn when it fails? | `express-security` | Authn/authz, CORS, body/upload limits, proxy trust, cookies, CSRF, headers, rate limits, error envelope |
| What happens under load, during deploy, or when a dependency fails? | `express-production` | Shutdown, health, logging, config, clusters, containers, timeouts, scaling, rollback |

Cross-domain composition, only as required: `backend`/`backend-http-api` for HTTP semantics; `nodejs`/`nodejs-runtime` for process and event-loop behavior; `typescript`/`typescript-contracts` for typed handlers; `api-design`/`api-design-rest` for resources and errors; `authentication`/`authentication-authorization` for identity and policy; `database`/`database-transactions` for persistence; `message-queues` (planned) for background work; `testing`/`testing-integration` for strategy; `observability`/`observability-logging` for telemetry. Do not load all of them for one route.

### New-app baseline

A defensible baseline, in order, has: `app.disable('x-powered-by')`; security headers; an explicit CORS policy (or none if same-origin); JSON/URL-encoded parsers with explicit limits; cookie/session middleware with a shared store if sessions are used; request logging with redaction; rate limiting at the edge; authentication then authorization on protected routers; per-route validation; resource routers; a terminal 404; one four-argument error handler. Exact configuration belongs to the children.

## Correctness, security and operations

**Correctness.** Middleware order is behavior: a parser, auth check or CORS header registered after a route does not apply to it. Error middleware must have arity four and be registered last. In Express 5 a rejected promise from a handler is forwarded to the error handler automatically; in Express 4 it is not, and the request can hang unless the handler calls `next(err)` or is wrapped. `req.body` is `undefined` when no parser matched (Express 5), not `{}`.

**Security.** Authentication is not authorization: a valid session does not prove access to a record. Never take tenant, role or user identity from the body or an unsigned header. `trust proxy` must match the real proxy chain; `true` behind a directly reachable origin lets clients spoof `X-Forwarded-For`. Set explicit body limits and validate every input location. Do not return stack traces or SQL text. Detailed controls are in `express-security`.

**Performance.** Avoid synchronous work in the request path. Keep body limits bounded. Do not benchmark without warmup, realistic payloads and percentiles. Compression and caching often belong at the reverse proxy. Worker threads or clusters help CPU-bound work but do not fix a blocking handler.

**Operations.** Run one process per container unless the platform cannot replicate. Set server timeouts. Drain on `SIGTERM`. Separate liveness from readiness. Log the resolved Express and Node versions at startup. Never set `NODE_ENV` implicitly; production mode changes error output and view caching. Details are in `express-production`.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong major assumptions | v5-only syntax or async behavior in a v4 app | Discover the major; apply the matching pattern |
| Middleware after the route | Auth/parse/CORS missing on some endpoints | Trace registration order; move before routes |
| Error handler never runs | Three-argument handler, or registered early | Four arguments, registered last |
| Double response | `res.send` then `next()`; headers already sent | Return after sending; check `res.headersSent` |
| Validation discarded | Handler reads original `req.body` | Assign and use the parsed result |
| Spoofed client IP | `trust proxy` true with a public origin | Configure hop count or trusted CIDRs |
| Missing body limit | Default or unbounded parser on upload routes | Set explicit limits, edge limits |
| In-memory state across replicas | Sessions/rate limits reset per process | Shared store or stateless design |
| Blocked event loop | Synchronous crypto, huge JSON, unbounded loops | Offload or bound the work |
| Premature readiness | Health returns 200 before dependencies | Readiness gate after startup checks |

When the version or middleware compatibility cannot be established, stop and report a blocker rather than guessing.

## Verification and completion criteria

Use the project's commands; never claim a run that did not happen.

- HTTP test for the changed route: success, validation failure, unauthorized, and thrown/rejected error.
- Middleware-order assertion when order changed (for example, an unauthenticated request is rejected before the handler is reached).
- Body-limit test when parsers changed (oversized payload returns 413).
- Error-shape test asserting no stack, SQL or secret is returned.
- Lint, typecheck and the focused test suite.
- Startup check: resolved Express and Node versions logged.

Complete when:

- the installed Express and Node majors are named;
- the middleware order for the affected path is written down;
- the primary child is selected with reasons and cross-domain skills are justified;
- a version-dependent claim is tied to the installed major;
- denial and failure tests exist, not only the happy path;
- no production or performance claim is made without evidence.

## Related first-party skills

Children, advisory and independently selectable:

- `express-routing` — routers, mount order, request lifecycle, params/query/body and validation.
- `express-security` — authn/authz enforcement, CORS, body limits, proxy trust, cookies, headers, error responses.
- `express-production` — shutdown, logging, health, configuration, scaling, containers and tests.

Cross-domain, only as required: `backend`, `backend-http-api`; `nodejs`, `nodejs-runtime`, `nodejs-performance`; `javascript`, `typescript`, `typescript-contracts`; `api-design`, `api-design-rest`; `authentication`, `authentication-authorization`; `database`, `database-transactions`; `message-queues` (planned); `testing`, `testing-integration`; `observability`, `observability-logging`; `devops-deployment`, `reverse-proxy`.

## External recommendations

None. `catalog/external-skills.yaml` records no verified recommendation for the Express family. Use the official Express documentation for the installed major. Do not install, copy or bundle external skill content.

## Sources

- Express.js documentation, homepage shows 5.3.0 (accessed 2026-12-08): https://expressjs.com/
- Express 5, *Upgrade to Express v5* (Node 18+, path-to-regexp v8 syntax, async errors, removed APIs, `req.body`/`req.query`, `app.listen`) (accessed 2026-12-08): https://expressjs.com/en/guide/migrating-5.html
- Express 5, *Routing* (`express.Router`, `mergeParams`, path-to-regexp v8, wildcards and optional segments) (accessed 2026-12-08): https://expressjs.com/en/guide/routing.html
- Express 5, *Using middleware* (application/router-level order, `next('route')`, `next('router')`, four-argument error middleware) (accessed 2026-12-08): https://expressjs.com/en/guide/using-middleware.html
- Express 5, *Error handling* (promise rejection forwarding, default handler, `headersSent`) (accessed 2026-12-08): https://expressjs.com/en/guide/error-handling.html
- Express, *Security best practices* (helmet, `x-powered-by`, cookies, brute force, dependencies) (accessed 2026-12-08): https://expressjs.com/en/advanced/best-practice-security.html
- Express, *Performance best practices* (compression, sync functions, logging, clusters, reverse proxy, `NODE_ENV`) (accessed 2026-12-08): https://expressjs.com/en/advanced/best-practice-performance.html
- Express, *Health checks and graceful shutdown* (accessed 2026-12-08): https://expressjs.com/en/advanced/healthcheck-graceful-shutdown.html
- Express release v5.3.0, published 2026-10-09 (accessed 2026-12-08): https://github.com/expressjs/express/releases/tag/v5.3.0
- Node.js Release Working Group schedule (26.x Active LTS, 24.x/22.x Maintenance LTS) (accessed 2026-12-08): https://github.com/nodejs/Release

Version note: Express 5 is the current line; Express 4 remains maintained as `latest-4`. Confirm the installed major from the lockfile before applying any example.

## Reference map

| File | Load when |
|---|---|
| [Routing and middleware](references/routing-and-middleware.md) | Inventorying the stack, tracing middleware order or choosing a child. |
| [Security](references/security.md) | Reviewing the trust boundary or the security baseline. |
| [Production](references/production.md) | Assessing shutdown, health, logging, scaling or deployment. |
| [Failure modes](references/failure-modes.md) | Diagnosing an order, async, proxy, body-limit or shutdown symptom. |
| [Sources and version notes](references/sources.md) | Checking a version-gated claim or recording what a review covered. |
