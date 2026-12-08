# Sources and version notes

## When to load this reference

Load when a claim depends on the Hono major, a validator package version, a documented default, or when recording what a routing review covered.

## Version anchors (checked 2026-12-08)

| Component | Anchor | Note |
|---|---|---|
| Hono | 5.0.0 (`latest`) | ESM-only; new major. |
| Hono 4 line | 4.13.23 (2026-11-26) | Still widely installed. |
| @hono/zod-validator | 0.9.1 | Peer-depends on Zod and Hono; check ranges. |
| @hono/valibot-validator | 0.6.2 | Alternative. |
| @hono/typebox-validator | 1.1.0 | Alternative. |
| @hono/standard-validator | Not pinned here | Standard Schema adapter; check the registry. |
| TypeScript | Project-defined | `strict: true` is required for reliable `hc` inference. |

Do not present this table as the project's inventory. Read the lockfile and `npm ls`.

## Sources consulted (opened 2026-12-08)

| Source | URL | Relevant content |
|---|---|---|
| Hono, *Routing* | https://hono.dev/docs/api/routing | Methods, `app.on`, wildcard, grouping, `basePath`, registration priority, regexp params |
| Hono, *Middleware* guide | https://hono.dev/docs/guides/middleware | Handler/middleware contract, execution order, `await next()`, built-in middleware |
| Hono, *Context* | https://hono.dev/docs/api/context | `c.set`/`c.get`, `c.var`, `Bindings`, `ContextVariableMap` warning, response helpers |
| Hono, *Validation* | https://hono.dev/docs/guides/validation | Targets, content-type requirement, lowercase headers, multiple validators, Zod/Standard Schema |
| Hono, *RPC* | https://hono.dev/docs/guides/rpc | `AppType`, `hc`, status inference, `ApplyGlobalResponse`, not-found, params, known issues |
| Hono, *Testing* | https://hono.dev/docs/guides/testing | `app.request`, env injection |
| Hono, *HTTPException* | https://hono.dev/docs/api/exception | `getResponse`, context header caveat |
| Hono, *Best Practices* | https://hono.dev/docs/guides/best-practices | `defineHandler`, larger-app structure, HEAD behavior |
| Hono migration guide | https://raw.githubusercontent.com/honojs/hono/main/docs/MIGRATION.md | v5 changes to `c.req.json`, query, wildcard, cookies, adapters |
| npm registry | https://registry.npmjs.org/-/package/hono/dist-tags | `latest` 5.0.0 |

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| `c.req.json()` type | `unknown` in 5.x; `any` in 4.x |
| `c.req.query()` result | Values may be `undefined` in 5.x |
| Wildcard behavior | Unified in 5.x; optional param after wildcard unsupported |
| `defineHandler`/`defineMiddleware` | 5.x (`hono/handler`) |
| Adapter path | `@hono/*` in 5.x |
| Validator error-hook option names | Installed package README |
| `hc` inference | Installed Hono version on both sides |

## What does not count as evidence

- A snippet from a blog or an older Hono major.
- A compiling client without a runtime response test.
- A passing happy-path test with no denial or malformed-input case.
- A version read from `package.json` when the lockfile resolves another.

## Recording a review

```text
Skill: hono-routing
Hono: <version>
Validator: <package and target>
Context: <Bindings, Variables, any>
Route: <pattern and handlers>
Middleware order: <list>
Client: <hc boundary and version alignment>
Evidence: <app.request tests, typecheck>
Not verified: <other routes, streaming, other runtimes>
```
