# Routing, middleware and child selection

Load this when inventorying an Express app, tracing middleware order, or deciding which child owns a task.

## The request pipeline

An Express app is an ordered array of layers. Each layer has an optional path, an optional HTTP method, and a handler. For a matching request the router runs layers in registration order:

- a normal handler `(req, res, next)` continues when it calls `next()`;
- `next('route')` skips the rest of the current route's handlers;
- `next('router')` leaves the current router and returns to the parent;
- `next(err)` skips all non-error layers and runs the error handlers;
- an error handler `(err, req, res, next)` runs only for errors, and must call `next(err)` or end the response.

Order is behavior. A layer registered after a route never runs for that route.

## Mounting and `mergeParams`

`app.use('/api', router)` strips `/api` before matching inside `router`. Parameters declared in the parent mount (`/orgs/:orgId`) are not visible in the child's `req.params` unless the child is created with `express.Router({ mergeParams: true })`. Mount-specific middleware runs for every method under that prefix.

## Discovery checklist

- Express major from the lockfile; do not infer from `package.json` alone.
- Module system (CommonJS/ESM) and whether TypeScript is compiled or run directly.
- Every `app.use`, `router.use`, `app.METHOD`, `router.METHOD` in source order.
- Parsers and their options (`limit`, `type`, `strict`, `extended`).
- Where `req.query` is read and whether the app changed `query parser`.
- Validation library and the locations it covers.
- Async handler style and any wrapper utility.
- 404 handler and error handler position.
- Test runner and whether tests use the real app.

## Child-selection matrix

| Symptom or task | Primary child | Reason |
|---|---|---|
| Protected route reachable without auth | `express-routing` | Registration order |
| `:orgId` undefined in nested router | `express-routing` | `mergeParams` |
| Async rejection hangs | `express-routing` (plus `v4-v5`) | Major-dependent error forwarding |
| Parsed body ignored | `express-routing` | Validation placement |
| Preflight fails, bad origin, cookie flags | `express-security` | Trust boundary |
| Rate limit keyed on proxy IP | `express-security` (+ `express-production`) | Proxy trust |
| Requests dropped on deploy | `express-production` | Shutdown |
| Logs contain tokens | `express-production` | Redaction |
| Sessions lost across replicas | `express-production` (+ `express-security`) | Shared state |

## Composition examples

- **Add a validated endpoint.** `express` discovers; `express-routing` places parser, validator and handler; `express-security` decides auth and error shape; `backend-validation` owns the schema; `express-production` adds the HTTP test harness if absent.
- **Expose an existing API.** `express` inventories; `express-security` reviews CORS, limits, proxy trust and errors; `express-production` checks shutdown, health and logs; `express-routing` fixes any order defects found.
- **Debug a hang.** `express-routing` traces the path and checks async error flow; `nodejs-runtime` explains unhandled rejections; `express-production` checks timeouts if the request should have been cut off.

Do not load every child for one task. Name the primary child and justify each additional skill.
