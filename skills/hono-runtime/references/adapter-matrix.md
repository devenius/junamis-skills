# Adapter matrix

## When to load this reference

Load when choosing or changing the runtime adapter, reading a Hono entry point, or explaining why local tooling and production behavior differ.

## What an adapter does

Hono's core produces a `fetch(Request, env, ctx)`-style handler. An adapter connects that handler to a runtime's server or platform invocation and may add runtime-specific helpers (static files, WebSocket upgrade, raw Node objects). Adapters are separate packages; in Hono 5 they live under `@hono/*` rather than `hono/*`.

## Targets

### Cloudflare Workers

- Entry: `export default app`, or `export default { fetch: app.fetch, scheduled }` when combining handlers.
- Bindings come from the platform and are read as `c.env.X`.
- Local: `wrangler dev` or the Cloudflare Vite plugin; config in `wrangler.jsonc`/`wrangler.toml`.
- `process.env` is not available by default; use `c.env` or `env()` from `hono/adapter`.
- Adapter package: `@hono/cloudflare-workers` in 5.x for Workers-specific helpers.

### Node.js

- Entry: `serve(app)` or `serve({ fetch: app.fetch, port })` from `@hono/node-server`.
- `serve()` wraps `node:http` and returns the server; close it on `SIGTERM`/`SIGINT` yourself.
- Raw request/response: `c.env.incoming`/`c.env.outgoing` with `HttpBindings`.
- Static files: `@hono/node-server/serve-static`.
- HTTP/2: pass `createServer` from `node:http2` (and `createSecureServer` for TLS).
- Hono 5 requires Node.js 22.12+ on this adapter.

### Deno

- Entry: `Deno.serve(app.fetch)`.
- Imports: JSR (`jsr:@hono/hono`) or npm (`npm:hono`); middleware and Hono should come from the same registry for type inference.
- Static files: `@hono/deno`.
- Tests: `Deno.test` with `@std/assert`.

### Bun

- Entry: `export default app` or `export default { port, fetch: app.fetch }`.
- Static files: `@hono/bun`.
- `Bun.serve` has its own request body limit (`maxRequestBodySize`); Hono's `bodyLimit` cannot enforce a larger one.
- Tests: `bun:test`.

### Vercel, Netlify, AWS Lambda, Lambda@Edge, Fastly, service workers

Each has its own package and export shape. Read the installed package README and the platform docs. Do not copy an entry point from another target; an API Gateway event is not a Fetch `Request`.

## Entry-point signals

| Code | Target |
|---|---|
| `export default app` | Workers, Bun, Deno Deploy |
| `export default { fetch: app.fetch, scheduled }` | Workers with extra handlers |
| `serve(app)` | Node via `@hono/node-server` |
| `Deno.serve(app.fetch)` | Deno |
| `export default { port, fetch }` | Bun |
| `export const handler = ...` | Lambda-style |

## Parity checks

| Check | Local | Deployed |
|---|---|---|
| Environment variables | `.dev.vars`, `.env`, shell | Platform secrets and vars |
| Bindings | Emulated or miniflare | Real platform objects |
| Compatibility flags | Local config | Deployment config |
| Limits | Usually not enforced | Enforced |
| Cold start | Usually warm | Real |
| Networking/subrequests | Unrestricted | Limited |

"Works locally" is not deployed evidence. State which layer was exercised.

## Choosing an adapter

1. Match the platform that actually runs the service, not the one in a tutorial.
2. Prefer the Web-Standards entry when the platform serves Fetch handlers natively; use a server adapter only where a server is required.
3. Keep runtime-specific imports in one module so portability hazards are visible.
4. Pin the adapter version with the Hono major.
