---
name: hono-runtime
description: "Work at the boundary between a Hono application and its runtime: choose and configure adapters (Cloudflare Workers, Node.js, Deno, Bun, Vercel, Netlify, AWS Lambda), type and validate c.env bindings and secrets, reason about platform limits and cold starts, use streaming and waitUntil correctly, and prove or retract portability claims. Use when code works locally but fails deployed, when a binding is missing, when Node-only APIs break on an edge runtime, or when moving a service between runtimes. Does not own routing mechanics, auth policy or Cloudflare account operations."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: hono
  category: backend
  kind: capability
---

# Hono runtime, bindings and portability

Hono speaks Web Standards, and every runtime implements a slightly different subset of them. `Request`, `Response`, `URL`, `fetch`, `crypto` and streams are the portable core. `process.env`, `fs`, `Buffer`, `node:http`, platform storage objects, `waitUntil`, compatibility flags and limits are not portable. This skill owns that boundary: what is actually available here, how it is typed, and what evidence supports a claim that code can move.

## Purpose and activation

Activate when the task is:

- choosing or changing an adapter for Workers/Pages, Node.js, Deno, Bun, Vercel, Netlify, AWS Lambda, Lambda@Edge, Fastly or another target;
- typing `c.env` for bindings and secrets and failing fast when one is missing;
- diagnosing "works in local dev, fails deployed" differences in bindings, permissions, limits or compatibility flags;
- auditing Node-only APIs, native modules or packages without edge-compatible exports;
- planning a move between runtimes, or documenting intentional runtime coupling;
- `waitUntil`, queues, scheduled handlers, streaming/SSE, abort handling or cold-start behavior;
- bundle size, startup time, compatibility dates and flags.

Outcome: a named runtime and adapter, an inventory of available APIs and bindings, a typed environment, bounded resource use, and an honest portability statement backed by what was actually run.

## When not to use

- The problem is route matching, middleware order, context variables, validators or the `hc` client: use `hono-routing`.
- The problem is auth, CORS, CSRF, secure headers, rate limits or the error envelope: use `hono-security-testing`.
- The task is Cloudflare account, WAF, DNS, Workers deployment or platform operations: use `cloudflare` (planned), `cloudflare-workers` (planned) or `devops-deployment`.
- The task is Node process behavior, signals or module loading independent of Hono: use `nodejs` or `nodejs-runtime`.
- The task is secret storage and rotation policy: use `security-secrets`.
- The task is durable job design: use `message-queues` (planned) or `backend-resilience`.
- The task is a release pipeline or rollback: use `devops-deployment` or `reliability-rollback`.

## Project discovery

| Area | Evidence |
|---|---|
| Runtime | Entry point, export shape (`export default app`, `export default { fetch }`, `serve()`, `Deno.serve`, `export default { port, fetch }`, Lambda handler), adapter package |
| Hono major | Lockfile. 5.0.0 latest at authoring; 4.13.x common. Hono 5 moved adapters to `@hono/*` and requires Node 22.12+ on the Node adapter. |
| Runtime version | `node --version`, `deno --version`, `bun --version`, Workers compatibility date/flags. Deno 2.9.8 and Bun 1.4.5 were latest at authoring; the project's version is what matters. |
| Config | `wrangler.jsonc`/`wrangler.toml`, `deno.json`, `bunfig.toml`, `Dockerfile`, serverless config, `compatibility_date`, `compatibility_flags`, `nodejs_compat` |
| Bindings | `c.env` type, generated env types, KV/D1/R2/DO/Queues/Hyperdrive/service bindings, `process.env` usage |
| Secrets | Wrangler secrets vs vars, `.dev.vars`, `.env`, CI secrets, client-exposed prefixes |
| Limits | Platform docs for CPU, wall time, memory, body size, subrequests, stream duration; current deployment plan |
| Background | `waitUntil`, queues, `scheduled`, cron |
| Streaming | SSE/ReadableStream routes, abort handling, proxy buffering |
| Dependencies | Edge-compatible exports, native addons, bundle size |
| Tests | Adapter-level tests, local emulation, binding mocks, portability smoke tests |

```bash
node --version; deno --version 2>/dev/null; bun --version 2>/dev/null
npm ls hono @hono/node-server --depth=0
rg -n "from '@hono/|from 'hono/(node|bun|deno|cloudflare|vercel|netlify|aws|lambda|service)" src/
rg -n "c\.env\.|process\.env|executionCtx|waitUntil|incoming|outgoing" src/
rg -n "compatibility_date|compatibility_flags|nodejs_compat|bindings|vars|secrets" wrangler.* 2>/dev/null
rg -n "node:|require\('(fs|path|buffer|http)'\)|from '(fs|path|buffer|http)'" src/
```

If the entry point and the config disagree about the runtime, report both and stop before editing.

## Workflow

1. **Discover the runtime.** Read adapter imports, entry point, runtime config, `c.env` types, dependencies and deployment manifest. Record Hono major, runtime, adapter and compatibility settings.
2. **Inventory portability hazards.** List Node-only APIs, native modules, filesystem/network assumptions, global state, binding-specific code and packages without edge exports.
3. **Choose the coupling.** Decide whether the task stays portable or intentionally uses platform features. Name the cost, the isolation boundary and the fallback.
4. **Type the environment.** Define `Bindings` for every binding and secret, validate required values at startup or at the request boundary, and avoid `any`. Keep local emulation aligned with production.
5. **Respect limits.** Bound request bodies, stream lifetimes, CPU-heavy work and subrequests. Move durable or long work to queues or scheduled handlers.
6. **Verify in the target.** Run the runtime's local tooling, exercise bindings and a failure path, and smoke-test a second adapter only if portability is claimed. Report what was emulated versus deployed.

## Adapter matrix

| Target | Entry shape | Local tooling | Main adapter package |
|---|---|---|---|
| Cloudflare Workers | `export default app` or `export default { fetch: app.fetch, scheduled }` | `wrangler dev` / Vite plugin | `@hono/cloudflare-workers` (5.x) |
| Node.js | `serve(app)` or `serve({ fetch: app.fetch, port })` | `node`/`tsx`/`vite` | `@hono/node-server` |
| Deno | `Deno.serve(app.fetch)` | `deno task` | `@hono/deno` for static files |
| Bun | `export default app` or `export default { port, fetch }` | `bun run --hot` | `@hono/bun` for static files |
| Vercel | Adapter export | `vercel dev` | `@hono/vercel` |
| Netlify | Adapter export | Netlify CLI | `@hono/netlify` |
| AWS Lambda | Exported handler | SAM/local emulation | `@hono/aws-lambda` |
| Lambda@Edge | Exported handler | Limited local emulation | `@hono/lambda-edge` |

Verify the installed package names in the lockfile; Hono 5 moved these out of core.

## Web APIs versus Node APIs

Portable in a Web-Standards runtime: `Request`, `Response`, `Headers`, `URL`, `URLSearchParams`, `fetch`, `crypto` (`subtle`, `randomUUID`, `getRandomValues`), `TextEncoder`/`TextDecoder`, `ReadableStream`/`WritableStream`, `AbortSignal`, `FormData`, `Blob`, `atob`/`btoa`.

Usually Node-specific: `fs`, `path`, `Buffer`, `process`, `node:http`, `node:stream` (the Node flavor), native addons, `__dirname`.

On Cloudflare Workers, `process.env` is not available by default; use `c.env` or `env()` from `hono/adapter`. `nodejs_compat` and related flags add some Node APIs, but they do not make every package edge-safe. Check the bundle, not only the import.

`getRuntimeKey()` from `hono/adapter` returns `workerd`, `deno`, `bun`, `node`, `edge-light`, `fastly` or `other`; use it for diagnostics or deliberate branching, not as a substitute for capability checks.

## Bindings and secrets

```ts
type Bindings = {
  DB: D1Database
  CACHE: KVNamespace
  UPLOADS: R2Bucket
  JWT_SECRET: string
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/api/*', async (c, next) => {
  if (!c.env.DB || !c.env.JWT_SECRET) {
    return c.json({ error: 'misconfigured' }, 500)
  }
  await next()
})
```

- A binding is a runtime-provided object, not a portable module. Cloudflare KV/D1/R2/DO/Queues/Hyperdrive/service bindings have no meaning on Node unless you provide an equivalent.
- `Bindings` is compile-time only. Validate required values at runtime, and return a safe 500 rather than leaking which secret is missing.
- Secrets belong in the platform's secret store (Wrangler secret, `.dev.vars` locally, CI secret, environment variable). Never commit them, log them, or expose them through a client-visible prefix (`VITE_`, `PUBLIC_`, `NEXT_PUBLIC_`).
- Separate development, preview and production bindings; do not point tests at production data.
- Node's adapter exposes the raw request/response as `c.env.incoming`/`c.env.outgoing` when typed with `HttpBindings`; that is Node-specific by design.

## Limits, background work and streaming

- **Limits** (CPU time, wall time, memory, body size, subrequests, connections, stream duration, cold starts) are platform- and plan-specific. Read the current platform documentation; do not reuse numbers from memory or from this skill.
- **`waitUntil`** (`c.executionCtx.waitUntil(promise)` on Workers) keeps work alive after the response, but it is not durable and may be lost when the isolate ends. Use it for best-effort logging or cache writes. Use a queue or scheduled handler for anything that must run or retry.
- **Queues and scheduled handlers** are the durable path; they also give retries and backpressure.
- **Streaming** with `stream()`/`streamText()` from `hono/streaming` or a raw `ReadableStream` reduces memory and time-to-first-byte, but adds abort and backpressure concerns. Handle `c.req.raw.signal`, stop on abort, and expect proxy buffering to break SSE unless disabled.
- **Cold starts** are affected by bundle size, top-level work and dependencies. Keep module initialization cheap and move work into the request.

## Portability

| Class | Evidence needed |
|---|---|
| Web-Standards portable | Smoke test on a second adapter |
| Adapter-specific | Named adapter and local tooling |
| Binding-specific | Binding type and emulation |
| Compatibility-flag-dependent | Compatibility date and flags |

Claim portability only after running a second adapter. Otherwise say "designed to be portable; only <adapter> was exercised". Intentional coupling is valid if documented and isolated.

## Observability and errors

Log the resolved Hono, adapter and runtime versions at startup. Propagate a request ID. Redact authorization headers, cookies, tokens and personal data. Let uncaught errors reach one handler that returns a safe response and logs the detail server-side. Do not return platform HTML or stack traces to API clients.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Node-only API on an edge runtime | `fs`/`Buffer`/`process` import or bundle error | Web API replacement, or isolate it behind an adapter |
| Binding assumed but absent | `c.env.X` undefined | Declare it and validate; do not fake platform objects |
| `c.env` typed as `any` | Missing binding fails only at request time | Define `Bindings` and check required values |
| Works locally, fails deployed | Binding, permission or limit differs | Compare config; treat local as emulation |
| `waitUntil` work lost | Post-response side effect missing | Enqueue durable work |
| Portability claimed | Only one adapter tested | State the tested adapter, or test a second |

When the runtime, adapter or binding semantics cannot be established, report a blocker with the evidence collected.

## Verification and completion criteria

- Local run with the target runtime's tooling, exercising a binding and a failure path.
- A missing-binding or misconfiguration test returning a safe error.
- `app.request` tests for behavior that does not need the adapter.
- Bundle/import check for Node-only dependencies.
- Second-adapter smoke test only when portability is claimed.
- Typecheck.

Complete when the runtime and adapter are named, available APIs and bindings are listed, limits and secrets are addressed, portable versus platform-specific code is distinguished, and every claim is marked tested or unverified.

## Related first-party skills

- `hono` — family entry and discovery.
- `hono-routing` — request pipeline and context typing consumed by adapters.
- `hono-security-testing` — secrets, auth and error behavior in the runtime.
- `cloudflare` (planned), `cloudflare-workers` (planned) — Cloudflare platform services and operations.
- `nodejs`, `nodejs-runtime` — Node adapter, process and compatibility behavior.
- `backend-configuration` — configuration schema and secret boundaries.
- `backend-resilience` — timeouts, degradation and background work.
- `message-queues` (planned) — durable work when `waitUntil` is insufficient.
- `devops-deployment` — release pipeline and environment promotion.
- `observability`, `observability-logging` — platform logs, metrics and traces.
- `security-secrets` — secret storage and rotation.

## External recommendations

None recorded for this skill. When the target is Cloudflare, the family entry `hono` records `cloudflare-official` (optional, disabled by default, never bundled); verify its selector and per-skill license before use. A recommendation does not make a binding portable.

## Sources

- Hono 5.0.0 documentation, *Cloudflare Workers* (entry shape, bindings, `.dev.vars`, secrets, `process.env` caveat, testing; accessed 2026-12-08): https://hono.dev/docs/getting-started/cloudflare-workers
- Hono, *Node.js* (`@hono/node-server`, `serve`, shutdown, `HttpBindings`, static files, HTTP/2; accessed 2026-12-08): https://hono.dev/docs/getting-started/nodejs
- Hono, *Deno* (`Deno.serve`, JSR vs npm imports, `@hono/deno` static files, `Deno.test`; accessed 2026-12-08): https://hono.dev/docs/getting-started/deno
- Hono, *Bun* (export shapes, `@hono/bun`, `maxRequestBodySize`, `bun:test`; accessed 2026-12-08): https://hono.dev/docs/getting-started/bun
- Hono, *Adapter Helper* (`env()`, `getRuntimeKey()` and runtime keys; accessed 2026-12-08): https://hono.dev/docs/helpers/adapter
- Hono, *Context* (`c.env`, `executionCtx`, `event`; accessed 2026-12-08): https://hono.dev/docs/api/context
- Hono, *Migration Guide* (adapters moved to `@hono/*` in v5; accessed 2026-12-08): https://raw.githubusercontent.com/honojs/hono/main/docs/MIGRATION.md
- npm dist-tags (`hono` 5.0.0, `@hono/node-server` 2.1.11; checked 2026-12-08): https://registry.npmjs.org/-/package/hono/dist-tags
- Deno 2.9.8 and Bun 1.4.5 release feeds (checked 2026-12-08): https://api.github.com/repos/denoland/deno/releases/latest and https://api.github.com/repos/oven-sh/bun/releases/latest

Version-dependent note: adapter package names, Node floors and runtime APIs change across Hono majors and runtime releases. Confirm the installed versions before applying an example.

## Reference map

| File | Load when |
|---|---|
| [Adapter matrix](references/adapter-matrix.md) | Choosing an adapter, entry shape and local tooling per runtime. |
| [Bindings and secrets](references/bindings-and-secrets.md) | Typing `c.env`, separating secrets, and validating configuration. |
| [Limits, background work and portability](references/limits-and-portability.md) | Reasoning about resource limits, `waitUntil`, streaming, cold starts and migration claims. |
| [Failure modes](references/failure-modes.md) | Diagnosing local-versus-deployed differences and portability breakage. |
| [Sources and version notes](references/sources.md) | Checking a version-gated claim or recording what a review covered. |
