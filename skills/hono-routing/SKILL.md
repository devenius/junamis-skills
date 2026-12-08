---
name: hono-routing
description: "Work on the Hono request pipeline and its type contract: route matching and precedence, grouping and app.route, path-scoped middleware and c.next(), typed context with Bindings and Variables, validators for json/query/param/header/form/cookie, response and error helpers, and the hc typed client. Use when a middleware does not run, context is undefined, validation accepts the wrong input, a response shape drifts from the client type, or a route group needs restructuring. Does not own runtime adapters/bindings, auth policy or generic API design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: hono
  category: backend
  kind: capability
---

# Hono routing, middleware and typed context

A Hono app is an ordered registration list, not a tree that re-sorts itself. Middleware runs in the order it was registered, a handler that returns a response stops dispatch, and `app.route()` copies the child's routes at call time. Typing adds a second layer: `Bindings` describe the environment, `Variables` describe request-scoped values, and `hc` infers the client from the exported route type. Most "Hono bugs" are an order mistake, a scope mistake or a type that claims more than the runtime does.

## Purpose and activation

Activate when the task is:

- adding or reorganising routes, route groups, `basePath` or versioned sub-apps;
- debugging middleware that does not run, runs twice, or runs after the handler;
- `c.get('user')` or another context value being undefined on one route;
- adding or fixing validators for `json`, `form`, `query`, `param`, `header` or `cookie`;
- reconciling `c.req.valid(...)` with what the handler actually reads;
- fixing response helpers or the error/not-found flow for a route;
- diagnosing `hc` client types that compile but disagree with the server;
- writing `app.request` tests for route, middleware, validator, error or streaming behavior.

Outcome: the route's pipeline is traced, context and validation are typed deliberately, the response contract is explicit, and a request-level test proves the change.

## When not to use

- The root cause is a missing binding, a Node-only API, a platform limit or streaming support: use `hono-runtime`.
- The task is auth policy, JWT verification, CORS/CSRF, secure headers, rate limiting or the error envelope as a security control: use `hono-security-testing`.
- The app is Express, Fastify, Koa or NestJS: use the matching framework skill.
- The question is REST resource design, status taxonomy or pagination: use `api-design-rest` or `backend-http-api`.
- The question is schema design independent of Hono: use `backend-validation`.
- The question is TypeScript generics or module resolution: use `typescript` or `typescript-contracts`.
- The `hc` package fails because client and server resolve different Hono versions: treat it as a dependency problem first (see Known issues).

## Project discovery

| Area | Evidence |
|---|---|
| Hono major | Lockfile. 5.0.0 is latest at authoring; 4.13.x is common. Hono 5 makes `c.req.json()` return `unknown`, changes wildcard matching and is ESM-only. |
| Route tree | `new Hono()`, `basePath`, `app.route`, feature modules, mount order |
| Middleware | Every `app.use` and route-level middleware, in order, with path and method scope |
| Context types | `new Hono<{ Bindings; Variables }>`, `ContextVariableMap` augmentation, `any` |
| Validators | `hono/validator`, `@hono/zod-validator`, `@hono/valibot-validator`, `@hono/typebox-validator`, `@hono/standard-validator`; targets and versions |
| Reader | Where handlers call `c.req.json/query/param/header/parseBody` and `c.req.valid` |
| Responses | `c.json`, `c.text`, `c.html`, `c.body`, `c.redirect`, `c.status`, `c.header` |
| Errors | `HTTPException`, `app.onError`, `app.notFound`, envelope |
| Client | `hc`, exported `AppType`, tsconfig `strict`, monorepo project references |
| Tests | Runner and `app.request` coverage |

```bash
npm ls hono @hono/zod-validator @hono/standard-validator --depth=0
rg -n "app\.(get|post|put|delete|patch|all|on|use|route|basePath)\(" src/
rg -n "new Hono<|Variables|Bindings|ContextVariableMap|createMiddleware|defineMiddleware" src/
rg -n "c\.req\.(valid|json|query|param|header|parseBody)|zValidator|sValidator|validator\(" src/
rg -n "hc<|AppType|InferResponseType|InferRequestType" src/ client/ 2>/dev/null
rg -n "onError|notFound|HTTPException" src/
```

## Workflow

1. **Discover the pipeline.** Record Hono major, validator package, context types, route structure, middleware registration and client usage. Identify the runtime only if behavior differs.
2. **Trace one route.** List the matching pattern, the middleware that runs in order, where context is set, where validation runs and which response helper returns.
3. **Type the context deliberately.** Put environment values in `Bindings` and request-scoped values in `Variables`. Set variables before consumers, and never use shared mutable module state.
4. **Validate at the boundary.** Add a validator for every consumed input location, choose coercion and bounds explicitly, and read `c.req.valid(...)` instead of re-parsing.
5. **Keep one response.** Await `c.next()` exactly when you mean to continue; do not call it and also return a response. Use `HTTPException`/`onError` for failures.
6. **Verify.** Add `app.request` tests for success, malformed input, missing context, unauthorized/preflight and not-found. Confirm `hc` types compile against the changed route.

## Route matching and precedence

- `app.get/post/put/delete/...` register a method and path; `app.all` matches any method; `app.on(method | method[], path | path[], ...handlers)` covers custom methods and multiple paths.
- Handlers and middleware execute in registration order. The first matching handler that returns a response stops dispatch, so a wildcard registered before a specific route shadows it.
- `app.route('/prefix', child)` copies the child's routes at that moment. Register routes on the child first, then mount. Mounting the same child twice registers it twice.
- `basePath('/api')` prefixes the app's own routes; `app.route('/', book)` groups without changing the base.
- `:param` captures one segment; `:param{regexp}` constrains it; `*` is a wildcard. In Hono 5 a trailing `*` in a segment may match nothing, a mid-segment `*` is not a wildcard, and a segment that is only `*` matches one non-empty segment. An optional parameter immediately after a wildcard is not supported in 5.
- Strict mode defaults to `true`: `/hello` and `/hello/` are different routes.
- `RegExpRouter` is the default fast path through `SmartRouter`; some patterns raise `UnsupportedPathError` and fall back to `TrieRouter`. `hono/quick` and `hono/tiny` change the router preset.

## Middleware

A **handler** returns a `Response`. A **middleware** either awaits `next()` and returns nothing, or returns a `Response` to exit early.

```ts
app.use(async (c, next) => {
  const start = performance.now()
  await next()
  c.header('X-Response-Time', `${performance.now() - start}ms`)
})
```

- Register middleware above the routes it guards; path-scope it (`app.use('/api/*', ...)`) so public and preflight routes are not caught.
- `next()` resolves after downstream work; code after it can adjust `c.res`. Hono catches downstream throws and routes them to `onError`, so `next()` does not throw and a `try/catch` around it rarely does what you expect.
- Returning a response without awaiting `next()` is a deliberate short-circuit (auth denial, cache hit). Returning a response after `next()` can double-handle.
- `app.use` with no path applies to every request; order it first only if that is intended.
- `combine` (`some`, `every`, `except`) composes middleware conditions; it does not change the underlying order rules.

## Context and typing

```ts
type Bindings = { DB: D1Database; JWT_SECRET: string }
type Variables = { user: User; requestId: string }

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()

app.use(async (c, next) => {
  c.set('requestId', crypto.randomUUID())
  await next()
})

app.get('/', (c) => c.json({ id: c.get('requestId'), user: c.var.user }))
```

- `c.env.X` is the environment/binding value; `c.set`/`c.get`/`c.var` are request-scoped.
- `ContextVariableMap` augmentation adds a variable to every context globally, even where its setter never ran. Prefer app-level `Variables` unless the middleware truly applies app-wide.
- `createMiddleware<Env>` and `defineMiddleware` (Hono 5) carry the Env into handlers.
- Avoid `any`; a typed context is the main defense against a missing binding at request time.

## Validation

- Targets: `json`, `form`, `query`, `param`, `header`, `cookie` (plus the target named by the installed package).
- `json` and `form` require a matching `Content-Type`; without it the validator sees `{}`. In tests set the header explicitly.
- Header keys must be lowercase.
- Multiple validators can cover different targets on one route.
- Third-party packages: `@hono/zod-validator` (`zValidator`), `@hono/standard-validator` (`sValidator`) with any Standard Schema library, plus Valibot/TypeBox adapters. Check the installed package for its error-hook API instead of inventing one.
- Choose coercion and bounds explicitly; an unbounded array or page size is a denial-of-service input.
- In Hono 5, `c.req.json()` is `unknown`; `c.req.valid()` is still the typed path.

## Responses and errors

- Helpers: `c.json`, `c.text`, `c.html`, `c.redirect`, `c.body`, plus `c.status` and `c.header`. Streaming uses `stream()`/`streamText()` from `hono/streaming`; `c.stream()` was removed in v4.
- `HTTPException(status, { message | res, cause })` from `hono/http-exception`; `err.getResponse()` ignores headers already set on the context.
- `app.onError` returns one envelope; `app.notFound` handles unmatched routes. Do not leak stack traces, SQL or platform HTML.
- Return explicit statuses from `c.json(value, status)` so `hc` can infer them.

## Typed client

- Export `type AppType = typeof routes` (or a sub-app type) from the server; import `hc` from `hono/client` on the client.
- Chain handlers (`.get().post()`) so the type accumulates; untyped breaks in the chain lose inference.
- `hc<AppType>(baseUrl, { init, headers, fetch })`; `param` and `query` values are sent as strings even when the validator coerces them.
- `InferResponseType<typeof client.x.$get, 200>` extracts a response; `ApplyGlobalResponse` merges global `onError` shapes.
- `$url()` needs an absolute base URL; `$path()` does not.
- Keep client and server on the same Hono version, use `import type` so the client does not pull server runtime code, and prefer project references in a monorepo.
- Known inference limits: very large apps slow `tsserver`; a handler returning a `.then()` chain loses its response type (use `async`/`await`).

## Testing

```ts
const res = await app.request('/posts', {
  method: 'POST',
  body: JSON.stringify({ title: 'x' }),
  headers: { 'Content-Type': 'application/json' },
}, { DB: mockDb })
expect(res.status).toBe(201)
```

Test success, malformed input, missing context, unauthorized/preflight, not-found, and a client contract check. Use the runtime's harness only for runtime-specific behavior.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Forgot `await c.next()` | Downstream middleware/handler never runs | Await it; test the route |
| Called `c.next()` and returned a response | Double handling, overwritten response | Choose continue or short-circuit |
| Middleware after the route | Guard never runs | Move registration above |
| Variable read before set | `undefined` in one route only | Trace order/scope; set earlier |
| Set in a sibling sub-app | Not shared | Wrap both apps or pass explicitly |
| Validator target mismatch | `valid('json')` but handler reads query | Align targets |
| Coercion hides empties | `''` becomes `0`/`false` | Explicit defaults and bounds |
| Unbounded arrays | Large payload accepted | Add max items and numeric bounds |
| `hc` drift | Compiles, wrong runtime shape | Explicit status returns, shared types, contract test |
| Client imports server code | Bundle contains server modules | `import type`; shared types module |
| Error thrown mid-stream | Response already started | Handle inside the stream |

## Verification and completion criteria

- `app.request` test for the changed route (status, headers, body).
- Negative test for malformed input and for a missing/denied context.
- Preflight test when CORS or auth scope changed.
- Typecheck, including the `hc` client.
- `rg` proof that every referenced file exists and no server-only module is imported by the client.

Complete when the Hono major and validator package are named, middleware order is shown, context and validation are typed, the response/error shape is explicit, and the client contract has a test.

## Related first-party skills

- `hono` — family entry and discovery.
- `hono-runtime` — adapter/binding behavior when context or portability is the root cause.
- `hono-security-testing` — auth, CORS, error-envelope and denial tests.
- `backend-http-api`, `api-design-rest` — resource, status and pagination semantics.
- `backend-validation` — schema, coercion and bounds independent of Hono.
- `typescript`, `typescript-contracts` — typed context, bindings and client inference.
- `authentication-authorization` — policy semantics for protected routes.
- `testing-integration` — `app.request` and client contract tests.
- `observability-logging` — request IDs and safe log fields.

## External recommendations

None. The catalog records no external recommendation for this skill. Use the official Hono routing, context, middleware, validation and RPC documentation plus the installed validator package documentation.

## Sources

- Hono 5.0.0 documentation, *Routing* (methods, wildcard, grouping, base path, registration priority; accessed 2026-12-08): https://hono.dev/docs/api/routing
- Hono, *Middleware* guide (handler vs middleware, execution order, `await next()`; accessed 2026-12-08): https://hono.dev/docs/guides/middleware
- Hono, *Context* (`c.set`/`c.get`, `c.var`, `ContextVariableMap` caveat; accessed 2026-12-08): https://hono.dev/docs/api/context
- Hono, *Validation* (targets, content-type requirement, lowercase headers, third-party validators; accessed 2026-12-08): https://hono.dev/docs/guides/validation
- Hono, *RPC* (`AppType`, `hc`, `InferResponseType`, `ApplyGlobalResponse`, known issues; accessed 2026-12-08): https://hono.dev/docs/guides/rpc
- Hono, *Testing* (`app.request`, env injection; accessed 2026-12-08): https://hono.dev/docs/guides/testing
- Hono, *HTTPException* (`getResponse`, cause; accessed 2026-12-08): https://hono.dev/docs/api/exception
- npm dist-tags (`hono` 5.0.0 latest; `@hono/zod-validator` 0.9.1; `@hono/valibot-validator` 0.6.2; `@hono/typebox-validator` 1.1.0; checked 2026-12-08): https://registry.npmjs.org/-/package/hono/dist-tags

Version-dependent note: Hono 5 changes `c.req.json()` typing, wildcard matching, ESM packaging and adapter locations. Confirm the installed major before applying an example.

## Reference map

| File | Load when |
|---|---|
| [Pipeline](references/pipeline.md) | Tracing route matching, middleware order, `c.next()` and response semantics. |
| [Context and validation](references/context-and-validation.md) | Designing `Bindings`/`Variables`, validator targets, coercion and bounds. |
| [Typed client](references/typed-client.md) | `hc` inference, response/error typing and drift checks. |
| [Failure modes](references/failure-modes.md) | Diagnosing order, scope, validation, typing and streaming failures. |
| [Sources and version notes](references/sources.md) | Checking a version-gated option or recording what a review covered. |
