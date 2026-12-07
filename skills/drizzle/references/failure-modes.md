# Drizzle failure modes and recovery

## When to load this reference

Load during diagnosis when Drizzle behavior is wrong, a migration is unsafe, a driver capability is missing, or a version/API mismatch is suspected. Start from the symptom; do not rewrite the schema or query until the failure is classified.

## Triage order

1. **Version and dialect.** `drizzle-orm`, `drizzle-kit`, driver and config dialect.
2. **Emitted SQL.** `.toSQL()` output and parameters.
3. **Database evidence.** Plan, row counts, constraints, indexes and server errors.
4. **Migration state.** Journal, snapshots and live catalog.
5. **Runtime shape.** Runtime, pool, transaction capability and connection count.

Most "Drizzle bugs" are one of: wrong dialect/core, wrong relations metadata, a migration applied outside the chain, or a driver that cannot do what the code assumes.

## Failure table

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| SQL references a type or syntax the engine rejects | Wrong dialect core or mixed driver | Imported core, config `dialect`, server version | Use one dialect's builders and matching driver; regenerate DDL |
| `relation "x" does not exist` only in one environment | Migration not applied, schema/search path differs, or `push` was used | Migration status, `search_path`, live catalog | Apply the reviewed migration; fix schema qualification |
| `db.query.*` missing or returns empty relations | `schema`/`relations` not passed, or relation metadata disagrees with FKs | `drizzle()` config, relations fields/references, actual FK columns | Pass the correct config; align relations with FKs; add a fixture with two parents |
| Duplicate parent rows after a join | One-to-many join multiplies rows | `.toSQL()` join and result count | Aggregate, use `distinct`, or issue a second bounded query |
| Query count grows with page size | Per-row lookup or relational query included per row | Logger counter in a test | Batch with `inArray`, join, or one relational query; assert count |
| `db.transaction is not a function` | HTTP driver with no interactive transaction | Driver import and runtime | Use `batch` for an atomic group, switch to TCP/WebSocket, or redesign |
| Transaction callback never commits (SQLite) | `async` callback on a synchronous driver | Driver (`better-sqlite3`) and callback shape | Use a synchronous callback; no `await` inside |
| `returning()` produces nothing / is unsupported | MySQL dialect | Dialect and driver | Select the affected row by key inside the same transaction |
| Generated migration wants to drop/recreate everything | Snapshot/journal missing, renamed schema file, or edited SQL | `meta/_journal.json`, snapshots, config `schema` path | Restore the chain, baseline deliberately, or regenerate from a known snapshot |
| `push` changed production without a SQL record | Direct diff/apply against a shared database | Schema diff against snapshots; deployment logs | Stop, capture the diff, create a reviewed baseline migration, then use `generate` + `migrate` |
| Enum/default change fails or rewrites the table | Dialect DDL limits and generated SQL | Generated SQL and engine version | Plan an expand/contract migration; do not hand-edit snapshot state |
| Slow query despite an index | Predicate not sargable, wrong column order, or stale stats | `EXPLAIN`, index definition, statistics | Fix predicate/index through `drizzle-schema`; analyze the table |
| Injection or syntax error from an identifier | `sql.raw()` or concatenated table/column name | Search for `sql.raw`, string-built identifiers | Allowlist identifiers; on <0.45.2 upgrade because `sql.identifier()`/`sql.as()` escaping was fixed |
| Row values have wrong time zone or precision | `timestamp` mode/`withTimezone`, `numeric` mapped to `number` | Column builder, driver codec, sample value | Choose the correct mode; keep money as string/minor units |
| Connections climb per request | Client/pool created per request or module reload | Every `new Pool`/`drizzle(` call site | One client per process; close on shutdown; checkout timeout |
| Copied v1 example fails on 0.45.x | Docs track v1; installed stable is 0.45.x | Installed types and release tag | Translate API (`relations` vs `defineRelations`, callback vs object filters) or upgrade intentionally |
| v1 RC type errors after upgrade | Relations/casing/codec breaking changes | rc release notes and upgrade guide | Migrate relations first, then casing and query filters; run the full suite |

## Drift and unsafe `push`

`drizzle-kit push` compares the TypeScript schema to the live database and applies the difference. It is useful for local prototyping and dangerous anywhere with shared data because it produces no reviewed SQL history.

If `push` already ran against a shared environment:

1. Stop further schema commands.
2. Dump the live schema (`pg_dump --schema-only` or the provider equivalent).
3. Compare it with the newest snapshot and the migration journal.
4. Create a baseline migration that represents the live schema, or reconcile forward with reviewed SQL.
5. Verify `generate` produces an empty or intentional diff before resuming normal flow.
6. Record the incident and add a CI/deploy guard that forbids `push` outside local.

Never "fix" drift by deleting the journal or editing a snapshot to match production. That hides the divergence and makes the next generation wrong.

## Version and API mismatches

Signals:

- `relations is not a function` or `defineRelations` missing: the installed major uses the other relations API.
- `where` callback rejected or object filter rejected: RQB v1 versus v2 syntax.
- `schema` accepted but `db.query` empty: relations were not registered in the form the version expects.
- Casing applied twice (`created_at` becoming `created__at`): both database-level and table-level casing configured.
- Raw results change shape after an upgrade: v1 codec rework changed decoding, especially temporal, numeric and raw driver values.

Procedure: record the installed version, read the matching release notes, change one API surface at a time, and keep the migration chain on the matching Kit major. Do not mix a v1 ORM with a 0.31 Kit (or the reverse) and expect snapshots to agree.

## Serverless and edge limits

- HTTP drivers cannot hold a transaction open. A retry loop around separate HTTP statements is not atomic.
- D1 exposes batch atomicity, not interactive transactions. Cross-request invariants need a Durable Object, a queue, or a single conditional statement.
- Plan warm-up differs: prepared statements may not survive between invocations; do not assume a plan cache.
- Connection pooling may be external. Prepared statements and session settings can break under transaction-mode poolers.
- Long-running migrations should not run from every function instance at startup. Use one controlled job.

## Reporting a blocked diagnosis

If the driver, dialect, version or migration ownership cannot be established, report `blocked` with:

- the exact command or file that would establish it;
- the emitted SQL or error text already captured;
- what is safe to change without that fact;
- the risk of proceeding (data loss, drift, injection, outage).

Do not invent a plan, timing, row count or version. Do not recommend `push`, raw interpolation or a pool increase as a first response.

## Sources

- Drizzle Kit `push` documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/drizzle-kit-push
- Drizzle Kit `generate` and `migrate` documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/drizzle-kit-generate
- Drizzle migrations overview, accessed 2026-12-07: https://orm.drizzle.team/docs/migrations
- Drizzle transactions documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/transactions
- Drizzle release 0.45.2 (identifier escaping), published 2026-03-27: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- Drizzle 1.0.0-rc.5 breaking changes (RQB v2, filters, casing), published 2026-10-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5
- Cloudflare D1 limits and batch behavior, accessed 2026-12-07: https://developers.cloudflare.com/d1/platform/limits/
- PgBouncer features and pooling modes, accessed 2026-12-07: https://www.pgbouncer.org/features.html
