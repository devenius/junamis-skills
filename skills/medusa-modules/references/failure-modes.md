# Module failure modes

## When to load this reference

Load when a module fails to load or resolve, a migration or link is out of sync, a service method is missing, or data leaks across module boundaries. Each row gives a detection signal and a recovery.

## Isolation and coupling

| Failure | Detection | Recovery |
|---|---|---|
| Cross-module import | TypeScript resolves another module's model or service | Remove the import; use a module link plus Query, or a workflow |
| Resolving a foreign service | `container.resolve("product")` inside another module | Orchestrate in a workflow that resolves both services |
| Vendor type in domain code | `Stripe` or `SendGrid` types appear in a service | Depend on the module's abstract provider interface |
| Undeclared dependency | `container.resolve("analytics")` fails in a module | Prefer a workflow; otherwise declare `dependencies` in `medusa-config.ts` |
| Global registration from a loader | A resource registered in the wrong container | Register in the module container passed to the loader |

## Data models and services

| Failure | Detection | Recovery |
|---|---|---|
| Model change without migration | Runtime "column does not exist" | `db:generate <module>`, review, `db:migrate` |
| Invented method | Type error or `undefined is not a function` | Use a documented `MedusaService` method or implement the method |
| Constructor without `super` | Service fails to instantiate | Call `super(...arguments)` |
| Internal service not registered | Resolve fails in the main service | Export it from `services/index.ts` |
| Missing unique constraint | Duplicate rows under concurrency | Add the constraint in the model and migration |
| Soft-deleted rows returned | Lists include deleted records unexpectedly | Use the soft-delete-aware generated methods and filter explicitly |

## Links

| Failure | Detection | Recovery |
|---|---|---|
| Link table missing | Query on the relation errors | `db:sync-links` or `db:migrate` |
| Wrong cardinality | One-to-many data behaves as one-to-one | Set `isList` on the correct side |
| Orphaned link rows | Linked record was deleted directly | Manage deletion through the link API or add cleanup |
| Accidental table drop | Renaming a module prompts deletion | Preserve the old name with `database.table` before syncing |
| Link queried from a module | Query not available in the module container | Query from a workflow or route scope |

## Migrations

| Failure | Detection | Recovery |
|---|---|---|
| Empty `down` | Rollback does nothing or fails | Write the reverse SQL and test it |
| Concurrent migration | Deadlock or duplicate migration error | Run once per release before starting replicas |
| Partial apply | Schema is half-changed after a crash | Inspect the migration table, repair manually with review, then re-run |
| Data migration not reversible | Rollback loses transformed rows | Restore from backup or write a compensating data script |

## Loaders

| Failure | Detection | Recovery |
|---|---|---|
| Missing option | Cryptic error later at runtime | Validate options in the loader and fail fast |
| Heavy startup work | Slow boot or failed migrations | Move to a scheduled job or subscriber |
| Swallowed connection error | Module loads but every call fails | Log and throw; do not silently continue |

## Reporting

Report the installed version, module name, command, full error and what was not verified. Do not claim a migration or link was fixed unless the database state was observed.
