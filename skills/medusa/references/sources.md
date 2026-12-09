# Medusa source register

## When to load this reference

Load when a Medusa claim depends on an exact version, page or date, when recording what was actually opened, or when re-verifying guidance before a review. This register was compiled on 2026-12-09.

## How to use the register

1. Match the claim to the row that supports it.
2. Compare the documented version with `npx medusa -v` in the project.
3. Open the URL if the installed version differs.
4. Record the access date with any new evidence.
5. If no row covers the claim, mark it unverified rather than stretching a source.

## Register

| Source | Version or date | Claim it supports | Accessed |
|---|---|---|---|
| Medusa, *Architecture* — <https://docs.medusajs.com/learn/introduction/architecture> | Docs, 2026-12-09 | Four layers (API route, workflow, module, data store); PostgreSQL only; Infrastructure Modules and providers; Caching Module since v2.11.0 | 2026-12-09 |
| Medusa, *Modules* — <https://docs.medusajs.com/learn/fundamentals/modules> | Docs, 2026-12-09 | Module anatomy, `src/modules`, DML model, `MedusaService`, `Module()` definition, `db:generate`, `db:migrate` | 2026-12-09 |
| Medusa, *Service Factory* — <https://docs.medusajs.com/learn/fundamentals/modules/service-factory> | Docs, 2026-12-09 | Generated CRUD methods and internal services (`postService`) | 2026-12-09 |
| Medusa, *Module Isolation* — <https://docs.medusajs.com/learn/fundamentals/modules/isolation> | Docs, 2026-12-09 | Modules cannot access each other's services or models; links and workflows cross the boundary | 2026-12-09 |
| Medusa, *Loaders* — <https://docs.medusajs.com/learn/fundamentals/modules/loaders> | Docs, 2026-12-09 | Loader lifecycle, `LoaderOptions`, module container registration | 2026-12-09 |
| Medusa, *Data Models* — <https://docs.medusajs.com/learn/fundamentals/data-models> | Docs, 2026-12-09 | DML `model.define`, automatic timestamps, migrations on model change | 2026-12-09 |
| Medusa, *Module Links* — <https://docs.medusajs.com/learn/fundamentals/module-links> | Docs, 2026-12-09 | `src/links`, `defineLink`, link table naming and ID-only columns, `isList`, `alias` since v2.17.2, `deleteCascade`, `db:sync-links` | 2026-12-09 |
| Medusa, *API Routes* — <https://docs.medusajs.com/learn/fundamentals/api-routes> | Docs, 2026-12-09 | `src/api/**/route.ts`, method exports, `MedusaRequest`/`MedusaResponse` | 2026-12-09 |
| Medusa, *Middlewares* — <https://docs.medusajs.com/learn/fundamentals/api-routes/middlewares> | Docs, 2026-12-09 | `defineMiddlewares`, matcher syntax, Express 5 since v2.23.0, ordering and override limits | 2026-12-09 |
| Medusa, *Protected Routes* — <https://docs.medusajs.com/learn/fundamentals/api-routes/protected-routes> | Docs, 2026-12-09 | `/admin` and `/store/customers/me` defaults, `AUTHENTICATE=false`, `authenticate` middleware, actor types and auth methods | 2026-12-09 |
| Medusa, *Validation* — <https://docs.medusajs.com/learn/fundamentals/api-routes/validation> | Docs, 2026-12-09 | Zod schemas, `validateAndTransformBody`/`Query`, `validatedBody`/`validatedQuery`, Zod import from `@medusajs/framework/zod` since v2.13.0 | 2026-12-09 |
| Medusa, *Errors* — <https://docs.medusajs.com/learn/fundamentals/api-routes/errors> | Docs, 2026-12-09 | `MedusaError` types, status mapping, response shape, custom error handler | 2026-12-09 |
| Medusa, *CORS* — <https://docs.medusajs.com/learn/fundamentals/api-routes/cors> | Docs, 2026-12-09 | `storeCors`/`adminCors`, `CORS=false`, manual CORS for custom paths | 2026-12-09 |
| Medusa, *Worker Mode* — <https://docs.medusajs.com/learn/production/worker-mode> | Docs, 2026-12-09 | `shared`/`server`/`worker`, `admin.disable`, `--servers`/`--workers` since v2.11.0 | 2026-12-09 |
| Medusa, *Application Configuration* — <https://docs.medusajs.com/learn/configurations/medusa-config> | Docs, 2026-12-09 | `defineConfig`, `projectConfig`, `modules`, `admin`, CORS, JWT/cookie secrets, `redisUrl`, `workerMode` | 2026-12-09 |
| Medusa, *Updating Medusa* — <https://docs.medusajs.com/learn/update> | Docs state v2.23.1 on 2026-12-09 | Versioning policy (minor may break), `npx medusa -v`, migration and rollback procedure | 2026-12-09 |
| Medusa, *API Key Concepts* — <https://docs.medusajs.com/resources/commerce-modules/api-key/concepts> | Docs, 2026-12-09 | Publishable vs secret keys; secret keys use HTTP Basic for Admin API | 2026-12-09 |
| Medusa, *RBAC Concepts* — <https://docs.medusajs.com/resources/enterprise/rbac/concepts> | Docs, 2026-12-09 | Enterprise license; policies `resource:operation`, roles, assignments, 403 resolution, API-key actor type | 2026-12-09 |
| Medusa, *User Module* — <https://docs.medusajs.com/resources/commerce-modules/user> | Docs, 2026-12-09 | Admin user service and workflows | 2026-12-09 |
| npm registry, `@medusajs/medusa` latest — <https://registry.npmjs.org/@medusajs/medusa/latest> | 2.23.2 on 2026-12-09 | Package version, MIT license, Node `>=22.22.0`, Express `^5.3.0` | 2026-12-09 |
| Medusa releases — <https://github.com/medusajs/medusa/releases> | v2.23.2 latest on 2026-12-09 | Release history, Express 5 / React 19 in v2.23.0, RBAC in v2.22.3 | 2026-12-09 |
| Medusa Cloud, *Enterprise Features* — <https://docs.medusajs.com/resources/enterprise> | Docs, 2026-12-09 | RBAC as an enterprise feature | 2026-12-09 |

## Version notes

- **Package vs docs:** at the check date the npm package and GitHub release were 2.23.2, while the update page said 2.23.1. Treat the docs as lagging and always trust the installed version.
- **Express:** v2.23.0 moved to Express 5. Matcher syntax in older projects differs; do not present one syntax as universal.
- **MikroORM and Zod imports:** since v2.11.0 and v2.13.0 respectively these are re-exported by `@medusajs/framework`. Older projects import from the original packages.
- **RBAC:** documented under enterprise features and requiring a license. It is not the same as authentication, and without it Medusa enforces no admin access control.
- **Docs are living pages:** they carry no edition number. Record the access date and the installed version with every claim.

## Re-verification checklist

- [ ] The claim matches the installed `@medusajs/*` version.
- [ ] The page was opened during this review, not recalled.
- [ ] The Express major version is known before quoting matcher syntax.
- [ ] The process mode (`shared`, `server`, `worker`) is stated for any runtime claim.
- [ ] No default provider, command flag or configuration value is quoted without a source and a date.
- [ ] No external skill content was copied; the official agent-skills repository is linked only.
