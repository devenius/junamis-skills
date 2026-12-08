# Discovery checklist

## When to load this reference

Load before giving Hono advice. A Hono answer that assumes the wrong major, runtime or binding set is usually worse than no answer, because the same import path and the same `c.env` expression mean different things on different stacks.

## The five questions

1. **Which Hono major?** Read the lockfile, not only `package.json`. Hono 5.0.0 is the latest release at authoring; the 4.13.x line is still common. Major differences that change advice:
   - Hono 5 is ESM-only and requires Node.js 22.12+ on the Node adapter; TypeScript needs `moduleResolution` `bundler`, `node16` or `nodenext`.
   - Hono 5 moved runtime adapters from `hono/<runtime>` to `@hono/*` packages.
   - Hono 5 makes `c.req.json()` return `unknown`, `c.req.query()` values possibly `undefined`, and `c.json()` throw on non-serializable values.
   - Hono 5 changed wildcard matching and signed-cookie signatures.
2. **Which runtime and adapter?** Find the entry point and the import that actually serves requests.
3. **Which bindings?** Read the `c.env` type and the runtime config, then compare with the deployment manifest.
4. **Which middleware and in what order?** List registrations top to bottom; order is behavior.
5. **Which contracts?** Validators, `Variables`, response helpers and the `hc` client type.

## Evidence table

| Area | Files to read | What to record |
|---|---|---|
| Hono version | `package.json`, lockfile, `npm ls hono` | Exact major.minor.patch |
| Runtime | entry point, adapter imports, `wrangler.jsonc`/`wrangler.toml`, `deno.json`, `bunfig.toml`, `Dockerfile`, serverless config | Runtime, adapter package, compatibility date/flags |
| Bindings | `c.env` type, generated `Env`/`CloudflareBindings`, `.dev.vars`, `.env`, platform config | Each binding, its type, secret vs plain var, local emulation |
| App structure | `src/index.ts`, feature modules, `app.route`, `basePath` | Route tree and mounting order |
| Middleware | `app.use`, route-level middleware, `app.on` | Order, path scope, method scope |
| Validation | validator imports, `c.req.valid` | Package, target, schema, bounds, error hook |
| Context | `new Hono<...>`, `ContextVariableMap` augmentation | `Bindings`, `Variables`, any `any` |
| Errors | `HTTPException`, `onError`, `notFound` | Envelope, status mapping, leakage risk |
| Client | `hc`, exported `AppType` | Whether client imports server runtime code |
| Tests | test files, runner config | `app.request` coverage, env fixtures, denial cases |

## Read-only commands

```bash
node --version
npm ls hono @hono/node-server @hono/zod-validator @hono/standard-validator --depth=0
rg -n "from 'hono|from '@hono/" src/
rg -n "new Hono<|Bindings|Variables|ContextVariableMap" src/
rg -n "app\.(use|route|on|onError|notFound|basePath|mount)\(" src/
rg -n "c\.env\.|c\.set\(|c\.get\(|c\.var\.|c\.req\.valid" src/
rg -n "export default app|export default \{|fetch: app\.fetch|serve\(|Deno\.serve|Bun\.serve" src/
rg -n "wrangler|compatibility_date|compatibility_flags|nodejs_compat" .
```

## Runtime signals

| Signal | Likely runtime | Still verify |
|---|---|---|
| `export default app` or `export default { fetch }` | Cloudflare Workers, Bun, Deno Deploy | Config file and bindings |
| `@hono/node-server` `serve()` | Node.js | Node version and server shutdown handling |
| `Deno.serve(app.fetch)` | Deno | `deno.json` imports (npm vs JSR) |
| `export default { port, fetch }` | Bun | `bunfig.toml` and `maxRequestBodySize` |
| `@hono/aws-lambda` handler export | AWS Lambda | API Gateway event version |
| `@hono/vercel` | Vercel | Edge vs Node function |

Do not infer the runtime from a single import. A Workers project may still bundle a Node compatibility layer, and a Node project may import a Web-API-only helper.

## Minimum inventory to report

```text
Skill: hono
Hono: <version>
Runtime/adapter: <runtime> via <package>
Node/Deno/Bun: <version if relevant>
Bindings: <names, types, secret or not>
Middleware order: <ordered list>
Validation: <packages and targets>
Context types: <Bindings, Variables, any>
Error contract: <envelope and statuses>
Client: <hc usage and import boundary>
Tests: <runner and coverage>
Primary child: <routing | runtime | security-testing>
Not verified: <production, limits, other adapters>
```

## Stop conditions

- The lockfile and `package.json` disagree and the resolved version changes the advice.
- Adapter imports and runtime config point at different targets.
- `c.env` is untyped and the task depends on a binding that may not exist.
- The task requires a platform limit or a production behavior you cannot observe locally.

Report these as blockers or as unverified items; do not fill the gap with a guess.
