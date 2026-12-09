# Configuration

## When to load this reference

Load when editing `medusa-config.ts`, choosing environment variables, handling secrets, setting CORS or security headers, connecting PostgreSQL, or running and rolling back migrations.

## Configuration shape

```ts
// medusa-config.ts
import { loadEnv, defineConfig } from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    workerMode: (process.env.MEDUSA_WORKER_MODE as
      | "shared" | "server" | "worker") || "shared",
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },
  admin: {
    disable: process.env.DISABLE_MEDUSA_ADMIN === "true",
    backendUrl: process.env.MEDUSA_BACKEND_URL,
  },
  modules: [],
  plugins: [],
})
```

Top-level keys: `projectConfig`, `admin`, `modules`, `plugins`, `featureFlags`, `logger`, `bundle`.

## projectConfig

| Key | Purpose |
|---|---|
| `databaseUrl` / `databaseName` | PostgreSQL connection |
| `databaseDriverOptions` | TLS, pool (`min`, `max`, `idleTimeoutMillis`), dynamic password for IAM auth (v2.18.0+) |
| `databaseLogging` | Log SQL (default `false`; keep off in production) |
| `redisUrl`, `redisOptions`, `redisPrefix`, `sessionOptions` | Session store in Redis (default in-memory when `redisUrl` is unset) |
| `cookieOptions` | `secure`, `sameSite`, `maxAge`, `httpOnly`, `domain`, `path` (v2.8.5+) |
| `workerMode` | `shared`, `server` or `worker` |
| `http.*` | JWT and cookie secrets, CORS, compression, security headers, auth methods, restricted fields, relation limits |

## Environment variables

| Variable | Notes |
|---|---|
| `DATABASE_URL` | `postgres://user:password@host:5432/dbname` |
| `REDIS_URL` | Session store; module Redis connections are configured separately |
| `JWT_SECRET` | Required in production; the application throws if unset |
| `COOKIE_SECRET` | Required in production; the application throws if unset |
| `STORE_CORS` | Storefront origin(s) |
| `ADMIN_CORS` | Admin origin(s) |
| `AUTH_CORS` | All origins that authenticate (usually storefront + admin), comma-separated |
| `MEDUSA_WORKER_MODE` | `shared`, `server`, `worker` |
| `DISABLE_MEDUSA_ADMIN` | `true` on workers |
| `MEDUSA_BACKEND_URL` | Admin backend URL when hosted separately |
| `PORT` | HTTP port (commonly 9000) |

Rules:

- `medusa-config.ts` is evaluated during build. A variable that exists only at runtime is `undefined` at build time and can break module loading.
- Development defaults (`supersecret`) must never reach production.
- `.env` files are local only; use the platform's secret manager in deployment.
- Admin variables use the `VITE_` prefix and are inlined into the public bundle. No secrets there.

## CORS

```ts
http: {
  storeCors: "https://shop.example.com",
  adminCors: "https://admin.example.com",
  authCors: "https://shop.example.com,https://admin.example.com",
}
```

- Values are comma-separated origins or regex patterns.
- Full URLs must not end with a trailing slash.
- Prefer exact origins. A broad regex allows any matching site to call the API.
- `corsOptions` (v2.22.7+) adds `maxAge`, `exposedHeaders`, `allowedHeaders` and `methods`; it cannot override `origin` or `credentials`.

## Security headers and limits

- Since v2.22.7 Medusa sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` and `Content-Security-Policy: frame-ancestors 'self'`, and removes `X-Powered-By`. Configure `http.securityHeaders` (e.g. `frameAncestors`) or disable it when a proxy owns the headers.
- `http.restrictedFields.store` blocks sensitive fields from `fields` selection.
- `http.storeRelationsLimit` caps relation expansion in Store routes (default `3`, v2.20.0+).
- `http.authMethodsPerActor` and `http.requireActorAssociation` constrain which providers can authenticate which actor type. Do not let the `user` actor use a public social provider.
- `admin.path` defaults to `/app`; `/admin`, `/store` and `/auth` are reserved.

## PostgreSQL setup

PostgreSQL is the only supported core database. A custom module loader can connect another store, but that is not a supported core configuration.

1. Provision PostgreSQL (managed recommended), private network, TLS.
2. Create the database and a migration role and an application role.
3. Set `DATABASE_URL` (and `databaseDriverOptions.ssl` when required).
4. `npx medusa db:setup --db <name>` for a fresh database, or `npx medusa db:migrate` for an existing one.
5. Confirm links and modules with `npx medusa db:sync-links` if needed.

Do not set `databaseUrl`, `databaseDriverOptions` or `redisUrl` in managed environments that inject them (for example Medusa Cloud); it can break deployment and migrations.

## Migrations

```bash
npx medusa db:generate <module...>   # after module schema changes
npx medusa db:migrate                # migrations + link sync + data scripts
npx medusa db:rollback <module...>   # revert last migrations for modules
npx medusa db:sync-links
```

- Take a backup and verify it before a production migration.
- `db:migrate` may prompt about removed links locally; CI must choose `--execute-safe-links` or `--execute-all-links` deliberately.
- `db:rollback` is per module and only the last migrations. It is not point-in-time recovery.
- There is no built-in database reset command; dropping the database is destructive.
- A failed migration can leave the schema in a partial state. Read the error before retrying.

## Common configuration failures

| Symptom | Cause | Fix |
|---|---|---|
| App crashes at startup in production | Missing `JWT_SECRET` or `COOKIE_SECRET` | Set them from the secret manager |
| CORS error in browser | Origin missing from the right variable | Add exact origin to `storeCors`/`adminCors`/`authCors` |
| Module option is `undefined` | Env var available only at runtime | Make it available at build time or pass it differently |
| Session lost on restart | No `redisUrl` | Configure Redis for sessions |
| Migration fails on deploy | `predeploy` step missing or DB unreachable | Run `db:migrate` before start; check connectivity and roles |
| Admin at the wrong URL | `admin.path` changed or collides with a reserved path | Use a non-reserved path starting with `/` |

## Sources

- Configuration reference: https://docs.medusajs.com/learn/configurations/medusa-config (checked 2026-12-09).
- Deployment and environment variables: https://docs.medusajs.com/learn/deployment/general (checked 2026-12-09).
- `db:` commands: https://docs.medusajs.com/resources/medusa-cli/commands/db (checked 2026-12-09).
