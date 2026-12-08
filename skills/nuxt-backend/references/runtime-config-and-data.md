# Runtime config and database boundaries

## When to load this reference

Load when a handler reads configuration, when an environment variable is not taking effect, or when deciding where a database client lives and how a handler uses it.

## runtimeConfig

Define keys in `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  runtimeConfig: {
    apiSecret: '',            // server only
    databaseUrl: '',          // server only
    public: {
      apiBase: '/api',        // sent to the client
    },
  },
})
```

Read them with `useRuntimeConfig(event)` in server code and `useRuntimeConfig()` in the Vue app.

- **Private keys** (top level) exist only on the server.
- **`public` keys** are serialized into the page payload and visible to every client. Never put a secret there, even temporarily.
- `runtimeConfig.app` and `runtimeConfig.appSecret` are reserved by Nuxt.
- Pass `event` in server routes so runtime environment overrides are applied. Without it you may read the build-time object.
- On the server the config is read-only (and shared across requests under Nitro 3). Do not mutate it per request; that leaks between requests.
- Values must be serializable. Functions, `Map`, `Set` and class instances do not survive; put that code in a plugin instead.
- `appConfig` is for build-time values that change reactively in the app; do not use it for secrets.

## Environment variables

Runtime config values are replaced at runtime by matching variables:

- Prefix `NUXT_`, uppercase, `_` separates nested keys: `runtimeConfig.public.apiBase` becomes `NUXT_PUBLIC_API_BASE`.
- The key must already be declared in `nuxt.config`. Arbitrary env vars are not exposed.
- `.env` is read by the Nuxt CLI in dev, build and generate only. A built server does **not** read it; provide variables through the host, container or process manager.
- `nuxt preview` loads `.env` for convenience; that is not the production behavior.
- Values are cast with `destr` unless a schema declares the type. `NUXT_MY_VAR=4848e0` can become a number; wrap the value in literal double quotes to keep it a string, or declare a schema.
- With `future.compatibilityVersion: 5`, values are converted to the type of the default they replace instead of being cast freely.
- A value set in `nuxt.config` (including one read from `process.env`) is written into the server build. Leave private defaults empty and supply them at runtime.
- With a schema, a missing required value stops the server at startup. Without a schema, a typo in the variable name fails silently.

Discovery:

```bash
printenv | grep '^NUXT_'
node -e "const c=require('nuxt'); console.log(c.version ?? '')"
grep -n "runtimeConfig" nuxt.config.ts
```

Do not print secret values into shared logs; print the key names and whether they are set.

## Database access boundary

- Configure the client once, through the Nitro server runtime or a server plugin, and expose a small repository or service module in `server/utils`.
- Handlers call named functions such as `findProjectForUser(id, userId)`; they do not compose SQL, open connections or manage transactions inline.
- Reuse connections. Serverless and edge targets multiply instances, so a per-request pool can exhaust the database; size the pool for the target and use a pooled connection string where the provider offers one.
- Always scope queries by the authenticated owner or tenant at the query, not only in a prior check.
- Keep one unit of work for related writes; a transaction policy belongs to `database-transactions`.
- Do not close a connection the runtime owns. Do clean up resources you opened.
- Map database errors to stable HTTP responses: unique violation to `409`, missing row to `404`, validation to `400`. Do not leak driver messages.
- In edge runtimes, check that the driver is supported and that the deployment target allows the connection. Many edge targets require HTTP-based database drivers.
- `useDatabase()` is a Nitro runtime API (`nitropack/runtime` in the Nitro 2 line); if you need it, import it from the runtime package rather than assuming it is global under Nitro 3.

## Caching and storage inside a handler

- `useStorage()` and the cached-handler helpers are Nitro runtime features, not `nuxt/server` ones. They are tied to the configured storage drivers and the deployment target.
- A cache backed by filesystem or memory behaves differently on a multi-instance or serverless deployment. Name the driver and the invalidation path.
- Do not cache authenticated responses in a shared cache without a key that includes the identity.

## Verification

- Print the resolved key names and types at startup (never the values of secrets).
- Send a request with an unset variable and confirm the failure is intentional, not a silent fallback.
- Check the built output does not contain a private value: search the server output and the client payload separately.
- Run a query as two different users and confirm each sees only its own rows.
- Record the database driver, pool setting and deployment target when performance is in question.

## Checklist

- [ ] Every runtime key is declared and typed.
- [ ] Secrets are private, empty by default in config, and supplied at runtime.
- [ ] The variable name matches the nested key and the target environment sets it.
- [ ] No private value appears in the client payload.
- [ ] Database access is behind a named server module, scoped by identity.
- [ ] Connection reuse and pool size match the deployment target.
- [ ] Errors are mapped, not leaked.
