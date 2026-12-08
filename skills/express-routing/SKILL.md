---
name: express-routing
description: "Own the Express request path: app and Router composition, mount order, middleware registration, path and parameter matching, body/query parsing, async error flow, 404 and four-argument error terminals, and validation placement. Use when a route runs the wrong middleware, a nested router loses params, an async handler hangs, or parsed input is discarded. Adapts to the installed Express major because v4 and v5 differ in promise handling and path-to-regexp syntax. Does not own CORS, auth, proxy trust, body limits as a security control, or shutdown and logging."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: express
  category: backend
  kind: capability
---

# Express routing and request lifecycle

A request in Express is a stack of functions executed in registration order until one responds or one calls `next`. Two bugs account for most routing problems: a function is registered in the wrong place, or a parsed value is produced and then thrown away. This skill traces the actual path for a route before changing anything.

## Purpose and activation

Activate when the task is:

- "our `requireAuth` middleware is skipped for `PATCH /users/:id`" or another order symptom;
- "add nested routers for `/organizations/:orgId/projects` and keep the parent params";
- "a rejected promise in an async handler hangs instead of returning 500";
- "validate query filters and coerce pagination without losing the parsed values";
- "our 404 handler catches API routes but swallows static assets and health checks";
- route restructuring, versioning boundaries, or choosing where validation runs.

Outcome: the middleware order for the affected method/path, written down; a minimal change; and HTTP tests for success, malformed input, unknown route, async rejection and method mismatch.

## When not to use

- Configuring CORS, auth policy, proxy trust, body limits or error leakage: use `express-security`.
- Graceful shutdown, structured logging, health or scaling: use `express-production`.
- Designing REST resources, status codes or pagination contracts: use `api-design-rest` or `backend-http-api`.
- Schema and coercion rules independent of Express: use `backend-validation`.
- The framework is not Express: use the matching framework skill.

## Project discovery

| Area | Evidence |
|---|---|
| Express major | Resolved version in the lockfile. v4 and v5 differ in async error forwarding and path syntax; 5.3.0 and 4.22.3 are the current lines at authoring. |
| App graph | Entry point, `app` creation, every `app.use`/`router.use`, mount prefixes, `mergeParams`, and the order of route registration. |
| Path syntax | Named params, wildcards, optional segments, regex paths; whether the code uses v4 `?`/`*`/regex-in-string forms that v5 rejects. |
| Parsers | `express.json`/`urlencoded`/`raw`/`text` options, `req.query` parser setting, raw-body routes, content types. |
| Validation | Library, location(s) validated, whether the parsed result is assigned, unknown-field policy, error shape. |
| Async style | `async` handlers, wrappers, `next(err)`, mixed callbacks, timeouts, abort signals. |
| Terminals | 404 handler placement, four-argument error handler placement, response helpers that might double-send. |
| Tests | Runner and HTTP client, whether tests hit the real router, route-level vs app-level fixtures. |

Read-only discovery:

```bash
npm ls express --depth=0
rg -n "app\.use|router\.use|mergeParams|next\('route'\)|next\('router'\)" src/
rg -n "app\.(get|post|put|patch|delete|all)\(|router\.(get|post|put|patch|delete|all)\(" src/
rg -n "express\.json|express\.urlencoded|req\.query|req\.body|req\.params" src/
```

## Workflow

1. **Discover the version and graph.** Record the Express major, module system, entry point, router mounts, parser configuration, validator and test setup.
2. **Trace the affected path.** List, in order, every middleware and handler that runs for the method/path, including router-level middleware and the 404/error terminals. Write the trace down.
3. **Fix the lifecycle, not just the handler.** Move middleware, add the missing parser or validator, convert async handlers for the installed major, and ensure an error reaches the error middleware exactly once.
4. **Define the input contract.** Validate and coerce at the boundary for `body`, `query`, `params` and relevant headers. Assign the parsed result and read only that value deeper in the stack.
5. **Protect response semantics.** Return the intended status and shape, end the response once, and avoid leaking internal fields.
6. **Verify.** Add HTTP tests for success, malformed input, unknown route, async rejection and method mismatch. Run the project's tests and report the exact command.

### Tracing a request

For `PATCH /api/orgs/42/projects/7`, write the trace as an ordered list, for example:

1. app-level `express.json({ limit })` — parses the body or errors with 400/413;
2. app-level request logger and CORS;
3. `app.use('/api', apiRouter)` — the `/api` prefix is stripped for matching;
4. router-level authentication on `apiRouter` — rejects with 401 before any handler;
5. `apiRouter.use('/orgs/:orgId/projects', projectsRouter)` with `mergeParams: true` — `:orgId` becomes visible inside;
6. route validation for `params`, `query` and `body`;
7. `PATCH /:projectId` handler — loads the project scoped to the principal;
8. terminal 404 if no route matched;
9. four-argument error handler.

If step 4 appears after step 7 in the source, the endpoint is unauthenticated no matter how correct the auth function is. The trace is the evidence; keep it in the change description.

## Correctness, security and operations

**Middleware order.** Application-level middleware registered before a route applies to it; router-level middleware applies only inside that router and only after the router is mounted. A mount prefix is stripped for matching inside the router, which is why parent params are invisible unless `mergeParams: true`. `next('route')` skips the rest of the current route's handlers; `next('router')` exits the router entirely. Use those deliberately.

**Error flow.** Express 5 forwards rejected promises returned by middleware or handlers to the error handler automatically; Express 4 does not, so an uncaught async rejection can hang the request. Mixing `await` with callbacks risks calling `next` twice. An error handler is identified by arity four and must be registered after all routes. If headers are already sent, delegate with `next(err)` instead of writing a second response.

**Path semantics.** Express 5 uses path-to-regexp v8: wildcards must be named (`/*splat`), optional parts use braces (`/:file{.:ext}`), regex characters are not allowed in string paths, and `?`, `+`, `*`, `[]`, `()`, `!` are reserved. Wildcard params are arrays and unmatched params are omitted. Express 4 uses the older syntax. Never apply one major's path syntax to the other.

**Parsing and validation.** `req.body` is `undefined` when no parser matched (Express 5), so guard it. `req.query` is a getter in Express 5 and the default parser changed from extended to simple. Validate every location the handler trusts, bound arrays and page sizes, reject unknown fields by policy, and keep validation errors distinct from domain errors. Authorization must never rely on an unvalidated `params.id`.

**Security boundary.** This skill owns placement, not policy: put authentication before authorization, and authorization before side effects, but the actual checks belong to `express-security`. Do not let a route read a tenant from the body.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Middleware after its route | Protected endpoint reachable unauthenticated | Move registration before the route; add a deny test |
| Router mounted at the wrong prefix | Path shadowed or 404 | Inspect mount order and prefix; test the full URL |
| `mergeParams` omitted | `:orgId` undefined in nested router | `express.Router({ mergeParams: true })` |
| Express 4 async rejection | Request hangs, unhandled rejection | `next(err)`, a wrapper, or an upgrade decision |
| Three-argument error handler | Errors fall through to default handler | Add the fourth argument |
| Error handler before routes | Errors not caught | Register last |
| Double response | "headers already sent" warning | Return after send; check `headersSent` |
| Missing parser | `req.body` undefined | Register the matching parser before the route |
| Validation discarded | Handler reads original input | Assign and use the parsed value |
| Unbounded input | Huge arrays or page size | Bounds and coercion with explicit maxima |
| v4 path syntax in v5 | Route fails to match or throws at startup | Rewrite with braces and named wildcards |
| Catch-all route | Swallows static/health routes | Scope it or place it after the specific routes |

When a route cannot be reproduced or the installed major cannot be determined, report a blocker rather than guessing.

## Verification and completion criteria

- HTTP test: success response with the expected status and shape.
- HTTP test: malformed/oversized input returns the validation error, not 500.
- HTTP test: unknown route returns the intended 404 JSON, not HTML.
- HTTP test: async rejection reaches the error handler and returns 500 without hanging.
- HTTP test: method mismatch returns 404/405 as designed.
- Order test: an unauthenticated request is rejected before the handler's side effect.
- Lint, typecheck and the focused suite.

Complete when:

- the installed Express major is named;
- the actual middleware order is written down and the change is justified against it;
- all trusted input locations are validated and the parsed value is the one used;
- each code path ends the response exactly once;
- failure tests exist for rejection, malformed input and unknown route.

## Related first-party skills

- `express` — family entry point and discovery.
- `express-security` — authn/authz, CORS, proxy trust, body limits and error leakage; coordinate where routing meets the trust boundary.
- `express-production` — shutdown, logging, health and scaling.
- `backend-http-api` — resource routing, status codes and pagination semantics.
- `api-design-rest` — public API contract design.
- `backend-validation` — schema, coercion and bounds independent of Express.
- `typescript-contracts` — typed request/response contracts when TypeScript is used.
- `nodejs` / `nodejs-runtime` — event loop, promises and process behavior.
- `testing-integration` — HTTP test strategy.

## External recommendations

None. `catalog/external-skills.yaml` records no verified recommendation for this capability. Use the official Express routing, middleware, error-handling and API reference pages for the installed major. No external middleware is assumed.

## Sources

- Express 5, *Routing* (path-to-regexp v8, named wildcards, optional braces, `express.Router`, `mergeParams`) (accessed 2026-12-08): https://expressjs.com/en/guide/routing.html
- Express 5, *Using middleware* (order, router-level middleware, `next('route')`, `next('router')`, four-argument error middleware) (accessed 2026-12-08): https://expressjs.com/en/guide/using-middleware.html
- Express 5, *Error handling* (promise rejection forwarding, default handler, `headersSent`) (accessed 2026-12-08): https://expressjs.com/en/guide/error-handling.html
- Express 5, *Upgrade to Express v5* (path syntax changes, async errors, `req.body`, `req.query`, `req.params`) (accessed 2026-12-08): https://expressjs.com/en/guide/migrating-5.html
- Express release v5.3.0, published 2026-10-09 (accessed 2026-12-08): https://github.com/expressjs/express/releases/tag/v5.3.0
- Node.js Release Working Group schedule (accessed 2026-12-08): https://github.com/nodejs/Release

Version note: verify the installed major from the lockfile. Express 4 examples using `?`, bare `*` or regex-in-string do not carry over to Express 5 unchanged.

## Reference map

| File | Load when |
|---|---|
| [Request lifecycle](references/request-lifecycle.md) | Tracing middleware order, router mounts, async flow and terminals. |
| [Validation](references/validation.md) | Choosing locations, coercion, bounds, unknown-field policy and error shape. |
| [v4 to v5](references/v4-v5.md) | Handling path syntax, async errors and removed APIs across majors. |
| [Failure modes](references/failure-modes.md) | Diagnosing an order, matching, parsing or double-response symptom. |
| [Sources and version notes](references/sources.md) | Checking a version-gated claim or recording what a review covered. |
