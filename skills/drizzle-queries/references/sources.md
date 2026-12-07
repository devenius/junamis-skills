# Query sources and version notes

## When to load this reference

Load when confirming that a query API, driver feature or transaction behavior exists in the installed version, or when dating a performance or security claim.

## Version anchors (checked 2026-12-07)

| Package / line | Version | Date | Status |
|---|---|---|---|
| `drizzle-orm` | 0.45.4 | 2026-10-08 | Latest stable |
| `drizzle-orm` | 0.45.3 | 2026-09-21 | Stable |
| `drizzle-orm` | 0.45.2 | 2026-03-27 | Stable; identifier escaping fix |
| `drizzle-kit` | 0.31.11 | 2026-09-21 | Latest stable Kit |
| `drizzle-orm` | 1.0.0-rc.6 | 2026-11-20 | Pre-release; RQB/codec changes |

Driver versions are independent. Record the exact driver (`pg`, `postgres`, `@neondatabase/serverless`, `mysql2`, `@planetscale/database`, `better-sqlite3`, `@libsql/client`) and its major before citing transaction, prepared-statement or output behavior.

## Query API by version

| Surface | 0.45.x | 1.0 RC |
|---|---|---|
| Relational filters | Callback `(t, { eq }) => ...` | Object `{ id: 1 }` |
| Relations config | `relations()`, `schema` | `defineRelations()`, `relations` |
| Relational strategy | Per-relation queries | Default optimized strategy, `strategy: "basic"` opt-out |
| Optional filters | Callback can return `undefined` | `undefined` throws from rc.5; use `EmptyFilter` |
| Casing | `drizzle({ casing })` | Table/schema builders |
| Raw result decoding | Driver/column mapping | Codec rework; raw output may differ |

The website documents v1. For 0.45.x, verify against installed `.d.ts` or the release tag. Do not present rc behavior as stable.

## Docs map

| Topic | URL |
|---|---|
| Select | https://orm.drizzle.team/docs/select |
| Insert | https://orm.drizzle.team/docs/insert |
| Update | https://orm.drizzle.team/docs/update |
| Delete | https://orm.drizzle.team/docs/delete |
| Filters/operators | https://orm.drizzle.team/docs/operators |
| Joins | https://orm.drizzle.team/docs/joins |
| Aliases | https://orm.drizzle.team/docs/aliases |
| CTEs / set operations | https://orm.drizzle.team/docs/set-operations |
| Relational queries | https://orm.drizzle.team/docs/rqb |
| `sql` operator | https://orm.drizzle.team/docs/sql |
| Dynamic queries | https://orm.drizzle.team/docs/dynamic-query-building |
| Transactions | https://orm.drizzle.team/docs/transactions |
| Batch | https://orm.drizzle.team/docs/batch-api |
| Performance | https://orm.drizzle.team/docs/perf-queries |
| Serverless | https://orm.drizzle.team/docs/perf-serverless |
| Read replicas | https://orm.drizzle.team/docs/read-replicas |
| RQB v1 → v2 | https://orm.drizzle.team/docs/relations-v1-v2 |

## Driver references

| Driver | Documentation |
|---|---|
| `node-postgres` | https://node-postgres.com/ |
| `postgres.js` | https://github.com/porsager/postgres |
| Neon | https://orm.drizzle.team/docs/connect-neon |
| PlanetScale | https://orm.drizzle.team/docs/connect-planetscale |
| D1 | https://developers.cloudflare.com/d1/ |
| libSQL/Turso | https://docs.turso.tech/ |
| better-sqlite3 | https://github.com/WiseLibs/better-sqlite3 |
| PgBouncer | https://www.pgbouncer.org/features.html |

## Claim ledger

| Claim | Gate | Evidence |
|---|---|---|
| `db.transaction` works | Driver | Driver docs and a failing/working reproduction |
| Savepoints work | Driver + dialect | Test a nested rollback |
| `returning()` works | Dialect | PG/SQLite yes; MySQL no |
| `for("update")` works | Dialect + query shape | Emitted SQL and engine behavior |
| Relational query count | ORM version | Measured count, not documentation memory |
| `.prepare(name)` is used | ORM + driver | Version fix in 0.45.4; test through the real driver |
| `sql.identifier` is safe | ORM version | 0.45.2+ |
| Prepared statements survive pooler | Pooler mode | Test through the production topology |
| Partial/expression indexes work | Dialect | Generated DDL |
| A query is faster | Measured plan/timing | Before/after `EXPLAIN` |
| A pool size is safe | Deployment math | Connection counts under load |

## Maintenance

- Recheck releases before updating this file; the 1.0 line may have shipped.
- Keep engine semantics in `postgresql-queries`/`database`; do not duplicate plan theory here.
- Never add a benchmark or version claim without a source and a date.
- Update the anchors and any gated sentence together.

## Sources

- Drizzle release 0.45.4, published 2026-10-08: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
- Drizzle release 0.45.3, published 2026-09-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.3
- Drizzle release 0.45.2, published 2026-03-27: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- Drizzle Kit release 0.31.11, published 2026-09-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/drizzle-kit%400.31.11
- Drizzle 1.0.0-rc.5, published 2026-10-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5
- Drizzle 1.0.0-rc.6, published 2026-11-20: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.6
- Drizzle query, transaction and performance documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/select
- Relational Queries v1 to v2 guide, accessed 2026-12-07: https://orm.drizzle.team/docs/relations-v1-v2
