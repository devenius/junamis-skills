# Module migrations

## When to load this reference

Load when generating, reviewing, applying or rolling back a module migration, or when a data-model or link change must reach the database safely. Verified 2026-12-09.

## Lifecycle

| Action | Command | Notes |
|---|---|---|
| Generate | `npx medusa db:generate <module>` | After a DML model change; creates `up` and `down`. |
| Apply | `npx medusa db:migrate` | Runs pending module migrations, syncs links and runs data migrations. |
| Roll back one module | `npx medusa db:rollback <module>` | Reverts that module's last migration. |
| Sync links only | `npx medusa db:sync-links` | For link definition changes without model migrations. |
| Set up a database | `npx medusa db:setup` | Provision the database for a new project. |

In a plugin, use the plugin variants (`plugin:db:generate`) and run the migration from the application that installs the plugin.

## The generated file

```ts
import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20241121103722 extends Migration {
  async up(): Promise<void> {
    this.addSql('create table if not exists "post" (...);')
  }

  async down(): Promise<void> {
    this.addSql('drop table if exists "post" cascade;')
  }
}
```

Since Medusa v2.11.0 MikroORM is re-exported by `@medusajs/framework`. Older projects import from `@mikro-orm/migrations`.

## Review before applying

The generated migration is a draft. Check:

- Column types match the DML intent (text vs varchar vs timestamptz, numeric precision).
- Nullability and defaults are correct.
- Indexes and unique or check constraints are present.
- The `down` method truly reverses `up`; a missing or wrong `down` blocks rollback.
- Data migrations are separate from schema changes where possible.
- Nothing drops a column or table that still holds data without an explicit decision.

## Applying safely

1. Back up or snapshot the database.
2. Run on a disposable or staging database first.
3. Apply once per release, not from every replica at startup.
4. Confirm the schema and then start the server and worker.
5. Keep the previous release deployable until the migration is verified.

## Rollback

1. Identify every module that received a migration.
2. Run `npx medusa db:rollback <module>` for each one, in reverse order.
3. Restore the previous dependency versions and reinstall.
4. Run `npx medusa db:migrate` to reconcile links.

Code rollback alone does not undo schema changes. A data migration that transformed rows may need a manual, reviewed repair.

## Links

Link tables are not module data models. They are created and updated by `db:sync-links` or `db:migrate`. Renaming a module or model can prompt Medusa to drop the old link table; confirm the prompt and preserve the old name if needed.

## Common mistakes

- Editing a model and forgetting to generate a migration.
- Committing a generated migration whose `down` is empty.
- Running migrations concurrently from several instances.
- Rolling back code but not the database.
- Assuming a successful `db:migrate` means the data is correct; verify with a query.

## Checklist

- [ ] The migration was generated after the last model change.
- [ ] `up` and `down` were both read.
- [ ] It applied and rolled back on a disposable database.
- [ ] Link changes were synced.
- [ ] The release plan states when migrations run and how to roll back.
