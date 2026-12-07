# Drizzle migration sources and version gates

## When to load this reference

Load before quoting a Drizzle Kit command, flag, folder layout, journal field or transaction claim, or when the project's ORM and Kit versions may differ. Drizzle ORM and Drizzle Kit release independently, and the documentation carries both a stable 0.x line and a v1.0 RC line with different artifact layouts.

## Verified version state

Observed on 2026-12-07:

| Item | State | Consequence |
|---|---|---|
| `drizzle-orm` | 0.45.4 was the latest published stable | Use 0.x artifact paths unless the project proves otherwise |
| `drizzle-kit` | Versions independently from the ORM | Read its version and help output separately |
| v1.0 RC | Documentation shows a timestamped folder with `migration.sql` and `snapshot.json` | Do not present RC layout as stable |
| Stable 0.x layout | Flat `NNNN_name.sql` plus `meta/_journal.json` and `meta/NNNN_snapshot.json` | Confirm the actual tree before advising |
| Log table | `__drizzle_migrations` in schema `drizzle` by default on PostgreSQL | Configurable via `migrations.table` and `migrations.schema` |

```bash
node -p "require('drizzle-orm/package.json').version"
node -p "require('drizzle-kit/package.json').version"
pnpm drizzle-kit --version
pnpm drizzle-kit --help
find drizzle -maxdepth 3 -type f | sort
```

Do not infer Kit behavior from `drizzle-orm`. A project can run a recent ORM with an older Kit, or the reverse.

## What changes between the stable and RC lines

| Concern | Stable 0.x (verify) | v1.0 RC (verify) |
|---|---|---|
| Migration path | `drizzle/0000_name.sql` | `drizzle/<timestamp>_name/migration.sql` |
| Snapshot | `drizzle/meta/0000_snapshot.json` | `snapshot.json` inside the migration folder |
| Journal | `drizzle/meta/_journal.json` | Verify whether a journal still exists |
| Commands | generate, migrate, push, pull, check, up, export, studio | Same family; flags may differ |
| Log table | `__drizzle_migrations` | Verify |

The safest opening move is to list the tree and run `--help`. Then describe the project in front of you rather than the documentation's current default.

## Official documentation index

Commands and concepts:

- Migrations fundamentals: https://orm.drizzle.team/docs/migrations
- Kit overview: https://orm.drizzle.team/docs/kit-overview
- `generate`: https://orm.drizzle.team/docs/drizzle-kit-generate
- `migrate`: https://orm.drizzle.team/docs/drizzle-kit-migrate
- `push`: https://orm.drizzle.team/docs/drizzle-kit-push
- `pull`: https://orm.drizzle.team/docs/drizzle-kit-pull
- `check`: https://orm.drizzle.team/docs/drizzle-kit-check
- `up`: https://orm.drizzle.team/docs/drizzle-kit-up
- `export`: https://orm.drizzle.team/docs/drizzle-kit-export
- Custom migrations: https://orm.drizzle.team/docs/kit-custom-migrations
- Migrations for teams: https://orm.drizzle.team/docs/kit-migrations-for-teams
- Config file: https://orm.drizzle.team/docs/drizzle-config-file
- Transactions: https://orm.drizzle.team/docs/transactions

Releases:

- Drizzle ORM releases: https://github.com/drizzle-team/drizzle-orm/releases

Engine behavior (load only when the plan depends on it):

- PostgreSQL 19 `ALTER TABLE`: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19 `CREATE INDEX`: https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 19 explicit locking: https://www.postgresql.org/docs/19/explicit-locking.html
- MySQL 8.4 online DDL: https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html
- SQLite `ALTER TABLE`: https://www.sqlite.org/lang_altertable.html

## How to verify a claim

1. **Version.** Read both packages and the Kit help output.
2. **Artifact.** List a recent migration folder. Flat files confirm 0.x; timestamped directories suggest v1 RC.
3. **Command.** Run `drizzle-kit <command> --help`; flag names and defaults change.
4. **Config.** Read `drizzle.config.*`: dialect, schema globs, out folder, credentials, migrations table/schema.
5. **Log table.** Query it before and after a run. Confirm the default schema and table for this project.
6. **Dialect.** Read the engine version. DDL transaction and lock behavior are dialect facts, not Drizzle facts.
7. **Record the date.** Put the access date next to any claim copied into a plan.

## Claims to avoid

- "Drizzle migrations are always transactional." They are not on MySQL, and `CREATE INDEX CONCURRENTLY` breaks the assumption on PostgreSQL.
- "Just run `drizzle-kit push` in production." It writes no history and can apply destructive diffs.
- "Delete the migration folder and regenerate." That destroys history and can replay or skip changes unpredictably.
- "Edit the SQL; the snapshot does not matter." The next diff is computed from the snapshot and will be wrong.
- "Drizzle has a `resolve` command." The 0.x line does not; baselining is a manual, verified reconciliation.
- "Kit and ORM upgrade together." They version independently.
- "The migration ran, so the database matches." Check the catalog and the log table.
- "Add `CONCURRENTLY`; the runner will handle it." Verify the wrapper and transaction behavior first.

## Source hygiene

- Prefer official Drizzle and provider documentation over blog posts.
- Date every version claim and name the observed package version.
- Mark RC, preview and provider-specific behavior explicitly.
- Do not claim a migration was applied, a lock measured or a rehearsal run unless it was.
- When the artifact layout is ambiguous, stop and inspect the project rather than guessing.

## Sources

- Drizzle, *Migrations fundamentals* (accessed 2026-12-07): https://orm.drizzle.team/docs/migrations
- Drizzle, *drizzle-kit generate* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-generate
- Drizzle, *drizzle-kit migrate* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-migrate
- Drizzle, *drizzle.config.ts* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-config-file
- Drizzle ORM releases, accessed 2026-12-07: https://github.com/drizzle-team/drizzle-orm/releases
