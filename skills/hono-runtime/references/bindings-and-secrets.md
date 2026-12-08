# Bindings and secrets

## When to load this reference

Load when defining or reviewing `c.env`, when a binding is missing or untyped, or when deciding where a secret lives.

## Bindings are a runtime contract

A binding is an object the platform injects for a deployment: a KV namespace, a D1 database, an R2 bucket, a Durable Object namespace, a queue producer, a Hyperdrive connection string, a service binding, a plain variable or a secret. It exists only where the platform provides it. Hono types it; it does not create it.

```ts
type Bindings = {
  DB: D1Database
  CACHE: KVNamespace
  UPLOADS: R2Bucket
  ENVIRONMENT: 'development' | 'preview' | 'production'
  JWT_SECRET: string
}

const app = new Hono<{ Bindings: Bindings }>()
```

`Bindings` is erased at runtime. A missing binding is `undefined` unless you check it.

## Fail fast, safely

```ts
const required = ['DB', 'JWT_SECRET'] as const

app.use('*', async (c, next) => {
  const missing = required.filter((k) => !c.env[k])
  if (missing.length) {
    console.error('missing bindings', missing) // server-side only
    return c.json({ error: 'service unavailable' }, 503)
  }
  await next()
})
```

- Do not return the missing binding names or values to the client.
- Validate types where the platform gives strings (URLs, booleans, enums).
- Validating once per request is acceptable; validating at startup is better where the runtime has a startup phase.

## Local emulation

| Runtime | Local config | Secret file |
|---|---|---|
| Cloudflare Workers | `wrangler.jsonc` bindings | `.dev.vars` (never commit) |
| Node | `.env` loaded by the app/tool | `.env` (never commit) |
| Deno | `deno.json` / env | `.env` or shell |
| Bun | `bunfig.toml` / env | `.env` |
| Lambda | SAM/template | CI secret / environment |

Keep local names identical to production names so code does not branch on environment. Use fake local values, not production credentials.

## Secrets versus variables

| | Secret | Plain variable |
|---|---|---|
| Examples | API keys, JWT signing keys, DB passwords | Region, feature flag, public base URL |
| Exposure | Server only | May be public |
| Storage | Platform secret store | Config file or environment |
| Rotation | Supported, planned | Redeploy |

Never place a secret in a `VITE_`, `PUBLIC_`, `NEXT_PUBLIC_` or similarly exposed prefix. Never log `c.env`, the whole request, authorization headers or cookies. Redact in the logger.

## Platform-specific bindings

Cloudflare KV, D1, R2, Durable Objects, Queues and Hyperdrive are Cloudflare services. On Node, Deno or Bun, provide equivalent implementations (a database client, an object-store SDK, a queue library) behind a small interface. Do not mock a platform object in production code.

The Node adapter's `c.env.incoming`/`c.env.outgoing` are Node HTTP objects, typed with `HttpBindings`. They do not exist on Workers.

## Review checklist

- `c.env` has a type, no `any`.
- Every used binding is declared in the deployment config and the local config.
- Secrets are separated from vars and never in the client bundle.
- Missing bindings produce a safe error, with detail only in server logs.
- Tests use fake bindings and not production data.
- The binding interface is portable where portability is claimed.
