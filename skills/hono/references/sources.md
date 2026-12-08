# Sources and version notes

## When to load this reference

Load when a claim depends on a Hono major, a runtime version, a middleware package, a documented default or a page's availability, or when recording what a review actually inspected.

## Version anchors (checked 2026-12-08)

| Component | Anchor | Note |
|---|---|---|
| Hono | 5.0.0 (`latest`) | New major. ESM-only; Node.js 22.12+ on the Node adapter. |
| Hono 4 line | 4.13.23 (2026-11-26) | Previous stable line; still widely installed. |
| Hono `next` tag | 5.0.0-rc.1 | Pre-release; do not assume it is installed. |
| @hono/node-server | 2.1.11 (`latest`), 1.19.19 (`latest-1`) | 1.x and 2.x can coexist across projects. |
| @hono/zod-validator | 0.9.1 | Peer dependency on the installed Zod. |
| @hono/valibot-validator | 0.6.2 | Alternative validator package. |
| @hono/typebox-validator | 1.1.0 | Alternative validator package. |
| Node.js | 26.14.0 | Authoring environment, not a project requirement. |
| Deno | 2.9.8 (2026-10-21) | From the official GitHub release feed. |
| Bun | 1.4.5 (2026-11-19) | From the official GitHub release feed. |

Cloudflare Workers/workerd is versioned by compatibility date and flags; no single version is asserted here. Read the project's `wrangler` config and the Cloudflare documentation for the target.

Do not present this table as the project's inventory. Read `package.json`, the lockfile and the runtime config first.

## Sources consulted (opened 2026-12-08)

| Source | URL | Relevant content |
|---|---|---|
| Hono docs, overview | https://hono.dev/docs | Multi-runtime support, Web Standards, middleware list, presets |
| Hono docs, App | https://hono.dev/docs/api/hono | `app.route`, `basePath`, `onError`, `notFound`, `request`, strict mode, router option |
| Hono docs, Context | https://hono.dev/docs/api/context | `c.env`, `c.set`/`c.get`, `c.var`, `executionCtx`, response helpers, `ContextVariableMap` caveat |
| Hono docs, Routing | https://hono.dev/docs/api/routing | Registration order, wildcard, grouping order, `basePath` |
| Hono docs, Middleware guide | https://hono.dev/docs/guides/middleware | Onion order, `await next()`, early return |
| Hono docs, Validation | https://hono.dev/docs/guides/validation | Validator targets, content-type requirement, lowercase headers, third-party validators |
| Hono docs, RPC | https://hono.dev/docs/guides/rpc | `AppType`, `hc`, `InferResponseType`, global response, known issues |
| Hono docs, Testing | https://hono.dev/docs/guides/testing | `app.request`, env injection, runtime-specific harnesses |
| Hono docs, HTTPException | https://hono.dev/docs/api/exception | Throwing and handling, `getResponse`, cause |
| Hono docs, Best Practices | https://hono.dev/docs/guides/best-practices | `defineHandler`, `app.route` structure, HEAD behavior (5.x) |
| Hono migration guide | https://raw.githubusercontent.com/honojs/hono/main/docs/MIGRATION.md | v4.13 to v5 breaking changes |
| npm registry | https://registry.npmjs.org/-/package/hono/dist-tags | `latest` 5.0.0, `next` 5.0.0-rc.1 |
| GitHub releases | https://github.com/honojs/hono/releases | 4.13.23 and security fixes |
| Deno releases | https://api.github.com/repos/denoland/deno/releases/latest | v2.9.8 |
| Bun releases | https://api.github.com/repos/oven-sh/bun/releases/latest | bun-v1.4.5 |

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| Adapter import path | `hono/<runtime>` in 4.x; `@hono/*` in 5.x |
| Node adapter requirements | Hono 5 requires Node 22.12+; 4.x documents older floors |
| `c.req.json()` type | `unknown` in 5.x, `any` in 4.x |
| Wildcard matching | Changed in 5.x; optional parameter after wildcard unsupported |
| Signed cookies | Signature includes the cookie name in 5.x; v4 cookies fail verification |
| `defineHandler`/`defineMiddleware` | 5.x API from `hono/handler`; not present in 4.x |
| Validator package peer range | Match the installed Hono and schema library |
| Platform limits | Read the platform's current documentation; do not reuse numbers from memory |

## What does not count as evidence

- A blog post, an old snippet or this file as proof of runtime behavior.
- A version guessed from `package.json` without the lockfile.
- A benchmark with different hardware, payloads, warmup or run count.
- "Works locally" as proof of deployed binding, permission or limit behavior.
- A portability claim after testing only one adapter.
- Example snippets in this skill: they are illustrative and were not executed as project tests.

## Recording a review

```text
Skill: hono
Hono: <version>
Runtime/adapter: <runtime and package>
Node/Deno/Bun: <version if relevant>
Bindings: <names and types>
Middleware: <ordered summary>
Primary child: <routing | runtime | security-testing>
Change: <route | middleware | validator | binding | security control>
Evidence: <app.request tests, typecheck, local runtime smoke test>
Not verified: <production, limits, other adapters>
```

Update only with sources actually opened; keep the checked date.
