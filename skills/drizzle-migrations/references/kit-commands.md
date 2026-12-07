# Drizzle Kit commands and artifacts

## When to load this reference

Load when choosing between `generate`, `migrate`, `push`, `pull`, `check` and `up`; explaining what Drizzle Kit writes to disk or to the database; or wiring migration generation into CI. Load [drift-and-baseline](drift-and-baseline.md) when the history is already inconsistent.

## Command matrix

| Command | Reads | Writes | Records history | Safe in production |
|---|---|---|---|---|
| `drizzle-kit generate` | TypeScript schema, latest snapshot | SQL file, snapshot, journal entry | No | Generation only |
| `drizzle-kit generate --custom` | Config | Empty SQL file plus metadata | No | Generation only |
| `drizzle-kit migrate` | Migration folder, log table | Database, log table | Yes | Yes, as one controlled job |
| `drizzle-kit push` | Schema, live database | Database directly | No | No |
| `drizzle-kit pull` | Live database | TypeScript schema | No | Careful; review output |
| `drizzle-kit check` | Migration folder | Nothing | No | Yes, read-only |
| `drizzle-kit up` | Snapshots | Rewritten snapshots | No | Maintenance only |
| `drizzle-kit export` | Schema | SQL to stdout | No | Yes, read-only |
| `drizzle-kit studio` | Database | Data changes through UI | No | No |

`generate` and `migrate` are the reviewed path. `push` is a prototyping convenience that diffs the schema against the live database and applies the result without writing history. A project that uses `push` in a shared environment has no migration history to deploy.

## Artifacts in the 0.x line

The stable 0.x layout is flat:

```text
drizzle/
  meta/
    _journal.json
    0000_snapshot.json
    0001_snapshot.json
  0000_init.sql
  0001_add_tenant_id.sql
```

| Artifact | Meaning | Rule |
|---|---|---|
| `NNNN_name.sql` | Migration SQL in apply order | Commit; never edit after it applied anywhere |
| `meta/_journal.json` | Ordered index of migrations, tags, timestamps and breakpoints | Commit; never hand-reorder |
| `meta/NNNN_snapshot.json` | Schema state after that migration | Commit; it is what the next diff compares against |
| Config file | Dialect, schema globs, output folder, credentials, log table | Commit the config, not secrets |

The `.sql` file is what runs. The snapshot is what `generate` diffs from. The journal is what `migrate` orders. Editing the SQL without updating the snapshot produces a migration that looks valid and makes the next generation wrong. Deleting a snapshot or journal entry can make Kit skip or repeat migrations.

The v1.0 RC documentation shows a different shape: a timestamped directory per migration containing `migration.sql` and `snapshot.json`. Confirm the installed version and the actual tree before giving paths. A command name may exist in both lines while artifact layout and flags differ.

## Applied-migration log

`migrate` records applied migrations in the database. The default on PostgreSQL is table `__drizzle_migrations` in schema `drizzle`, configurable via `migrations.table` and `migrations.schema`.

```sql
SELECT id, hash, created_at
FROM drizzle.__drizzle_migrations
ORDER BY created_at;
```

| Column | Use |
|---|---|
| `id` | Row identity |
| `hash` | Content identity of the applied migration |
| `created_at` | Ordering and audit |

Do not edit this table to "fix" history unless you have verified the exact schema and hash semantics for the installed Kit version. Prefer a reviewed reconciliation on a copy, then repeat it deliberately.

## Generate

```bash
pnpm drizzle-kit generate --name add_tenant_id
pnpm drizzle-kit generate --name backfill_tenant_id --custom
pnpm drizzle-kit check
```

`generate` reads the schema and the latest snapshot, computes a diff, prompts for renames where it can, writes SQL and a new snapshot, and appends a journal entry. Read the SQL before committing. A generated migration that contains `DROP COLUMN` plus `ADD COLUMN` for a rename is a data-loss event waiting for approval.

`--custom` writes an empty migration and the metadata entry. Use it for:

- data backfills;
- `CREATE INDEX CONCURRENTLY` and other statements Kit does not generate;
- triggers, functions, extensions or provider-specific DDL;
- a deliberate multi-statement repair.

A custom migration still needs a matching snapshot entry. Do not copy a `.sql` file into the folder without the metadata.

## Apply

Two supported shapes:

```bash
# CLI
pnpm drizzle-kit migrate
```

```ts
// Runtime runner, path depends on the driver
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "./db";

await migrate(db, { migrationsFolder: "./drizzle" });
```

Rules:

- Run from one job, not from every replica at startup.
- Do not run migrations from the same pool that serves traffic without a budget for the extra connection and lock time.
- Verify transaction behavior per dialect. MySQL DDL commits implicitly; a mid-file failure can leave partial state. PostgreSQL supports transactional DDL but not `CREATE INDEX CONCURRENTLY` inside a transaction.
- A runtime runner that wraps all statements in a transaction can break concurrent index migrations. Confirm the wrapper before adding one.
- Record the applied migration names, duration and any error.

`drizzle-kit migrate` and `migrate()` read the same folder and log table. Do not mix them in one environment unless the ordering and locking are understood.

## Pull and adoption

```bash
pnpm drizzle-kit pull
```

`pull` introspects the database and writes TypeScript schema. It is the database-first entry point. Review the output for:

- unsupported objects or types that get approximated;
- naming and casing changes;
- relations that Drizzle cannot infer;
- generated files that overwrite hand-written modeling.

After `pull`, confirm the schema represents the live database before generating a baseline. Do not generate a migration against a schema that only partially matches.

## Check and up

`drizzle-kit check` inspects the migration folder for consistency problems such as conflicting or colliding migrations. It is read-only and belongs in CI. It does not compare the live database; it cannot detect manual DDL.

`drizzle-kit up` upgrades snapshot formats after a Kit upgrade. Treat it as a schema-history migration: run it on a branch, inspect the rewritten snapshots, verify that `generate` produces no unexpected diff, apply the history to a disposable database, then commit. Never run it casually against a repository with uncommitted schema work.

## CI recipe

```bash
pnpm drizzle-kit check
pnpm drizzle-kit generate --name ci_check
git diff --exit-code -- drizzle
```

The generate-then-diff step fails when a schema change was committed without its migration artifacts, or when generated files were hand-edited inconsistently. Follow it with a real apply:

```bash
DATABASE_URL="$CI_DATABASE_URL" pnpm drizzle-kit migrate
psql "$CI_DATABASE_URL" -c "select count(*) from drizzle.__drizzle_migrations;"
```

Also fail the build when the migration folder changed without a matching journal entry, and when an applied migration file changed in a shared environment.

## Configuration

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL! },
  migrations: {
    table: "__drizzle_migrations",
    schema: "drizzle",
  },
});
```

Keep credentials out of the committed file when the platform supports environment injection. `dialect` and `schema` are required; `out` defaults to `./drizzle`. Different environments may use separate config files and separate output folders, but they must share one history per database.

## Sources

- Drizzle, *Migrations fundamentals* (accessed 2026-12-07): https://orm.drizzle.team/docs/migrations
- Drizzle, *drizzle-kit generate* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-generate
- Drizzle, *drizzle-kit migrate* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-migrate
- Drizzle, *drizzle-kit check* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-check
- Drizzle, *drizzle-kit up* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-up
- Drizzle, *Custom migrations* (accessed 2026-12-07): https://orm.drizzle.team/docs/kit-custom-migrations
- Drizzle, *drizzle.config.ts* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-config-file
