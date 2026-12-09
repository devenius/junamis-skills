# Module source register

## When to load this reference

Load when a module claim depends on an exact page, version or date, or when re-verifying before a review. Compiled 2026-12-09.

## Register

| Source | Version or date | Claim it supports | Accessed |
|---|---|---|---|
| Medusa, *Modules* — <https://docs.medusajs.com/learn/fundamentals/modules> | Docs, 2026-12-09 | Module directories, DML model, service, `Module()` definition, config registration, `db:generate`, `db:migrate` | 2026-12-09 |
| Medusa, *Service Factory* — <https://docs.medusajs.com/learn/fundamentals/modules/service-factory> | Docs, 2026-12-09 | Generated CRUD methods, pluralized suffixes, internal services | 2026-12-09 |
| Medusa, *Module Isolation* — <https://docs.medusajs.com/learn/fundamentals/modules/isolation> | Docs, 2026-12-09 | No cross-module access; links and workflows; default container resources | 2026-12-09 |
| Medusa, *Loaders* — <https://docs.medusajs.com/learn/fundamentals/modules/loaders> | Docs, 2026-12-09 | Startup and migration execution, `LoaderOptions`, fail-fast guidance | 2026-12-09 |
| Medusa, *Multiple Services* — <https://docs.medusajs.com/learn/fundamentals/modules/multiple-services> | Docs, 2026-12-09 | Internal services, `services/index.ts`, options via `configModule` | 2026-12-09 |
| Medusa, *Data Models* — <https://docs.medusajs.com/learn/fundamentals/data-models> | Docs, 2026-12-09 | `model.define`, automatic timestamps, migrations on change | 2026-12-09 |
| Medusa, *Module Links* — <https://docs.medusajs.com/learn/fundamentals/module-links> | Docs, 2026-12-09 | `defineLink`, ID-only link tables, `isList`, `alias` since v2.17.2, `deleteCascade`, sync commands | 2026-12-09 |
| Medusa, *Notification Provider* — <https://docs.medusajs.com/resources/references/notification-provider-module> | Docs, 2026-12-09 | Module provider extends an abstract provider service | 2026-12-09 |
| npm registry, `@medusajs/medusa` latest — <https://registry.npmjs.org/@medusajs/medusa/latest> | 2.23.2 on 2026-12-09 | Package version, Node `>=22.22.0`, Express 5 | 2026-12-09 |

## Version notes

- **Awilix / MikroORM imports:** re-exported by `@medusajs/framework` since v2.11.0. Older projects import from `awilix` and `@mikro-orm/migrations`.
- **Link `alias`:** available since v2.17.2.
- **Docs vs package:** documentation may lag the npm release. Trust `npx medusa -v`.
- **DML helpers:** the available property helpers and relation options can change between minors; check the installed `.d.ts` or the properties reference.

## Re-verification checklist

- [ ] The claim matches the installed `@medusajs/*` version.
- [ ] The page was opened during this review.
- [ ] The migration was actually generated and read.
- [ ] Link cardinality matches the data.
- [ ] No service method was assumed without a reference.
- [ ] No external skill content was copied.
