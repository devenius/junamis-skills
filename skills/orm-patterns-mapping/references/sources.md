# Sources

Opened **2026-12-08**. Versions are the stable releases observed that day;
verify the installed version before relying on a detail.

| Source | Used for | Version / date | URL |
|---|---|---|---|
| Fowler EAA catalog, Unit of Work | Change tracking and transaction coordination | 2003; accessed 2026-12-08 | https://martinfowler.com/eaaCatalog/unitOfWork.html |
| Fowler EAA catalog, Identity Map | One object per row per scope | 2003; accessed 2026-12-08 | https://martinfowler.com/eaaCatalog/identityMap.html |
| Fowler EAA catalog, Data Mapper | Separation of domain and persistence | 2003; accessed 2026-12-08 | https://martinfowler.com/eaaCatalog/dataMapper.html |
| SQLAlchemy, Session Basics | Lifecycle, flush/commit/rollback, expiry, thread/task safety | 2.1.10, 2026-12-04 | https://docs.sqlalchemy.org/en/21/orm/session_basics.html |
| SQLAlchemy, Relationships API | Cascade, `passive_deletes`, lazy strategies, ownership | 2.1.10, 2026-12-04 | https://docs.sqlalchemy.org/en/21/orm/relationship_api.html |
| SQLAlchemy project downloads | Release confirmation | 2.1.10 and 2.0.59, 2026-12-04 | https://www.sqlalchemy.org/ |
| TypeORM documentation | Data mapper and active record, entities, relations | 1.1.4, 2026-12-03 | https://typeorm.io/ |
| TypeORM releases | Version and breaking changes | 1.1.4, 2026-12-03 | https://github.com/typeorm/typeorm/releases |
| Prisma release status | Stable versus RC and API differences | 7.10.1 stable; 8 RC | https://www.prisma.io/docs/orm/release-status |
| Prisma, relations and joins | Relation ownership and `include` | ORM 8 docs | https://www.prisma.io/docs/orm/fundamentals/relations-and-joins |
| Prisma, transactions | Transaction context and nesting | ORM 8 docs | https://www.prisma.io/docs/orm/fundamentals/transactions |
| Drizzle relations | Relational queries and join tables | 1.0 docs; stable is 0.45.x | https://orm.drizzle.team/docs/relations |
| Drizzle latest releases | Stable versus RC | 0.45.4; 1.0.0-rc.6 2026-11-20 | https://orm.drizzle.team/docs/latest-releases |

## Version caveats

- SQLAlchemy `Session` is not thread-safe; `AsyncSession` is one per task.
  `expire_on_commit` defaults to true.
- Prisma 7 and 8 differ in package and query shape; do not mix examples.
- Drizzle 0.45 and 1.0 RC differ in relations API.
- TypeORM 1.x differs from 0.3.x.
