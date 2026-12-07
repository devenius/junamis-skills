# Sources and version notes

## When to load this reference

Load when confirming a version, release date, API availability or driver capability before advising, or when a claim may depend on the installed `drizzle-orm`, `drizzle-kit`, driver or database version.

## Observed anchors

Checked on **2026-12-07** via package metadata, the GitHub releases API and the documentation site.

| Package / line | Version | Date | Status | Why it matters |
|---|---|---|---|---|
| `drizzle-orm` | 0.45.4 | 2026-10-08 | Latest stable | 0.45 API: `relations()`, `schema` config, RQB v1-style filters |
| `drizzle-orm` | 0.45.3 | 2026-09-21 | Stable | Added Netlify DB driver; released alongside `drizzle-kit@0.31.11` |
| `drizzle-orm` | 0.45.2 | 2026-03-27 | Stable | Fixed `sql.identifier()`/`sql.as()` escaping (CWE-89) |
| `drizzle-kit` | 0.31.11 | 2026-09-21 | Latest stable Kit | Journal/snapshot line for 0.45-era projects |
| `drizzle-orm` | 1.0.0-rc.5 | 2026-10-21 | Pre-release | RQB v2 default strategy, relations/casing/filter breaking changes |
| `drizzle-orm` | 1.0.0-rc.6 | 2026-11-20 | Pre-release | Codec and driver output changes; still not stable |

Do not present 1.0 as released. If the project is on a v1 RC, say so explicitly and use the RC/upgrade documentation; if it is on 0.45.x, do not copy v1 examples.

## Discovery commands

```bash
node -p "require('drizzle-orm/package.json').version"
node -p "require('drizzle-kit/package.json').version"
pnpm why drizzle-orm drizzle-kit
pnpm list pg postgres @neondatabase/serverless mysql2 @planetscale/database \
  better-sqlite3 @libsql/client --depth 0
rg -n "drizzle-orm/(pg-core|mysql-core|sqlite-core|singlestore-core|mssql-core|cockroach-core)" src
rg -n "from \"drizzle-orm/" src package.json
```

Also read `drizzle.config.*` for `dialect`, `schema`, `out`, `dbCredentials`, `casing` and `migrations`. Kit uses this file; the runtime may build its client separately, so both must agree.

## Documentation map

| Topic | Page |
|---|---|
| Overview and philosophy | https://orm.drizzle.team/docs/overview |
| Schema declaration | https://orm.drizzle.team/docs/sql-schema-declaration |
| Column types | https://orm.drizzle.team/docs/column-types |
| Indexes and constraints | https://orm.drizzle.team/docs/indexes-constraints |
| Relations | https://orm.drizzle.team/docs/relations |
| Select / insert / update / delete | https://orm.drizzle.team/docs/select |
| Joins, aliases, CTEs | https://orm.drizzle.team/docs/joins |
| `sql` operator and placeholders | https://orm.drizzle.team/docs/sql |
| Transactions | https://orm.drizzle.team/docs/transactions |
| Relational queries | https://orm.drizzle.team/docs/rqb |
| Query performance | https://orm.drizzle.team/docs/perf-queries |
| Kit overview | https://orm.drizzle.team/docs/kit-overview |
| `generate` / `migrate` / `push` / `pull` | https://orm.drizzle.team/docs/drizzle-kit-generate |
| RQB v1 to v2 guide | https://orm.drizzle.team/docs/relations-v1-v2 |
| v1 upgrade guide | https://orm.drizzle.team/docs/upgrade-v1 |

The site documents the v1 line. For a 0.45.x project, treat examples as guidance and verify method names against installed types or the release tag. Release tags are authoritative for what changed:

- https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
- https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.6

## Claim ledger

Use this table to keep advice gated. If a row is not verified for the installed version, phrase the answer conditionally.

| Claim | Gate | Evidence |
|---|---|---|
| `relations()` and `defineRelations()` are different APIs | ORM major | 0.45 types vs v1 RC docs |
| Relational query strategy changes between lines | ORM version | RQB guide and rc.5 notes |
| `db.transaction` exists | Driver | Driver docs; HTTP drivers lack it |
| Interactive transactions on Neon | Driver | `neon-http` vs `neon-serverless` docs |
| `returning()` works | Dialect | PostgreSQL/SQLite yes; MySQL no |
| `.prepare(name)` reuses a prepared statement | ORM + driver | 0.45.4 fixed a postgres-js case |
| `sql.identifier()` is safe | ORM version | Fixed in 0.45.2 |
| Casing belongs on `drizzle()` | ORM major | Moved to table builders in v1 RC |
| Partial/expression indexes are expressible | Dialect + ORM | Check index builder and generated DDL |
| Kit snapshots are compatible | Kit version | Do not mix Kit lines |
| Pool default is safe | Deployment | Compute budget; defaults are not a sizing decision |
| A query is faster | Measured plan/timing | No benchmark without measurement |

## Driver and engine sources

- node-postgres pool API: https://node-postgres.com/apis/pool
- postgres.js: https://github.com/porsager/postgres
- Neon serverless driver: https://neon.com/docs/serverless/serverless-driver
- Cloudflare D1 limits: https://developers.cloudflare.com/d1/platform/limits/
- Turso/libSQL: https://docs.turso.tech/
- PostgreSQL `EXPLAIN`: https://www.postgresql.org/docs/current/sql-explain.html
- PostgreSQL current version and release notes: https://www.postgresql.org/docs/release/
- PgBouncer pooling modes: https://www.pgbouncer.org/features.html

## Maintenance notes

- Re-check the npm dist-tags and GitHub releases at authoring time; the 1.0 line may have shipped after this snapshot.
- Update the anchor table and any version-gated sentence in the same change.
- Do not add a source you did not open. Do not cite a benchmark or release date from memory.
- Keep driver versions out of the ORM version claim; they move independently.

## Sources

- Drizzle release 0.45.4, published 2026-10-08: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
- Drizzle release 0.45.3, published 2026-09-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.3
- Drizzle release 0.45.2, published 2026-03-27: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- Drizzle Kit release 0.31.11, published 2026-09-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/drizzle-kit%400.31.11
- Drizzle 1.0.0-rc.5, published 2026-10-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5
- Drizzle 1.0.0-rc.6, published 2026-11-20: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.6
- Drizzle documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/overview
- Drizzle Kit documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/kit-overview
- Relational Queries v1 to v2 guide, accessed 2026-12-07: https://orm.drizzle.team/docs/relations-v1-v2
