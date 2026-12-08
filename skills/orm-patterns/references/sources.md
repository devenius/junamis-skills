# Sources

All pages were opened on **2026-12-08**. Versions are the stable releases
observed that day; a project may be on an older or newer line, so verify the
installed version before relying on a detail.

| Source | Used for | Version / date | URL |
|---|---|---|---|
| Fowler, *Patterns of Enterprise Application Architecture* catalog | Data Mapper, Active Record, Unit of Work, Identity Map, Lazy Load, Repository | Pages dated 2003; accessed 2026-12-08 | https://martinfowler.com/eaaCatalog/ |
| SQLAlchemy documentation, Session Basics | Session as identity map and unit of work; flush/commit/rollback; thread and task safety; `expire_on_commit` | 2.1.10, released 2026-12-04 | https://docs.sqlalchemy.org/en/21/orm/session_basics.html |
| SQLAlchemy documentation, Relationship Loading Techniques | Lazy default, `selectinload`, `joinedload`, `subqueryload`, `raiseload` | 2.1.10, 2026-12-04 | https://docs.sqlalchemy.org/en/21/orm/queryguide/relationships.html |
| SQLAlchemy project downloads | Release line confirmation | 2.1.10 and 2.0.59, both 2026-12-04 | https://www.sqlalchemy.org/ |
| TypeORM documentation | Data mapper and active record support; project overview | 1.1.4, released 2026-12-03 | https://typeorm.io/ |
| TypeORM releases | Version and changelog | 1.1.4, 2026-12-03 | https://github.com/typeorm/typeorm/releases |
| Prisma ORM release status | Stable versus release candidate | 7.10.1 stable; 8.0.0 release candidate | https://www.prisma.io/docs/orm/release-status |
| Prisma ORM documentation, relations and joins | `include`/`select` behavior | Docs default to ORM 8 | https://www.prisma.io/docs/orm/fundamentals/relations-and-joins |
| Prisma ORM documentation, transactions | `db.transaction` and nested transactions | Docs default to ORM 8 | https://www.prisma.io/docs/orm/fundamentals/transactions |
| Drizzle ORM documentation, relations | Relational query API | Docs cover the 1.0 line; stable series is 0.45.x | https://orm.drizzle.team/docs/relations |
| Drizzle ORM latest releases | Stable versus release candidate | 0.45.4 stable; 1.0.0-rc.6 on 2026-11-20; drizzle-kit 0.31.11 | https://orm.drizzle.team/docs/latest-releases |
| Use The Index, Luke | Index and plan background | Site copyright 2010-2026; accessed 2026-12-08 | https://use-the-index-luke.com/ |

## Version caveats

- **Prisma**: 7.x and 8 differ in package layout and query API. `@prisma/client`
  belongs to 7; 8 is a release candidate with per-database libraries. The npm
  `latest` tag has pointed at an 8 release candidate, which is not evidence of
  stability. Read the project's pinned version before applying any API.
- **Drizzle**: 0.45.x is the stable series; the 1.0 release candidate changes
  the relations API (`relations()` to `defineRelations()`) and other details.
  Drizzle Kit's stable line is separate from the ORM's.
- **TypeORM**: the 1.x line followed 0.3.x with breaking changes. Do not assume
  0.3 examples apply unchanged.
- **SQLAlchemy**: 2.1 is current and 2.0 receives maintenance releases. Most
  2.0 material still applies, but check version-gated features.
