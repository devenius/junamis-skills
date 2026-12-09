---
name: medusa-modules
description: "Build and extend Medusa v2 modules: module anatomy, MedusaService service factory, DML data models and relationships, loaders and options, internal services, module providers, module links, and migrations. Use when a task defines or changes a data model, creates a custom module, links two modules, writes or rolls back a migration, queries linked records, or resolves a module service. Keeps modules isolated and never invents service methods."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: medusa
  category: product-integrations
  kind: capability
---

# Medusa modules

## Purpose and activation

Design, implement and review Medusa v2 modules and their data layer. A module is a reusable package for one domain: it owns data models, a main service, optional internal services, loaders and migrations, and it is isolated from every other module.

Activate when:

- You define or change a DML data model, relationship, index or constraint.
- You create a custom module or add a service to one.
- You link two modules, query linked records, or extend another module's data.
- You generate, apply or roll back a migration.
- You write a loader, pass module options, or resolve a module service.
- You integrate a third-party service as a provider of an existing module.

## When not to use

- **Workflow composition, compensation, events or jobs.** Use `medusa-workflows`.
- **HTTP routes, middleware, validation, auth or RBAC.** Use `medusa-api`.
- **Admin widgets or storefront SDK calls.** Use `medusa-admin` or `medusa-storefront`.
- **General ORM/schema modeling outside Medusa.** Use `database-modeling`, `postgresql-schema` or the detected ORM skill.
- **Deploying or migrating the production database.** Use `medusa-operations` plus `database-migrations`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `npx medusa -v` and the `@medusajs/*` versions; MikroORM and Awilix import paths depend on it |
| Modules | `src/modules/*` and the `modules` array in `medusa-config.ts` |
| Data models | Existing `models/*.ts`, their relations, indexes and soft-delete use |
| Links | `src/links/*` and whether the link tables exist |
| Migrations | `migrations/` per module and the last applied migration |
| Container | Which services and resources the module resolves; whether it declares `dependencies` |
| Database | PostgreSQL version and the module's connection; no other core database is supported |
| Acceptance | The failing query, the generated migration's `up` and `down`, or the service method under test |

## Workflow

1. **State the domain and the invariant.** "Brands have many products; deleting a brand must not delete products" is a design decision, not a detail.
2. **Decide module vs extension.** Create a module for a new domain. Use a module link to extend an existing module's data. Use a workflow when two modules must act together.
3. **Model the data.** Define DML models under `models/`, with explicit relations, indexes and nullability. Remember automatic `created_at`, `updated_at` and `deleted_at`.
4. **Write the service.** Extend `MedusaService({ Model })` for generated CRUD, and add custom methods only for behavior the factory does not provide.
5. **Export the definition.** `Module(NAME, { service, loaders })` in `index.ts`; export the name constant.
6. **Register the module.** Add `{ resolve: "./src/modules/<name>", options: {...} }` to `modules` in `medusa-config.ts`, unless it is packaged in a plugin.
7. **Generate and inspect the migration.** Run `npx medusa db:generate <module>` and read the SQL; confirm both `up` and `down`.
8. **Apply.** `npx medusa db:migrate` applies migrations and syncs links. Use `db:rollback <module>` to reverse one module.
9. **Link if needed.** Define the link in `src/links`, then `db:sync-links` or `db:migrate`.
10. **Query and test.** Resolve the service in a workflow or test, exercise the generated and custom methods, and verify isolation.

### Module anatomy at a glance

```text
src/modules/blog/
  models/            DML data models (one table each)
  service.ts         main service, usually extends MedusaService(...)
  services/          optional internal services, exported from services/index.ts
  loaders/           startup functions registered in the module definition
  migrations/        generated up/down migrations
  index.ts           Module(NAME, { service, loaders })
```

Internal services are registered in the module container under their camel-cased class name (for example `clientService`). They can be resolved inside the module and in loaders, but not from outside it.

### Decision points

- **Custom module or link?** A new domain with its own lifecycle is a module. Extending Product, Order or Customer is a link.
- **Module or plugin?** A reusable bundle that also ships routes, workflows and admin extensions is a plugin; a single domain package is a module.
- **Generated or custom service method?** Use the factory first. Add a custom method only when the operation is genuinely composite or has invariants the factory cannot enforce.
- **Loader or job?** Loaders run at startup; anything slow belongs in a scheduled job or subscriber.
- **Is `dependencies` justified?** Injecting another module into a module is a last resort. Prefer a workflow; if you must inject, declare it in `medusa-config.ts` and expect only the main service to be available.

## Correctness, security and operations

- **Isolation is the design.** A module may not import another module's models or resolve its service. Cross the boundary with a link plus Query, or with a workflow.
- **Never invent service methods.** `MedusaService` generates a documented set; anything else must be written explicitly. Check the service-factory reference instead of guessing a method name.
- **Models are tables.** A data-model change needs a migration. The generated file is a draft: review column types, nullability, indexes and the `down` method.
- **Links are not foreign keys.** Link tables store IDs only. Referential integrity and cascade behavior are the application's responsibility; `deleteCascade` is opt-in.
- **Loaders run at startup and during migrations.** Keep them light and fail fast on missing options. Register resources in the module container, not globally.
- **Module options are configuration.** Validate them in the loader or service and read secrets from the environment, never hard-code them.
- **Providers are not core.** A module provider integrates a third-party service into an existing module through the module's `providers` configuration. Depend on the abstract provider interface, not a concrete vendor.
- **Version-dependent advice.** DML APIs, link options (`alias` since v2.17.2), Awilix and MikroORM imports changed across releases. Name the version.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Cross-module import | Build error or hidden coupling between modules | Replace with a module link and Query, or a workflow |
| Model changed without migration | Runtime "column does not exist" | `db:generate <module>`, review, `db:migrate` |
| Migration without `down` | Cannot roll back a release | Regenerate or write the reverse SQL before applying |
| Invented service method | Type error or undefined at runtime | Implement the method or use a documented generated one |
| Link table missing | Query on the relation fails | `db:sync-links` or `db:migrate` |
| Duplicate link records | One side assumed one-to-one but data is many | Set `isList` on the correct side; add a unique constraint if required |
| Heavy loader | Slow startup or failed migrations | Move work to a scheduled job or subscriber |
| Provider used directly | Vendor type leaks through the domain | Inject the module's abstract provider service instead |
| Module not registered | Service cannot be resolved | Add it to `modules` in `medusa-config.ts` or register the plugin |

Recovery principle: stop writes, inspect the migration state, and restore the schema before changing application code. Never hand-edit a production table without a recorded migration.

## Verification and completion criteria

Use the project's own commands and a disposable database:

```bash
npx medusa -v
npx medusa db:generate <module>
npx medusa db:migrate
npx medusa db:rollback <module>
npx medusa db:sync-links
# plus the project's unit and integration tests
```

Task-specific evidence:

- The generated migration has both `up` and `down`, and rollback restores the previous schema.
- The service exposes only real methods; custom methods have tests.
- A linked query returns related records without importing the other module's model.
- A loader with a missing option fails clearly at startup.
- The module resolves in the container by its exported name.

Complete when the model, service, definition, registration and migration are consistent, isolation is preserved, and each claim is backed by an observed command or test. Label anything not run as unverified.

## Related first-party skills

- `medusa` for version and architecture discovery; `medusa-workflows` when module actions must be orchestrated; `medusa-api` when the module is exposed over HTTP; `medusa-operations` for database and deployment.
- `database-modeling`, `postgresql-schema`, `database-migrations` for schema and migration mechanics.
- `backend-data-access` for repository and transaction boundaries; `orm-patterns` for general ORM design.
- `database-transactions` when a multi-module operation needs atomicity.

## External recommendations

None specific to this capability. The family entry records the link-only `medusajs-agent-skills` reference, which declares no license and must not be copied. The first-party fallback is this skill plus the official Medusa documentation.

## Sources

Checked 2026-12-09:

- Medusa, *Modules*: https://docs.medusajs.com/learn/fundamentals/modules
- Medusa, *Service Factory*: https://docs.medusajs.com/learn/fundamentals/modules/service-factory
- Medusa, *Module Isolation*: https://docs.medusajs.com/learn/fundamentals/modules/isolation
- Medusa, *Loaders*: https://docs.medusajs.com/learn/fundamentals/modules/loaders
- Medusa, *Multiple Services*: https://docs.medusajs.com/learn/fundamentals/modules/multiple-services
- Medusa, *Data Models*: https://docs.medusajs.com/learn/fundamentals/data-models
- Medusa, *Module Links*: https://docs.medusajs.com/learn/fundamentals/module-links
- Medusa, *Notification Provider*: https://docs.medusajs.com/resources/references/notification-provider-module

## Reference map

| File | Load when |
|---|---|
| [Module anatomy](references/module-anatomy.md) | Creating a module, writing a service, adding a loader or registering a provider. |
| [Data models and links](references/data-models-and-links.md) | Defining DML models, relationships, indexes or cross-module links. |
| [Migrations](references/migrations.md) | Generating, reviewing, applying or rolling back a module migration. |
| [Failure modes](references/failure-modes.md) | Diagnosing isolation, migration, link or service errors. |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a module claim. |
