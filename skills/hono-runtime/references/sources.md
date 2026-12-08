# Sources and version notes

## When to load this reference

Load when a claim depends on a runtime version, adapter package, Hono major, platform limit or page availability, or when recording what a runtime review covered.

## Version anchors (checked 2026-12-08)

| Component | Anchor | Note |
|---|---|---|
| Hono | 5.0.0 (`latest`) | ESM-only; adapters moved to `@hono/*`. |
| Hono 4 line | 4.13.23 (2026-11-26) | Includes security fixes for `mount()`, `csrf()`, TrieRouter and Bun path handling. |
| @hono/node-server | 2.1.11 (`latest`), 1.19.19 (`latest-1`) | Node adapter; confirm which resolves. |
| Node.js | 26.14.0 | Authoring environment. Hono 5 requires Node 22.12+ on this adapter. |
| Deno | 2.9.8 (2026-10-21) | GitHub release feed. |
| Bun | 1.4.5 (2026-11-19) | GitHub release feed. |
| Cloudflare Workers | Compatibility-date based | No single version asserted; read the project config and platform docs. |

Do not present this table as the project's inventory. Read `package.json`, the lockfile and the runtime config.

## Sources consulted (opened 2026-12-08)

| Source | URL | Relevant content |
|---|---|---|
| Hono, *Cloudflare Workers* | https://hono.dev/docs/getting-started/cloudflare-workers | Entry shape, bindings, `.dev.vars`, secrets, `process.env` caveat, testing |
| Hono, *Node.js* | https://hono.dev/docs/getting-started/nodejs | `@hono/node-server`, `serve`, shutdown, `HttpBindings`, static files, HTTP/2 |
| Hono, *Deno* | https://hono.dev/docs/getting-started/deno | `Deno.serve`, JSR vs npm, `@hono/deno`, `Deno.test` |
| Hono, *Bun* | https://hono.dev/docs/getting-started/bun | Export shapes, `@hono/bun`, `maxRequestBodySize`, `bun:test` |
| Hono, *Adapter Helper* | https://hono.dev/docs/helpers/adapter | `env()`, `getRuntimeKey()` and runtime keys |
| Hono, *Context* | https://hono.dev/docs/api/context | `c.env`, `executionCtx`, `event` |
| Hono, *Middleware guide* | https://hono.dev/docs/guides/middleware | Middleware contract |
| Hono migration guide | https://raw.githubusercontent.com/honojs/hono/main/docs/MIGRATION.md | v5 adapter and runtime changes |
| npm registry | https://registry.npmjs.org/-/package/hono/dist-tags | `latest` 5.0.0 |
| npm registry | https://registry.npmjs.org/-/package/@hono%2fnode-server/dist-tags | 2.1.11 latest, 1.19.19 latest-1 |
| Deno releases | https://api.github.com/repos/denoland/deno/releases/latest | v2.9.8 |
| Bun releases | https://api.github.com/repos/oven-sh/bun/releases/latest | bun-v1.4.5 |

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| Adapter import path | `@hono/*` in 5.x, `hono/*` in 4.x |
| Node floor | Hono 5: Node 22.12+; earlier majors document other floors |
| `c.env.incoming`/`outgoing` | Node adapter only |
| `Bun.serve` body limit | Bun version and `maxRequestBodySize` |
| `nodejs_compat` behavior | Compatibility date and flags |
| Platform limits | Current platform documentation |
| `getRuntimeKey()` values | Installed Hono version |

## What does not count as evidence

- "Works locally" as proof of binding, permission or limit behavior.
- A portability claim after testing one adapter.
- A limit number remembered from an older platform plan.
- A bundle import that resolves locally but has no edge export.
- A version read from `package.json` when the lockfile differs.

## Recording a review

```text
Skill: hono-runtime
Hono: <version>
Runtime/adapter: <runtime and package>
Runtime version: <node/deno/bun/compatibility date>
Bindings: <names/types>
Secrets: <where stored, redaction>
Limits: <which platform doc checked>
Portability: <tested adapters>
Evidence: <commands, app.request tests>
Not verified: <production, other adapters, cold start>
```
