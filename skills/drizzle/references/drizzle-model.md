# Drizzle model: schema, queries and Kit

## When to load this reference

Load when you need to explain how Drizzle fits together, decide whether a change belongs to schema, query or migration work, or map a project's dialect and driver before choosing an API. Do not load it for a narrow query or migration procedure; the child skill owns that detail.

## Three layers, one schema source

Drizzle is a TypeScript library plus an optional CLI, not a runtime data framework. The three layers are:

| Layer | Lives in | Owns | Does not own |
|---|---|---|---|
| Schema | `schema.ts` using `pgTable`/`mysqlTable`/`sqliteTable` | Table shape, dialect types, keys, constraints, indexes, inferred types | Query shape, migration ordering |
| Query | `drizzle(client, { schema })` and builder calls | SQL construction, mapping, transactions, prepared statements | DDL, index design |
| Kit | `drizzle.config.*` and the `out` directory | Diffing schema to SQL, snapshots, journal, apply | Runtime connection behavior |

The schema is the single source of truth. Kit diffs the current schema snapshot against the previous snapshot to generate SQL; the database is never rewritten from TypeScript at runtime. Queries are compiled from the same table objects, so a schema change affects both DDL and TypeScript result types.

```ts
// schema.ts — one dialect's builders, no other core
import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const projects = pgTable("projects", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  tenantId: integer("tenant_id").notNull(),
  name: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
```

```ts
// db.ts — the driver decides connection, pooling and transaction support
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
export const db = drizzle({ client: pool, schema });
```

`drizzle()` accepts either a connection string, a client, or a config object depending on driver and version. Passing `schema` is what enables `db.query.*`; passing `relations` is the v1 replacement for the same purpose. Read the installed driver's signature rather than assuming both forms.

## Dialect and driver matrix

A dialect is the SQL family; a driver is the transport. They are chosen independently but must match the engine.

| Dialect core | Engine examples | Common drivers (import path suffix) | Interactive transactions |
|---|---|---|---|
| `pg-core` | PostgreSQL, CockroachDB, Neon, Supabase, PGlite | `node-postgres`, `postgres-js`, `neon-http`, `neon-serverless`, `vercel-postgres`, `aws-data-api`, `pglite`, `bun-sql` | Yes on TCP/WebSocket; no on HTTP |
| `mysql-core` | MySQL, PlanetScale MySQL, TiDB | `mysql2`, `planetscale-serverless`, `tidb-serverless` | Yes on TCP; HTTP drivers vary or lack them |
| `sqlite-core` | SQLite, libSQL/Turso, D1, Bun SQLite | `better-sqlite3`, `libsql`, `d1`, `bun-sqlite`, `expo-sqlite`, `op-sqlite` | Yes locally; D1 exposes batch, not interactive |
| `singlestore-core` | SingleStore | `singlestore` | Verify per driver |
| `mssql-core` | SQL Server | `node-mssql` | Yes |
| `cockroach-core` | CockroachDB | `cockroach` / pg-compatible | Yes |

Rules:

- Never cross cores. A `mysqlTable` passed to a `pg` database compiles in some configurations but emits invalid SQL.
- Never mix two driver packages for one client. A second `Pool` created for a feature module is a second pool, not a convenience.
- The dialect string in `drizzle.config.*` must match the imported core. `dialect: "postgresql"` with `sqlite-core` is a configuration bug, not a supported bridge.

## Version model

`drizzle-orm` and `drizzle-kit` version independently; driver packages version independently again. Discover all three.

| Observed anchor (2026-12-07) | Status | Notes |
|---|---|---|
| `drizzle-orm@0.45.4` (2026-10-08) | Latest stable | 0.45 line; `relations()` RQB, `schema` config, `.toSQL()` |
| `drizzle-kit@0.31.11` (2026-09-21) | Latest stable Kit | Journal/snapshot format for 0.45-era projects |
| `drizzle-orm@1.0.0-rc.6` (2026-11-20) | Pre-release | `defineRelations()`, RQB v2, casing and codec changes; not stable |

Version-sensitive surfaces to check before advising:

1. **Relations.** 0.45.x uses `relations(table, ({ one, many }) => ...)` and passes `schema` to `drizzle()`. v1 RC uses `defineRelations(schema, (r) => ...)` and passes `relations`. Mixing the two produces type errors or empty `db.query` results.
2. **Relational query filters.** 0.45.x uses callback filters such as `where: (users, { eq }) => eq(users.id, 1)`. v1 RC uses object filters and changed optional-filter semantics; `undefined` handling changed in rc.5.
3. **Casing.** 0.45.x configures `casing` on the database instance. v1 RC moved casing to table/schema builders (`snakeCase.table`). Do not apply one version's pattern to the other.
4. **Codecs and raw results.** v1 RC reworked driver codecs; raw `db.execute()` output and temporal/numeric decoding differ from 0.45.x.
5. **Security fixes.** `0.45.2` fixed escaping in `sql.identifier()` and `sql.as()`. If an older 0.45.x project uses dynamic identifiers, treat it as vulnerable and upgrade.

The public documentation site tracks v1. When the installed version is 0.45.x, validate examples against the installed `.d.ts` files or the matching release tag. The upgrade guide is a migration document, not a description of current stable behavior.

## Where does the change belong?

| Question | Owner | Evidence to produce |
|---|---|---|
| What columns/types/constraints/indexes exist? | `drizzle-schema` | Schema diff and generated DDL |
| Why is this query slow or returning the wrong rows? | `drizzle-queries` | `.toSQL()` output and plan/query count |
| How does this schema edit reach each environment? | `drizzle-migrations` | Reviewed SQL, journal state, apply result |
| Why did generation produce a destructive diff? | `drizzle-migrations` first, then schema | Snapshot/journal vs live catalog |
| Which driver can run this transaction? | `drizzle-queries` | Driver docs and a failing/working reproduction |
| Is this an engine problem rather than Drizzle? | `postgresql` / `database` | Engine plan, lock or type evidence |

A request that says "add a comments table and make the page fast" needs all three children but in order: schema and indexes, migration review, then query shape and plan. Loading all three at once without that sequence produces conflicting advice.

## Kit artifacts and what they mean

A typical project has:

```text
drizzle.config.ts
drizzle/
  meta/
    _journal.json
    0000_snapshot.json
    0001_snapshot.json
  0000_init.sql
  0001_add_comments.sql
```

- `_journal.json` records applied/generated migration entries and ordering.
- Snapshots describe the schema at each generation point; Kit diffs the TypeScript schema against the latest snapshot.
- SQL files are the reviewed artifact that actually runs.
- `generate` writes new SQL and snapshots; `migrate` applies pending SQL and records it; `push` diffs and applies directly; `pull` introspects a database into TypeScript; `check` looks for collisions and consistency issues.

Editing generated SQL without regenerating the snapshot leaves future diffs based on a schema that never existed. That is drift, not a formatting problem.

## Sources

- Drizzle ORM overview and architecture, accessed 2026-12-07: https://orm.drizzle.team/docs/overview
- Drizzle schema declaration, accessed 2026-12-07: https://orm.drizzle.team/docs/sql-schema-declaration
- Drizzle database connection overview, accessed 2026-12-07: https://orm.drizzle.team/docs/connect-overview
- Drizzle Kit overview and configuration, accessed 2026-12-07: https://orm.drizzle.team/docs/kit-overview
- Drizzle release 0.45.4, published 2026-10-08: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
- Drizzle release 0.45.2 (identifier escaping), published 2026-03-27: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- Drizzle 1.0.0-rc.6 release notes, published 2026-11-20: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.6
- Relational Queries v1 to v2 guide, accessed 2026-12-07: https://orm.drizzle.team/docs/relations-v1-v2
