---
name: drizzle
description: "Use for broad or mixed Drizzle ORM work: adopting Drizzle, choosing a dialect and driver, reviewing a TypeScript schema with its queries and migrations together, diagnosing generated SQL or a serverless driver limit, or deciding which Drizzle capability applies. Entry point to drizzle-schema, drizzle-queries and drizzle-migrations; discovers the installed drizzle-orm and drizzle-kit versions, dialect and driver before giving API advice."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: drizzle
  category: data-persistence
  kind: framework
---

# Drizzle

## Purpose and activation

Own the Drizzle operating model: a TypeScript schema is the source of truth, queries are SQL-shaped builders, and `drizzle-kit` turns schema edits into SQL migrations. The family keeps those three surfaces consistent and routes to the smallest capable child. Its defining discipline is **transparency without automatic safety**: Drizzle emits exactly the SQL you build, so a typed query can still be a full scan, an N+1 loop or an unbounded result.

The outcome is a named dialect, driver and version set; an explicit schema/query/migration ownership split; the actual SQL for the changed path; and verification against the real database or driver.

Activate when:

- a project adopts or reviews Drizzle and the task spans schema, queries or migrations;
- a request names Drizzle but the right child is unclear;
- behavior differs between dialects, drivers, or `drizzle-orm` versions;
- a deployment or serverless runtime question depends on Drizzle's connection and transaction model;
- generated SQL, migration state and TypeScript types disagree.

Deactivate once the task resolves to one child. Do not load all children for a single symptom.

## When not to use

- Table, column, constraint, index or relation definition: use `drizzle-schema`.
- Select/join/relational queries, transactions, raw `sql`, pooling or plans: use `drizzle-queries`.
- `drizzle-kit` generation, apply, drift, baselining or backfills: use `drizzle-migrations`.
- A Prisma, TypeORM, Kysely or SQLAlchemy project: that ORM's skill owns the abstraction.
- Engine semantics with no Drizzle API involved: use `postgresql`, `database` or `database-migrations`.
- NestJS provider wiring, request scoping or module boundaries: use `nestjs-persistence`.
- Generic TypeScript typing or runtime validation: use `typescript` or `backend-validation`.

## Project discovery

Record evidence. Never infer a dialect from a folder name, a code sample, or the current documentation site.

| Area | Evidence to collect |
|---|---|
| ORM version | `node -p "require('drizzle-orm/package.json').version"`; resolved version in the lockfile. |
| Kit version | `node -p "require('drizzle-kit/package.json').version"`; Kit versions independently of the ORM. |
| Dialect | The `dialect` value in `drizzle.config.*` and the imported core: `pg-core`, `mysql-core`, `sqlite-core`, `singlestore-core`, `mssql-core`, `cockroach-core`. |
| Driver | Every `drizzle-orm/<driver>` import and the client package (`pg`, `postgres`, `@neondatabase/serverless`, `mysql2`, `@planetscale/database`, `better-sqlite3`, `@libsql/client`, `@cloudflare/workers-types`, Bun SQL). |
| Runtime | Long-lived Node process, container, serverless function, edge worker, Electron/mobile, CLI. This decides transactions, pooling and shutdown. |
| Schema | Schema file(s), table naming, casing, inferred-type exports, relations style (`relations()` vs `defineRelations()`), validation layer (`drizzle-zod` or other). |
| Migrations | `out` directory, SQL files, `meta/_journal.json` and snapshots, apply command, environments, who reviews DDL. |
| Query surface | Core query builder, relational queries, prepared statements, raw `sql`, logging hooks, query-count tests. |
| Database | Engine and server version, provider, direct or pooled connection, replica use, extensions. |
| Acceptance | The SQL, plan, migration status, type check or test result that proves the change. |

Version gates:

- `drizzle-orm` **0.45.4** is the latest stable observed on 2026-10-08; `drizzle-kit` **0.31.11** is the latest stable Kit observed on 2026-09-21. The **1.0.0 release-candidate line** (rc.6 on 2026-11-20) is not stable and changes relations, relational queries, casing and codecs. Discover; do not default to v1 syntax.
- The public docs site tracks v1. For an installed 0.45.x project, verify API shape against the matching release tag or installed types before copying examples.
- `drizzle-orm@0.45.2` fixed improper escaping in `sql.identifier()` and `sql.as()` (CWE-89). Treat earlier 0.45.x as affected if those helpers are used.

```bash
node -p "require('drizzle-orm/package.json').version"
node -p "require('drizzle-kit/package.json').version"
pnpm list drizzle-orm drizzle-kit pg postgres @neondatabase/serverless mysql2 \
  @planetscale/database better-sqlite3 @libsql/client --depth 0
rg -n "drizzle-orm/(pg-core|mysql-core|sqlite-core)|drizzle\\(" src
rg -n "dialect:|schema:|out:|driver:" drizzle.config.*
```

## Workflow

1. **State the outcome.** One sentence: the behavior to change or prove, and the acceptance evidence.
2. **Discover the stack.** Complete the table above. Capture the current typecheck and migration status before editing.
3. **Establish ownership.** Name the system of record, the DDL reviewer, the migration apply path per environment, and whether the connection is direct, pooled or HTTP.
4. **Reproduce with SQL.** Print `.toSQL()` or enable the query logger, copy the emitted SQL and parameters, and inspect the plan on representative data where performance is claimed.
5. **Route.** Use the child matrix. Load only the child that owns the failing surface, plus the engine skill when SQL semantics are decisive.
6. **Change the smallest surface.** Prefer a schema constraint or index over application workarounds; prefer a reviewed migration over `push` outside local prototyping; never mix dialects or driver packages.
7. **Verify end to end.** Typecheck, generate and inspect SQL, apply to a disposable database, run the affected queries and tests, and check query counts and plans.
8. **Report.** State versions, dialect, driver, emitted SQL, migration state, measured evidence and untested paths.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `drizzle-schema` | Tables, dialect column types, keys, constraints, indexes, relations, inferred types or existing-database mapping. | The schema is settled and only query shape or rollout is in question. |
| `drizzle-queries` | Core or relational queries, joins, CTEs, pagination, writes, transactions, raw `sql`, pooling or plan review. | The task is DDL, introspection or migration history. |
| `drizzle-migrations` | `drizzle-kit` generate/apply, SQL review, snapshots/journal, drift, baselining, expand/contract or backfills. | The task is runtime connection or query behavior. |

Schema work needs `drizzle-schema` plus `database`; a production schema change adds `drizzle-migrations`. A slow read needs `drizzle-queries` plus `database`; add `drizzle-schema` only when an index or relation changes.

## Correctness, security, performance and operability

### Correctness

- One schema source and one migration tool per database. Hand-written DDL outside the chain creates drift that the next `generate` will misread.
- Types are compile-time only. A Drizzle schema cannot validate a request body, enforce tenant scope, or prevent a bad `where`; database constraints and query predicates must do that.
- Relations are query metadata, not foreign keys. A `relations()` definition that disagrees with the actual FK produces wrong joins or empty results; define both.
- Migrations that have run anywhere are immutable. Fix forward and keep old and new application versions able to read the schema during rollout.
- Treat generated SQL as the contract: review column order, nullability, defaults, cascade rules and destructive statements before applying.

### Security

- Parameterize values through `sql` template interpolation. `sql.raw()` and concatenated identifiers are escape hatches; allowlist dynamic identifiers and never place user input in them.
- Add tenant/owner predicates inside the query. Drizzle does not inject row-level security; database RLS is a separate, engine-level control.
- Select explicit columns for responses; `select()` without projection leaks newly added fields.
- Keep connection strings and driver clients in server-only modules. Do not log parameters that contain secrets or personal data.
- Pin and review dependency updates: driver, ORM and Kit majors move independently and migration snapshots are version-sensitive.

### Performance

- A typed query has the cost of its SQL. Check the plan for filters, joins, sort and pagination; add indexes in `drizzle-schema`, not application caches.
- Bound every list: projection, `limit`, stable ordering and a keyset tiebreaker where offset depth grows.
- Know the relational-query cost model for the installed version: relational queries compile to one SQL statement, but the generated shape and nested payload differ between 0.45.x and v1. Inspect the SQL and child limits; do not assume a join or a per-row lookup.
- Prepared statements reduce parse/plan overhead for repeated hot queries; they do not fix a bad plan or missing index.
- Size the connection pool as a shared budget across instances, workers, migrations and any external pooler.

### Operability

- Set connect, statement, lock and idle timeouts; close owned pools on shutdown.
- Log query text, duration and row count with a request or job identifier; alert on latency and error rate, not only on thrown exceptions.
- Record which driver capabilities are absent (interactive transactions, `returning()`, full joins) before designing around them.
- Version-dependent advice: relations API, relational-query strategy, casing, codecs, prepared-statement behavior and supported dialects change across releases. State the verified version next to every such claim.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Dialect mismatch | MySQL builders against Postgres, or a driver import for the wrong engine; compiles, fails at DDL/runtime | Align core, driver, config and database; regenerate from the correct schema |
| Unreviewed `push` | Production schema differs from migration history with no SQL record | Stop; diff live schema against snapshots, baseline deliberately, then use reviewed `generate` + `migrate` |
| Drift | `generate` proposes to recreate existing objects or drop unknown ones | Compare journal, snapshots and live catalog; reconcile before generating more |
| Wrong relations | Empty or duplicated nested results | Compare `relations()` fields/references with FKs; test a two-parent fixture |
| N+1 | Query count grows with page size | Batch, join or use a relational query; assert query count in a test |
| Missing FK/filter index | Slow writes/deletes or scans despite a typed query | Add the index through `drizzle-schema`; verify the plan |
| No transaction on HTTP driver | `db.transaction is not a function` or driver error | Use `batch` for atomic statement groups or switch to a TCP/WebSocket driver; redesign if neither fits |
| Raw interpolation | Injection or syntax error from user input | Rewrite with bound parameters and allowlisted identifiers; add a hostile-input test |
| Version/API mismatch | Copied v1 example fails on 0.45.x (or vice versa) | Read installed types and the matching release; migrate intentionally, do not patch blindly |
| Pool leak | Connections rise per request or after reload | One client per process/runtime, explicit close, checkout timeout |

Recovery: stop the unsafe path (especially `push`, raw interpolation or an unindexed hot query), preserve the emitted SQL, logs and schema diff, then fix the smallest surface. If the dialect, driver or version cannot be established, report `blocked` and name the missing fact rather than guessing.

## Verification and completion criteria

- **Versions:** ORM, Kit, dialect and driver are recorded with commands.
- **SQL:** the changed query has captured `.toSQL()` output with parameters and no accidental cross join or missing predicate.
- **Schema:** generated DDL was read; constraints, indexes and destructive operations are intentional.
- **Migrations:** status is clean, the migration applies to a disposable database, and rollback or forward-fix is stated.
- **Runtime:** the affected path runs on the real engine or driver, including an error/rollback case.
- **Performance:** any claim is backed by a plan, timing or query count; no invented metrics.
- **Scope:** the response names what was not tested and which child owns the remaining work.

Complete when schema, query and migration evidence agree, the generated SQL is understood, and the selected driver's limits are explicit.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `drizzle-schema` | Schema, types, constraints, indexes or relations change | DDL and inferred types |
| `drizzle-queries` | Query construction, transactions, raw SQL, pooling or plans | Runtime data access |
| `drizzle-migrations` | Schema edits must become reviewed, applied SQL | Migration lifecycle |
| `database` | Engine/schema choice or general persistence review is open | Technology-neutral method |
| `database-migrations` | Expand/contract and rollout safety dominate | Migration safety method |
| `postgresql` / `postgresql-queries` | Postgres types, plans, locking or indexes need engine depth | Engine semantics |
| `nestjs-persistence` | The host is NestJS and provider wiring, DI or startup order is involved | Framework integration |
| `backend-data-access` | Repository, unit-of-work and DTO boundaries are the question | Persistence seam |
| `typescript` | Inferred types, strictness or type-level API design is central | Type system |
| `backend-validation` | External input needs runtime validation | Request boundary |
| `security` / `authentication-authorization` | Tenant isolation or authorization policy is at stake | Security policy |
| `observability` (planned) | Query latency/error instrumentation is the deliverable | Telemetry |

## External recommendations

`supabase-postgres` (`supabase/agent-skills`, selector `supabase-postgres-best-practices`, MIT) — optional and only when Supabase is the selected Postgres platform and its types, pooler or performance behavior is involved. It is never bundled, disabled by default, and does not replace the first-party Drizzle workflow. For every other platform the recommendation is **none**.

## Sources

- Drizzle ORM documentation: overview, schema declaration, relations, data querying, transactions, migrations (accessed 2026-12-07): https://orm.drizzle.team/docs/overview
- Drizzle Kit documentation: overview, `generate`, `migrate`, `push`, `pull`, `check` (accessed 2026-12-07): https://orm.drizzle.team/docs/kit-overview
- Drizzle release 0.45.4, published 2026-10-08: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
- Drizzle release 0.45.3, published 2026-09-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.3
- Drizzle release 0.45.2 (identifier escaping fix), published 2026-03-27: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- Drizzle 1.0.0-rc.6 pre-release, published 2026-11-20: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.6
- Relational Queries v1 to v2 migration guide (accessed 2026-12-07): https://orm.drizzle.team/docs/relations-v1-v2
- node-postgres pool documentation (accessed 2026-12-07): https://node-postgres.com/apis/pool

## Reference map

| File | Load when |
|---|---|
| [Drizzle model](references/drizzle-model.md) | Explaining the schema/query/Kit architecture, dialect and driver matrix, and version differences |
| [Dialects and drivers](references/dialects-and-drivers.md) | Choosing or validating a dialect, driver, transaction capability or type mapping |
| [Query transparency](references/query-transparency.md) | Reading emitted SQL, logging, prepared statements and plan review |
| [Failure modes](references/failure-modes.md) | Diagnosing dialect errors, drift, N+1, serverless transaction limits and version mismatches |
| [Sources and version notes](references/sources.md) | Confirming a version, API, driver or documentation claim |
