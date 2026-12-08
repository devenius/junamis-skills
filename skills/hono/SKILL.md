---
name: hono
description: "Build and review Hono applications across edge and server runtimes: discover the installed Hono major, runtime adapter, bindings, middleware, validators and typed client, then select the smallest child skill and apply a scoped change with request-level evidence. Use for broad Hono work such as a new service baseline, a portability review, or a request that spans routing, runtime and security. Children: hono-routing, hono-runtime, hono-security-testing. Does not own Cloudflare platform operations, generic API design or deployment."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: hono
  category: backend
  kind: framework
---

# Hono

Hono is a Web-Standards framework: handlers receive a `Context`, return a `Response`, and the same source can run on Cloudflare Workers, Deno, Bun, Node.js, AWS Lambda, Vercel, Netlify, Fastly and others through adapters. That portability is real but conditional. Bindings, Node.js globals, adapter entry points and middleware versions differ per runtime, so "it works on Hono" is not a portability claim. This skill discovers the actual stack first, then routes to the narrowest child.

## Purpose and activation

Activate when the task is:

- a broad request: "review this Hono API", "add a feature to our Hono service", "is this app portable to Workers";
- a new Hono service that needs a baseline for routes, middleware, validation, error handling, runtime adapter and tests;
- an existing Hono repository whose runtime, adapter, bindings or Hono major must be discovered before advice;
- a change that crosses routing, runtime and trust boundaries, where the primary child is not obvious;
- an upgrade or migration question that starts with "which Hono version and runtime are we on?".

Outcome: a recorded stack inventory, one primary child selected with reasons, a scoped change, and `app.request`-level evidence. A broad request is not permission to rewrite the app or change runtimes.

## When not to use

- The framework is Express, Fastify, NestJS, Koa or another toolkit: use the matching framework skill or `nodejs`.
- The problem is narrowly about route matching, middleware order, context typing, validators or the `hc` client: use `hono-routing`.
- The problem is narrowly about adapters, bindings, platform limits, streaming, cold starts or portability: use `hono-runtime`.
- The problem is narrowly about auth, CORS, CSRF, secure headers, rate limits, error envelopes or request tests: use `hono-security-testing`.
- The task is Cloudflare account, WAF, DNS, Workers deployment or platform operations: use `cloudflare` (planned), `cloudflare-workers` (planned) or `devops-deployment`.
- The task is generic HTTP semantics, resource naming, pagination or error schema: use `backend-http-api` or `api-design`.
- The task is choosing a database, identity provider, queue or hosting platform: use `database`, `authentication`, `message-queues` (planned) or `devops`.
- The service is failing in production right now: stabilise and roll back with `reliability-incident-response`.

## Project discovery

Read the repository before recommending anything. Never assume the newest Hono is installed.

| Area | Evidence |
|---|---|
| Hono major | `package.json`, lockfile and resolved `hono` version. 5.0.0 is the latest release at authoring; the 4.13.x line is still widely deployed. Hono 5 is ESM-only and requires Node.js 22.12+ on the Node adapter. |
| Runtime | Adapter imports (`@hono/node-server`, `@hono/cloudflare-workers`, `@hono/deno`, `@hono/bun`, `@hono/aws-lambda`, `@hono/vercel`, `@hono/netlify`), entry point, `wrangler`/`deno`/`bun`/Node config and deployment manifest. In Hono 5 adapters moved out of the core package into `@hono/*`. |
| Bindings | `c.env` type, platform storage (KV, D1, R2, Durable Objects, Queues, Hyperdrive), service bindings, secrets and local emulation files. Bindings are not portable. |
| Middleware | Every `app.use`/route-level registration, its path scope and order: logger, request ID, CORS, secure headers, CSRF, body limit, auth, cache, compress, timeout and custom middleware. |
| Validation | `hono/validator`, `@hono/zod-validator`, `@hono/valibot-validator`, `@hono/typebox-validator`, `@hono/standard-validator`, targets used and `c.req.valid(...)` call sites. |
| Client | `hc` usage, the exported `AppType`, whether client code imports server modules, and how error responses are typed. |
| Context types | `Bindings`, `Variables`, `ContextVariableMap` augmentation and any `any` in `c.env`/`c.get`. |
| Errors | `HTTPException`, `app.onError`, `app.notFound`, custom envelopes and whether stack traces can reach clients. |
| Tests | Runner, `app.request` use, env injection, runtime-specific harness, and denial cases. |

Read-only discovery commands (the user runs builds and tests):

```bash
node --version
npm ls hono @hono/node-server @hono/zod-validator --depth=0
rg -n "from 'hono|from '@hono/" src/
rg -n "app\.(use|route|onError|notFound|mount)|\.basePath\(" src/
rg -n "c\.env\.|c\.set\(|c\.get\(|valid\(" src/
rg -n "export default app|export default \{|serve\(|Deno\.serve|Bun\.serve" src/
```

If `package.json` and the lockfile disagree, treat the lockfile as the installed truth and say so. If the runtime config and the adapter import disagree, report both and stop before editing.

## Workflow

1. **Inventory the stack.** Record Hono major, runtime, adapter package, validator/client packages, bindings, middleware order, error handling and test runner.
2. **Classify the task.** Decide whether the core question is request/response and typing, runtime/binding/portability, or trust/error/testing. Name one primary child; name a cross-domain skill only if the underlying decision belongs there.
3. **Check portability.** Identify Node-only APIs, platform bindings, global mutable state and runtime-specific middleware. Decide whether this task stays portable or intentionally targets one runtime, and state the cost.
4. **Choose the smallest change.** Add a scoped route, middleware, validator or binding type instead of changing the runtime abstraction or rewriting the app. Preserve the public response and error shape.
5. **Implement and verify.** Use `app.request` for route behavior; use the target runtime's local tooling for adapter/binding behavior. Run typecheck and the focused tests. Do not claim production or edge behavior you did not observe.
6. **Report.** State the runtime target, Hono major, binding assumptions, contract change, exact evidence and what remains unverified.

### Child selection

| Primary question | Child | Select when |
|---|---|---|
| Which middleware runs, what context shape does it see, and does the `hc` type match? | `hono-routing` | Route matching/precedence, grouping, `app.route`, `c.next()`, `Variables`/`Bindings`, validators, response helpers, error flow, typed client |
| What APIs and bindings exist here, and what breaks when code moves? | `hono-runtime` | Adapter choice, `c.env`, Cloudflare/Deno/Bun/Node services, limits, streaming, `waitUntil`, cold starts, portability |
| Who may call this, what may they send, and what happens on failure? | `hono-security-testing` | Bearer/basic/JWT/cookie auth, authorization and tenancy, CORS/CSRF, secure headers, body limits, rate limits, error envelope, `app.request` denial tests |

Cross-domain composition, only as required: `backend`/`backend-http-api` for HTTP semantics; `typescript`/`typescript-contracts` for typed context and client contracts; `nodejs`/`nodejs-runtime` for the Node adapter and compatibility; `api-design`/`api-design-rest` for resources, errors and versioning; `authentication`/`authentication-authorization` for identity and policy; `database`/`database-transactions` for persistence; `message-queues` (planned) for background work; `testing`/`testing-integration` for strategy; `observability`/`observability-logging` for telemetry; `cloudflare`/`cloudflare-workers` (planned) only for a Cloudflare target. Do not load all of them for one route.

### Baseline review

A production-ready Hono baseline has:

- a named runtime target and an adapter that matches it, with a Hono major pinned in the lockfile;
- `Bindings` and `Variables` types on the app rather than `any`, and required bindings checked at the request or startup boundary;
- middleware registered in a deliberate order (see `hono-security-testing`) and scoped so public and preflight routes are not accidentally protected;
- validators for every consumed input location (`json`, `form`, `query`, `param`, `header`, `cookie`) with explicit bounds;
- one error envelope through `app.onError` and a deliberate `app.notFound`, with no platform HTML or stack traces;
- a typed `hc` client that imports only shared types, not server runtime modules;
- `app.request` tests for success, malformed input, missing context, unauthorized, cross-tenant and not-found paths;
- no secret in source, a client bundle or a log line;
- a documented decision about which code is portable and which is platform-specific.

## Correctness, security, performance and operations

**Correctness.** Handlers or middleware are executed in registration order, and the first matching handler that returns a response stops dispatch. Register middleware above the routes it guards, and register a wildcard fallback after specific routes. `await c.next()` is what runs the rest of the chain; skipping it silently skips downstream work, and returning a response after calling it can double-handle. `app.route()` copies the child's routes at the moment of the call, so register routes on the child before mounting it. Strict mode is on by default and distinguishes `/hello` from `/hello/`.

**Security.** Use `Variables` for request-scoped values and `Bindings` for environment values; `ContextVariableMap` is global to every context and can make `c.get()` look safe where the setter never ran. Derive tenant and user identity from a verified principal, never from a query or body field. Order CORS and security headers before auth so preflight is not rejected. Bound request bodies with `bodyLimit` and validate every consumed input. Keep secrets in runtime bindings, never in `wrangler.jsonc` vars that reach the client or in source.

**Performance.** Hono's default `SmartRouter` picks `RegExpRouter` or `TrieRouter` at startup; `hono/quick` and `hono/tiny` trade route-registration or size against throughput and suit short-lived isolates. Middleware cost compounds per request; keep expensive work off hot routes and stream large responses instead of buffering. Do not present a benchmark from different hardware, payloads or warmup states as framework superiority. Respect the target runtime's CPU, wall-time, body and subrequest limits.

**Operations.** Log the resolved Hono, adapter and runtime versions at startup. Keep local emulation aligned with production bindings and compatibility flags. Surface request IDs in logs and responses, and redact authorization headers, cookies and personal data. On Node, drain and close the `@hono/node-server` server on `SIGTERM`; on Workers and similar platforms, use `c.executionCtx.waitUntil` only for work that may be lost, and move durable work to queues.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Assuming Node.js APIs on an edge runtime | `fs`, `Buffer`, `process`, native addons in the bundle | Replace with Web APIs or isolate behind an adapter; test the target runtime |
| Assuming Cloudflare bindings elsewhere | `c.env.KV`/`D1`/`R2` on Node, Bun or Deno | Define the runtime's own bindings; do not fake platform objects |
| `c.env` or `c.get()` typed as `any` | Missing binding/variable fails only at request time | Add `Bindings`/`Variables`; validate required values |
| Middleware order or scope wrong | Auth runs after the handler, preflight rejected, body limit after parsing | Re-order and path-scope; add a request test |
| Validator target mismatch | Validated `json` but handler reads `query`, or `valid('json')` on a `form` route | Align validator target and `c.req.valid()` call |
| `hc` type drift | Client compiles but response shape differs; client imports server code | Export shared route types only; add a contract test |
| Global mutable state across requests | Data leaks between requests in a reused isolate | Keep state request-scoped in `c.set` or pass it explicitly |
| Runtime-specific error output | HTML or stack traces from one adapter | One `onError` envelope with safe status mapping |
| Portability claimed without evidence | Only one adapter was ever run | State the tested adapter; mark the rest unverified |

When the Hono major, adapter or binding semantics cannot be established, stop and report a blocker rather than guessing.

## Verification and completion criteria

Use the project's commands; do not claim a run that did not happen.

- `app.request` test for the changed route, asserting status, headers and body.
- Negative test for malformed input, missing context, unauthorized or not-found behavior.
- Typecheck, including the `hc` client against the changed route.
- Runtime smoke test with the target's local tooling when adapter or binding behavior changed.
- A second-adapter smoke test only when portability is claimed.
- `rg` check that every referenced file exists and that no secret appears in source or client output.

Complete when:

- the Hono major, runtime and adapter are named;
- the primary child is selected with a reason;
- portable and runtime-specific code are distinguished;
- context, validation and error behavior are shown for the change;
- a denial or malformed-input test exists;
- no production, limit or portability claim is made without measurement.

## Related first-party skills

Children, advisory and independently selectable:

- `hono-routing` — routes, middleware order, context variables, validators and typed `hc` clients.
- `hono-runtime` — adapters, bindings, platform limits, streaming and portability.
- `hono-security-testing` — auth, authorization, CORS, CSRF, headers, error handling and request tests.

Cross-domain, only as required: `backend`, `backend-http-api`, `backend-validation`; `typescript`, `typescript-contracts`; `nodejs`, `nodejs-runtime`; `api-design`, `api-design-rest`; `authentication`, `authentication-authorization`; `database`, `database-transactions`; `message-queues` (planned); `testing`, `testing-integration`; `observability`, `observability-logging`; `cloudflare` (planned), `cloudflare-workers` (planned), `vercel` (planned); `devops-deployment`; `reliability-incident-response`.

## External recommendations

`cloudflare-official` (Cloudflare, Apache-2.0) is the only entry that applies, and only when the project targets Cloudflare and explicitly wants platform guidance. It is optional, disabled by default and never bundled. Verify the selector and per-skill license before use, and fall back to the official Hono and Cloudflare documentation. It does not make runtime-specific code portable.

## Sources

- Hono 5.0.0 documentation, *Hono* overview and features (npm dist-tag `latest` 5.0.0; accessed 2026-12-08): https://hono.dev/docs
- Hono, *App* (`app.route`, `basePath`, `onError`, `notFound`, `request`, strict mode, router option, Generics; accessed 2026-12-08): https://hono.dev/docs/api/hono
- Hono, *Context* (`c.env`, `c.set`/`c.get`, `c.var`, `executionCtx`, response helpers; accessed 2026-12-08): https://hono.dev/docs/api/context
- Hono, *Middleware* guide (registration order, `await next()`, early return; accessed 2026-12-08): https://hono.dev/docs/guides/middleware
- Hono, *Migration Guide* v4.13.x to v5.0.0 (ESM-only, Node 22.12+, adapters moved to `@hono/*`, `c.req.json()` returns `unknown`, wildcard semantics; accessed 2026-12-08): https://raw.githubusercontent.com/honojs/hono/main/docs/MIGRATION.md
- npm registry dist-tags for `hono` (`latest` 5.0.0, `next` 5.0.0-rc.1; checked 2026-12-08): https://registry.npmjs.org/-/package/hono/dist-tags
- GitHub releases for Hono (4.13.23 stable on 2026-11-26; security fixes for mount, csrf, TrieRouter and Bun path handling; accessed 2026-12-08): https://github.com/honojs/hono/releases

Version-dependent note: Hono 5 is a new major. Confirm the installed major before applying any example, and check whether the runtime adapter lives in `hono/*` (4.x) or `@hono/*` (5.x).

## Reference map

| File | Load when |
|---|---|
| [Discovery checklist](references/discovery.md) | Reading a Hono repository: versions, runtime, bindings, middleware, validation and tests. |
| [Child selection and portability](references/selection.md) | Choosing a child or cross-domain skill, and deciding whether code is portable or runtime-specific. |
| [Failure modes](references/failure-modes.md) | Diagnosing a runtime, context, middleware-order, validation or client-type problem. |
| [Sources and version notes](references/sources.md) | Checking a version-gated claim or recording what a review covered. |
