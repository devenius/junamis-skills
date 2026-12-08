# Sources

Opened **2026-12-08**. Versions are stable releases observed that day unless
noted; verify the installed version.

| Source | Used for | Version / date | URL |
|---|---|---|---|
| SQLAlchemy, Relationship Loading Techniques | Lazy default, join/select-in/subquery strategies, `raiseload`, row multiplication | 2.1.10, 2026-12-04 | https://docs.sqlalchemy.org/en/21/orm/queryguide/relationships.html |
| SQLAlchemy, Session Basics | Transaction scope, flush/commit/rollback, identity map, thread/task safety | 2.1.10, 2026-12-04 | https://docs.sqlalchemy.org/en/21/orm/session_basics.html |
| SQLAlchemy project downloads | Release confirmation | 2.1.10 and 2.0.59, 2026-12-04 | https://www.sqlalchemy.org/ |
| Prisma, relations and joins | `include`/`select`, relation loading, join-table modeling | ORM 8 docs | https://www.prisma.io/docs/orm/fundamentals/relations-and-joins |
| Prisma, transactions | Interactive and nested transactions, isolation options | ORM 8 docs | https://www.prisma.io/docs/orm/fundamentals/transactions |
| Prisma release status | Stable versus RC | 7.10.1 stable; 8 RC | https://www.prisma.io/docs/orm/release-status |
| Drizzle relations | Relational query API, join tables, indexing advice | 1.0 docs; stable 0.45.x | https://orm.drizzle.team/docs/relations |
| Drizzle latest releases | Stable versus RC | 0.45.4; 1.0.0-rc.6 2026-11-20 | https://orm.drizzle.team/docs/latest-releases |
| TypeORM documentation | Find options, relations, QueryBuilder | 1.1.4, 2026-12-03 | https://typeorm.io/ |
| Use The Index, Luke | Nested loops, pagination, index basics | Copyright 2010-2026 | https://use-the-index-luke.com/ |

## Method notes

- Query-count and plan recommendations are methods, not measured numbers.
  No benchmark was run for this skill.
- SQLAlchemy documents `selectinload` as generally the best collection
  strategy and `joinedload` plus `Result.unique()` for many-to-one.
- The exact loading option names differ across the four ORMs; the concrete ORM
  child owns them.
