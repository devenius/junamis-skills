# Prisma migration command matrix

## When to load this reference

Load when choosing which Prisma Migrate command is safe for an environment, explaining what a command does or does not do, setting up a shadow database, baselining an existing database, or wiring migration checks into CI. Load [expand-contract](expand-contract.md) when the answer depends on the change shape rather than the command.

## Environment matrix

| Goal | Command | Writes history | Shadow DB | May reset | Production-safe |
|---|---|---|---|---|---|
| Generate and apply in development | `prisma migrate dev --name <name>` | Yes | Yes | Yes, with prompt | No |
| Generate SQL for review | `prisma migrate dev --create-only --name <name>` | Yes (file only) | Yes | No | No |
| Apply committed migrations | `prisma migrate deploy` | Appends applied rows | No | No | Yes, as one controlled job |
| Inspect state | `prisma migrate status` | No | No | No | Yes |
| Mark a migration applied | `prisma migrate resolve --applied <name>` | Yes | No | No | Yes, after verification |
| Mark a failed migration rolled back | `prisma migrate resolve --rolled-back <name>` | Updates row | No | No | Yes, after repair |
| Diff schema or databases | `prisma migrate diff ...` | No | No | No | Yes, read-only |
| Sync schema without history | `prisma db push` | No | No | Can force reset | No |
| Introspect a database | `prisma db pull` | No | No | Overwrites schema file | Careful; commit first |
| Run a SQL script | `prisma db execute --file <path>` | No | No | No | Yes, but reconcile history |
| Seed data | `prisma db seed` | No | No | No | Test/development only |
| Reset a development database | `prisma migrate reset` | Rebuilds | Yes | Yes | No |

`migrate deploy` deliberately does **not** detect drift, does **not** warn about a missing applied migration, does **not** reset, does **not** run `prisma generate`, and does **not** need a shadow database. Those omissions are why a separate drift check is mandatory. On the 7.4+ PostgreSQL path, a migration may commit statement-by-statement; a failed multi-statement file can leave partial DDL, so rehearse and prepare a reconciliation step rather than assuming per-file atomic rollback.

## Artifacts

For a Prisma 6/7 project, expect:

```text
prisma/
  schema.prisma
  migrations/
    migration_lock.toml
    20261207120000_add_tenant_id/
      migration.sql
    20261207123000_backfill_tenant_id/
      migration.sql
```

| Artifact | Meaning | Rule |
|---|---|---|
| `migration_lock.toml` | Pins the provider for the history | Commit it; changing provider requires a new history strategy |
| `<timestamp>_<name>/migration.sql` | The exact SQL applied | Review before apply; never edit after it ran anywhere |
| `_prisma_migrations` | Applied history, checksum, timing, failure state | Treat as authoritative over the folder listing |
| Generated client | Code generated from the schema | Not a migration artifact; regenerate in the build |

`_prisma_migrations` fields that matter during recovery:

| Column | Use |
|---|---|
| `migration_name` | Matches the folder name; use it in `resolve` |
| `checksum` | Detects an edited file after apply |
| `started_at`, `finished_at` | A null `finished_at` marks an unfinished or failed apply |
| `rolled_back_at` | Non-null means the migration was marked rolled back |
| `applied_steps_count` | Shows partial progress where the engine records steps |
| `logs` | Engine error text; read before deciding recovery |

Prisma 8 (RC at the time of writing) replaces `migration.sql` with a folder of TypeScript/JSON operations, including `ops.json`, and previews statements with the `prisma migration show` command. Do not apply 7.x file paths or editing workflows to an 8.x project; confirm `prisma -v` and the folder shape first.

## Development loop

```bash
pnpm prisma migrate dev --create-only --name add_tenant_id
# edit prisma/migrations/<timestamp>_add_tenant_id/migration.sql
pnpm prisma migrate dev            # applies pending migrations
pnpm prisma migrate status
```

Use `--create-only` whenever the generated SQL needs review or a hand edit: rename, data movement, concurrent index, constraint split, or provider-specific DDL. Running `migrate dev` again applies the edited file.

`migrate dev` needs a shadow database to replay history and detect drift. It creates and drops that database automatically, so the migration user needs permission to create databases on the server, not merely rights inside the application schema. Hosted providers that forbid `CREATE DATABASE` need an explicit shadow database.

```ts
// prisma.config.ts (Prisma 7 path; verify the installed major)
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: env("DATABASE_URL"),
    shadowDatabaseUrl: env("SHADOW_DATABASE_URL"),
  },
});
```

In Prisma 6 and earlier the URL lives in `datasource db { url = env("DATABASE_URL") }` and the shadow URL in `shadowDatabaseUrl`. Prisma 7 moved CLI connection settings to the config file and stopped loading `.env` implicitly.

If no shadow database can be created, do not silently skip migration checks. Options, in order: a disposable database on the same engine and version; a provider-supported shadow URL; generate SQL in a branch database and diff it in CI. Record which option was used.

## Production apply

```bash
pnpm prisma migrate deploy
pnpm prisma migrate status
```

Operational rules:

- Run from one migration job, not from application startup on every replica.
- Prisma takes a provider advisory lock for `migrate deploy`, `migrate dev` and `migrate resolve`; the timeout is 10 seconds and is not configurable. If it times out, inspect the holder and re-run rather than disabling the lock.
- `PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK` exists, but use it only when an external lock has the same scope.
- Apply before new code receives traffic, or use expand/contract so both orders work.
- Set `lock_timeout` and `statement_timeout` in the session or inside the SQL file when the provider supports it.
- Capture the exact migration names applied and the duration.

## Baselining an existing database

Baselining tells Prisma to assume a migration already ran, so a fresh production database is not asked to recreate existing objects.

1. Preserve the current `prisma/migrations` if one exists; archive it outside the active path.
2. Generate the baseline SQL from an empty database to the current schema:

```bash
pnpm prisma migrate diff \
  --from-empty \
  --to-schema prisma/schema.prisma \
  --script > prisma/migrations/0_init/migration.sql
```

3. Review the file. Add objects Prisma cannot express, such as triggers, functions or extensions, in the same baseline if they belong to the pre-Prisma state.
4. Mark it applied on each existing database **after** confirming the objects already exist:

```bash
pnpm prisma migrate resolve --applied 0_init
```

5. Confirm `migrate status` is clean, then let `migrate deploy` apply only later migrations.

A baseline is a claim about reality. If the live schema differs from the generated SQL, the claim is false and the next migration will be wrong. Compare with `migrate diff --from-url ... --to-schema ...` first.

## Diff recipes

| Question | Command shape |
|---|---|
| What SQL would create this schema from nothing? | `migrate diff --from-empty --to-schema prisma/schema.prisma --script` |
| How does the live database differ from the schema? | `migrate diff --from-url "$DATABASE_URL" --to-schema prisma/schema.prisma --script` |
| How do two databases differ? | `migrate diff --from-url "$A" --to-url "$B" --script` |
| What do pending migrations add? | `migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script` |

Flag names and accepted sources vary by major. Read `prisma migrate diff --help` for the installed CLI before scripting it.

## CI checks

- `prisma validate` and `prisma format --check` pass.
- `prisma migrate diff --from-migrations ... --to-schema ... --exit-code` reports no difference (confirm the flag on the installed major).
- A disposable database applies the full history with `migrate deploy` and `migrate status` is clean.
- No migration file changed after it was applied in a shared environment.
- The generated client matches the committed schema.

## Sources

- Prisma, *Development and production* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production
- Prisma, *Baselining a database* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/baselining
- Prisma, *Shadow database* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/shadow-database
- Prisma, *Migration histories* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/migration-histories
- Prisma, *Prisma CLI reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-cli-reference
- Prisma, *Prisma Config reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
