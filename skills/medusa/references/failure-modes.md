# Failure modes

## When to load this reference

Load when a Medusa application fails to start, behaves inconsistently across processes, mixes layers, or breaks after an upgrade. Each row gives a detection signal and a recovery, not just a symptom.

## Startup and configuration

| Failure | Detection | Recovery |
|---|---|---|
| Missing JWT or cookie secret | Production startup throws and the app crashes | Provide `JWT_SECRET` and `COOKIE_SECRET` from the environment; never ship `supersecret` |
| Bad database URL | Connection refused or authentication error at boot | Check `DATABASE_URL` format and PostgreSQL reachability; create the database with `db:setup` |
| Module option undefined | A module fails to load with "Option X is required" | Environment variables used in `medusa-config.ts` are read at build time; ensure they are set in both build and runtime environments |
| Express 4 matcher in Express 5 | Startup throws on `(a|b)`, `?` or `+` in a string matcher | Use a `RegExp` matcher or a named wildcard |
| Migration not run | Tables or link tables missing at runtime | Run `npx medusa db:migrate` before starting |
| Link table missing | Query on a linked relation fails | Run `db:sync-links` or `db:migrate` after changing link definitions |

## Layering and isolation

| Failure | Detection | Recovery |
|---|---|---|
| Business logic in a route | The same logic is copied into a subscriber or job | Extract a workflow; keep the route to validation, auth, call and response |
| Cross-module data access | A module imports another module's model or queries its table | Define a module link and use Query, or orchestrate in a workflow |
| Service method assumed | Calling a method `MedusaService` does not generate | Check the service-factory reference; implement a custom method explicitly |
| Loader doing heavy work | Startup time grows with external calls | Move the work to a scheduled job or subscriber |
| Provider coupled to core | Custom code imports a provider-specific type into shared logic | Depend on the module's abstract provider interface |

## Process and deployment

| Failure | Detection | Recovery |
|---|---|---|
| Admin served by the worker | Worker logs show admin compilation | Set `admin.disable=true` on the worker |
| Long job blocks API | Request latency rises while a job runs | Split `server` and `worker` modes |
| In-memory sessions with replicas | Users are logged out at random | Set `redisUrl` and externalize sessions |
| Duplicate scheduled jobs | A job runs once per worker | Ensure the intended worker count, or use locking |
| Migrations racing | Deadlocks or duplicate migration errors during deploy | Run migrations once, before starting replicas |
| Redis assumed | Config claims caching or events use Redis but no provider is configured | Read the modules section; configure each provider explicitly |

## Upgrade and version drift

| Failure | Detection | Recovery |
|---|---|---|
| Docs newer or older than the install | Instructions reference an API the project lacks | Trust `npx medusa -v` and the lockfile over the docs |
| Minor release breaking change | Errors after an update with no code change | Read release notes; test on staging; use codemods where provided |
| Irreversible DB update | Code rollback leaves an incompatible schema | Run `db:rollback <module>` for affected modules before reverting dependencies |
| UI package mismatch | Admin build fails after updating only some packages | Update `@medusajs/*` together; UI packages version independently but ship via the admin SDK |

## Security

| Failure | Detection | Recovery |
|---|---|---|
| Secrets in the repo | Credentials appear in `medusa-config.ts` or `.env` committed | Rotate the secret, move it to injected environment configuration, purge history |
| Permissive CORS | `*` or a broad regex on admin/store/auth origins | Set explicit origins per surface; remember the admin can mutate data |
| Missing authentication | A route under a sensitive prefix is public | Use the `authenticate` middleware; rely on `/admin` defaults deliberately |
| API key in the wrong place | A publishable key is used to call admin routes | Publishable keys are for Store API; secret keys authenticate Admin API via HTTP Basic |
| RBAC assumed | Admin users all have full access | RBAC is an enterprise-licensed module; without it Medusa enforces no admin access control |

## Reporting

When a failure cannot be reproduced, report: the installed version, the process mode, the exact command, the observed output, and what was not verified. Do not describe a documentary explanation as a tested fix.
