# Tooling models

Migration tools differ in what they treat as the source of truth and what they
store as history. The review discipline is the same; the artifacts are not.

## Two families

### Metadata-diff generators

Compare code metadata to the live database (or a snapshot) and render a
candidate migration.

- **Alembic** (SQLAlchemy): autogenerate compares `MetaData` to the database
  and writes a revision script with `upgrade()` and `downgrade()`. It records
  applied revisions in a version table and supports branches and offline SQL
  generation. `alembic check` reports whether new operations would be generated.
  Autogenerate detects table/column add/remove, nullability, basic indexes,
  named unique constraints and foreign keys; it does **not** detect table or
  column renames (they appear as add/drop), and type/server-default/CHECK
  detection is optional and limited. Always review the candidate.
- **Drizzle Kit**: reads the TypeScript schema, keeps snapshots under a `meta`
  directory, and generates SQL migrations from the diff. It also offers `push`
  (apply schema without migration files), `pull` (introspect), `check`, and
  `migrate`. The 1.0 line moved to incremental snapshots.
- **Prisma Migrate**: the schema/contract is the source. Development commands
  generate SQL migration files from the diff; deployment applies committed
  migrations. `db push` applies the schema without history. The 8 release
  candidate renamed several commands (`migration plan`, `db migrate`), so read
  the version's own guide.
- **TypeORM**: generated migrations from entity metadata, a migrations table,
  `synchronize` for auto-schema (development only), and `migration:run`/
  `migration:revert` style commands. Verify the command names for the installed
  1.x line.

### Manual revision tools

You write the migration. The tool only tracks order and applied state. This is
the safest for destructive or data-moving changes and the slowest to author.

### Hybrid

Generate a candidate, then hand-edit it. This is the normal production
workflow: the generator gets the boilerplate, the engineer owns renames,
backfills, defaults and lock behavior.

## History artifacts

| Tool | What to protect |
|---|---|
| Alembic | `alembic.ini`, `env.py`, `versions/` scripts, version table state |
| Drizzle Kit | SQL files plus the `meta` snapshots and journal |
| Prisma Migrate | `prisma/migrations/*`, `migration_lock.toml`, schema/contract |
| TypeORM | Migration files and the migrations table |

Never delete snapshots or edit applied scripts. If history is lost, baseline
(see recovery) rather than replaying from scratch.

## Drift

Drift is a difference between three things: code metadata, migration history
and the live database. Causes include manual DDL, hotfixes, out-of-order or
partially applied migrations, and a different branch's schema.

Detect: run the tool's diff/check against a copy of production, or compare
schema dumps. Reconcile deliberately: either write a migration that captures the
manual change or revert the database to the recorded state. Do not generate the
next migration while drift is unexplained.

## Choosing

- New project: generator plus reviewed migrations, one tool, committed history.
- Existing database: baseline, then generator for additive changes and manual
  scripts for data movement.
- Multi-service shared schema: one owner per table, coordinated ordering, no
  service auto-syncing.
