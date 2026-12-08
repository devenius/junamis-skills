---
name: nuxt-backend
description: "Use when building or reviewing Nuxt server code under server/: Nitro API routes and middleware, request body/query/param validation, error contracts and status codes, cookies and sealed sessions, CORS and security headers, server plugins and utilities, runtimeConfig access, and database boundaries inside handlers. Covers Nuxt 4 with Nitro 2 and the optional Nitro 3 migration, and keeps Vue app code out of the server graph."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nuxt
  category: full-stack
  kind: capability
---

# Nuxt backend

## Purpose and activation

Own the Nuxt server surface in `server/`: the route files, middleware, plugins and utilities that Nitro compiles, plus the contracts they expose. The deliverable is a handler with an explicit request shape, validation, authorization rule, success and error responses, and a runtime-config and data-access boundary that does not leak into the client bundle.

Activate when:

- adding or reviewing `server/api/**` or `server/routes/**` endpoints;
- reading a body, query string or router param and needing a validated, typed value;
- defining error status codes, error payloads or a shared handler wrapper;
- setting cookies, reading a session, or deciding between `useCookie` and h3 cookie helpers;
- enabling CORS or security headers on API routes;
- writing `server/middleware/**`, `server/plugins/**` or `server/utils/**`;
- reading `runtimeConfig` in a handler or debugging why an environment variable is not applied;
- deciding where a database client is opened, used or closed inside server code.

The task belongs here when the question is **what the server handler accepts, checks, returns and touches**. It does not belong here when the question is page rendering, client hydration, data-fetching cache policy or the deployment preset.

## When not to use

- **Pages, layouts, components, composables or hydration mismatches.** Use `nuxt-frontend`.
- **`useFetch`/`useAsyncData` options, SSR payloads, prerender and route-rule caching.** Use `nuxt-data-rendering`.
- **Nitro presets, build output, environment delivery at deploy time, CDN and rollback.** Use `nuxt-deployment`.
- **Generic HTTP, REST resource design or service layering.** Use `backend`, `backend-http-api` or `api-design-rest`.
- **Validation technique and schema design outside Nuxt.** Use `backend-validation`; this skill applies it at the Nitro boundary.
- **Session or authorization model design.** Use `authentication` and `authentication-authorization`; this skill covers Nuxt request-boundary mechanics.
- **Transaction isolation, retries and deadlocks.** Use `database-transactions`; this skill decides where the unit of work sits.
- **Vue reactivity, component state or template syntax.** Use `vue`.
- **A live production incident.** Stabilize and roll back first; return to handler design after recovery.

## Project discovery

Record evidence before changing a handler.

| Area | Evidence to collect |
|---|---|
| Versions | Installed `nuxt`, `nitropack` (Nitro 2) or `nitro` (Nitro 3), `h3` and `vue` versions from the lockfile or `node -p "require('nuxt/package.json').version"`. |
| Server builder | Whether `nuxt/server` resolves (Nuxt 4.6+), and whether the project is on Nitro 2, Nitro 3 or the Vite server. |
| Directory layout | Contents of `server/api`, `server/routes`, `server/middleware`, `server/plugins`, `server/utils`, `server/types`; Nuxt 4 uses `app/` for the Vue side. |
| Handler conventions | `defineEventHandler` from h3, `defineHandler` from `nuxt/server`, a shared wrapper, or raw `eventHandler`; method-suffixed file names (`.get.ts`, `.post.ts`). |
| Validation | Schema library and version (Zod, Valibot, ArkType), where schemas live, whether the client shares them, and how unknown fields are handled. |
| Auth and sessions | Session helper, cookie names and flags, principal shape, ownership checks, how 401 and 403 are represented. |
| Runtime config | `runtimeConfig` keys in `nuxt.config`, which are private versus `public`, the `NUXT_*` variables per environment, and whether schemas validate them. |
| Data access | Database client, where it is instantiated, connection reuse, transaction helper, and whether handlers call repositories or compose queries. |
| Deployment target | Nitro preset, Node or edge runtime, request timeout, body-size limit, filesystem and long-lived connection availability. |
| Observability | Request IDs, structured logs, error reporting, rate-limit signals and audit requirements. |
| Quality gates | The exact type-check, lint, test, build and preview commands the project uses. |

If the Nuxt major, server builder or runtime target cannot be established where the advice depends on it, stop and report the missing evidence instead of guessing.

### Version gates

| Installed version | Behaviour that changes the design | Discovery and fallback |
|---|---|---|
| Nuxt 4.7+ | Nitro 3 can be used opt-in by adding `nitro` to dependencies; Nuxt 5 is built on it. | Check for `nitro` in `package.json`. Otherwise the project runs Nitro 2 (`nitropack`). Nitro 3 is a release candidate in this line; treat it as experimental. |
| Nuxt 4.6+ | `nuxt/server` provides builder-agnostic imports (`defineHandler`, `readValidatedBody`, `useSession`). | On older Nuxt, use h3 and Nitro imports and the auto-imported helpers of that version. |
| Nuxt 4 | The Vue application lives in `app/`; `server/` stays at the project root. | Nuxt 3 reached end of life on 2026-07-31. Do not present Nuxt 3 layout as current. |
| Nitro 3 | Package renamed to `nitro`, H3 v2, auto-imports removed, Node.js 22.22+ required, presets renamed. | Import explicitly and verify each preset name in the installed package. Do not copy Nitro 2 examples verbatim. |
| Nuxt 4.7 runtime config | Values can be Standard Schema schemas; `compatibilityVersion: 5` changes environment-variable coercion. | Read the installed config and docs before changing coercion or defaults. |
| Nuxt 4.6 sessions | `useSession` from `nuxt/server` seals a cookie with `appSecret`; h3 also has same-named helpers that are not interchangeable. | Import the Nuxt one explicitly when that is what the project uses. |

## Workflow

1. **Discover the stack.** Fill the table above. Capture the current route list and one baseline request per changed route.
2. **State the contract.** Method, path, request content type, validated input, success status and body, error statuses and payload, auth rule, idempotency and cache headers. Write the negative cases.
3. **Choose the import surface.** Use `nuxt/server` when the project is 4.6+ and the helper is listed there. Use h3 or Nitro imports for raw-body, multipart, proxy, storage, cache or `event.node` needs, and keep the import style consistent with the file.
4. **Place the file correctly.** `server/api/foo.ts` serves `/api/foo`; `server/routes/foo.ts` serves `/foo`; method suffixes restrict the verb. Use `index.get.ts` for a namespace root.
5. **Validate at the boundary.** Prefer `readValidatedBody`, `getValidatedQuery` and `getValidatedRouterParams` with one schema. Reject unknown or mass-assignment fields and never pass raw `unknown` deeper than needed.
6. **Authorize in the handler.** Resolve the session or token on the server, check resource ownership, and return 401 or 403 deliberately. Middleware and route rules are not authorization boundaries.
7. **Keep orchestration thin.** Validate, authorize, call one service or repository function, map the result, set status and headers, return. Put shared logic in `server/utils` behind a named function.
8. **Bound side effects.** Use one unit of work for atomic writes, an idempotency key or unique constraint for retries, and `event.waitUntil` only for work that may be lost without breaking correctness.
9. **Verify every path.** Exercise success, invalid input, unauthenticated, forbidden, not found, conflict and dependency failure; check that private config never appears in the response.

## Correctness, security and operations

- **Never mix app and server code.** Do not import Vue components, composables or `#app` utilities into `server/`, and do not import `nuxt/server` code into the Vue app. The build should fail rather than silently ship it.
- **Private config stays private.** Only `runtimeConfig.public` reaches the client. Pass `event` to `useRuntimeConfig(event)` in handlers so runtime environment overrides apply. Never render or return private keys.
- **Environment casting is a trap.** Nitro casts `NUXT_*` values with `destr` unless a schema declares the type; a value such as `4848e0` can become a number. Use a schema or quoted values and verify the parsed type.
- **Validation is not authorization.** A schema proves shape, not ownership or role. Check both, and derive the tenant or user from the session rather than the body.
- **Middleware is a guard, not a boundary.** It runs before routes and must not return or close the response; it may inspect or extend `event.context` or throw. A route can still be reached if the matcher is wrong.
- **Route rules are not security.** `redirect`, `proxy` and `headers` rules may be handled by the hosting platform before server middleware; do not protect authorized endpoints with them.
- **CORS is explicit.** Use `cors: true` in route rules or `handleCors` from `nuxt/server` for the endpoints that need cross-origin access; avoid `*` with credentials, and answer preflight deliberately.
- **Cookies and sessions need flags.** `httpOnly`, `secure`, `sameSite` and `path` are part of the contract. Sealed sessions travel in the cookie and are limited to roughly 4096 bytes; keep large state server-side and reference it by id.
- **Secrets need stability.** `runtimeConfig.appSecret` is reserved by Nuxt; sessions and derived secrets break if it changes between instances or deployments. Set `NUXT_APP_SECRET` per environment and never commit it.
- **Errors are a contract.** Throw `createError({ status, statusText, data })`. In API routes `statusText` reaches the client while `message` does not; put machine-readable detail in `data`, not dynamic user input.
- **Database access is bounded.** Open or reuse the client in one place, use repository functions, and keep transactions out of the handler's control flow. Close nothing the runtime owns; check the deployment target for connection limits.
- **Post-response work is not durable by itself.** `event.waitUntil` extends the handler lifetime, but a crash can still lose the task. Use a queue when the work must survive.
- **Log safely.** Log an ID, route, status and duration; never log bodies, cookies, tokens or private config.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| App import in a server route | Move the shared type to `shared/` or duplicate the pure helper; keep Vue code out of `server/`. |
| Secret in the client payload | Move the key out of `runtimeConfig.public`, rotate it, and re-check the HTML and `_payload.json`. |
| Wrong status or swallowed error | Return the intended status explicitly, map known failures, and rethrow unknown ones instead of returning a 200 with an error body. |
| Validation after a side effect | Validate and authorize before the write; if the write already happened, report it and add a compensating action. |
| Middleware treated as auth | Add the check inside the handler or the data function it calls, and add a negative request that proves refusal. |
| Runtime env not applied | Check the `NUXT_` name, that the key exists in `nuxt.config`, and whether the process has the variable; remember `.env` is not read by the built server. |
| Nitro 2 example on Nitro 3 | Replace auto-imports with explicit imports, check H3 v2 signatures and confirm the preset name in the installed package. |
| Cookie silently dropped | Check size, flags, domain, path and whether the response also set a conflicting cookie. |
| CORS works in dev, fails in prod | Verify the production origin, preflight handling and that a CDN or proxy is not stripping headers. |
| Database exhaustion | Reuse the client, bound the pool for the target, and check serverless fan-out before raising limits. |
| Unknown version or runtime | Report `blocked`, name the missing evidence and ask for the smallest decision needed. |

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
pnpm dev
pnpm build
pnpm typecheck    # only if the project defines it
pnpm test         # only if the project defines it
```

Add task-specific evidence:

```bash
curl -i http://localhost:3000/api/your-route
curl -i -X POST http://localhost:3000/api/your-route -H 'content-type: application/json' -d '{"bad":true}'
```

Also capture an unauthenticated and a wrong-owner request, a check that the response contains no private config, and the server log for the same request IDs.

Complete when:

- Nuxt, Nitro or h3 and the server builder are recorded with evidence;
- the handler contract lists validated input, auth rule, success and error responses;
- validation and authorization happen before side effects;
- private config and secrets stay server-side, and cookie or session flags are explicit;
- data access goes through a named boundary with no open transaction left in a handler;
- success and negative paths were exercised, or their absence is reported;
- version-specific choices name the minimum version and fallback.

## Related first-party skills

Load on demand; none is mandatory.

- `nuxt` — family entry point when the task also crosses frontend, rendering or deployment concerns.
- `nuxt-frontend` and `nuxt-data-rendering` — ready siblings for pages, hydration, `useFetch`/`useAsyncData` and caching.
- `nuxt-deployment` — ready sibling for presets, runtime environment delivery and rollback.
- `backend`, `backend-http-api`, `api-design-rest` and `backend-validation` — HTTP semantics, resource design and validation method.
- `authentication` and `authentication-authorization` — session and policy design beyond Nuxt placement.
- `database` and `database-transactions` — schema, query design and transaction policy.
- `security` and `security-secrets` — threat modelling, headers, CSRF and secret handling.
- `nodejs` and `typescript` — runtime behavior and contract typing.
- `vue` and `frontend` — Vue semantics and UI method that stay on the app side.
- `testing` and `devops` (with `devops-deployment`) — test strategy, CI and operations.

## External recommendations

None. No Nuxt-specific external skill is registered in `catalog/external-skills.yaml`; use official Nuxt, Nitro and h3 documentation plus this skill's first-party guidance.

## Sources

- Nuxt documentation, "server" directory, accessed 2026-12-08: <https://nuxt.com/docs/4.x/directory-structure/server>.
- Nuxt documentation, "Runtime Config", accessed 2026-12-08: <https://nuxt.com/docs/4.x/guide/going-further/runtime-config>.
- Nuxt documentation, "Server Imports" (`nuxt/server`), accessed 2026-12-08: <https://nuxt.com/docs/4.x/guide/going-further/server-imports>.
- Nuxt documentation, "useCookie", accessed 2026-12-08: <https://nuxt.com/docs/4.x/api/composables/use-cookie>.
- Nuxt documentation, "createError", accessed 2026-12-08: <https://nuxt.com/docs/4.x/api/utils/create-error>.
- Nuxt documentation, "Error Handling", accessed 2026-12-08: <https://nuxt.com/docs/4.x/getting-started/error-handling>.
- Nuxt documentation, "Server Engine", accessed 2026-12-08: <https://nuxt.com/docs/4.x/guide/concepts/server-engine>.
- Nuxt documentation, "Rendering Modes" (route rules), accessed 2026-12-08: <https://nuxt.com/docs/4.x/guide/concepts/rendering>.
- Nuxt documentation, ".env", accessed 2026-12-08: <https://nuxt.com/docs/4.x/directory-structure/env>.
- Nuxt releases, v4.7.1 published 2026-11-30: <https://github.com/nuxt/nuxt/releases/tag/v4.7.1>.
- Nitro documentation, "Server Routes", accessed 2026-12-08: <https://nitro.build/guide/routing>.
- Nitro documentation, "Migration Guide" (Nitro 2 to 3), accessed 2026-12-08: <https://nitro.build/docs/migration>.
- Node.js releases: 26.14.0 (Lithium, Active LTS) and the release schedule, accessed 2026-12-08: <https://nodejs.org/en/about/previous-releases>.

Versions checked on 2026-12-08: Nuxt 4.7.1 (latest stable at check time), Nitro 2 stable line `nitropack` 2.13.6, Nitro 3 release candidate 3.0.261103-rc, Node.js 26.14.0 Active LTS. The project's lockfile always outranks these notes.

## Reference map

| File | Load when |
|---|---|
| [Nitro routing](references/nitro-routing.md) | Choosing between `server/api` and `server/routes`, method suffixes, params, middleware order, plugins, utils and import surfaces |
| [Validation and errors](references/validation-and-errors.md) | Validating body, query and params, designing error payloads, and mapping failures to statuses |
| [Security and sessions](references/security-and-sessions.md) | Cookies, sealed sessions, CORS, headers, authorization placement and secret handling |
| [Runtime config and data](references/runtime-config-and-data.md) | Reading `runtimeConfig`, debugging `NUXT_*` overrides, and bounding database access |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a claim |
