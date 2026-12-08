# Sources

Opened **2026-12-08**. Versions are the stable releases observed that day;
verify the installed tool line before relying on a command or behavior.

| Source | Used for | Version / date | URL |
|---|---|---|---|
| Alembic documentation, Auto Generating Migrations | What autogenerate detects and misses; candidate review; `alembic check` | 1.20.1, released 2026-10-21 | https://alembic.sqlalchemy.org/en/latest/autogenerate.html |
| Alembic documentation home | Revision scripts, branches, batch mode, offline SQL | 1.20.1 | https://alembic.sqlalchemy.org/en/latest/ |
| Alembic on PyPI | Release history | 1.20.1, 2026-10-21 | https://pypi.org/project/alembic |
| SQLAlchemy project | ORM and migration foundation | 2.1.10, 2026-12-04 | https://www.sqlalchemy.org/ |
| Prisma ORM documentation index | Migrate, push, transactions | Docs default to ORM 8 | https://www.prisma.io/docs/orm |
| Prisma release status | Stable versus RC and renamed commands | 7.10.1 stable; 8 RC | https://www.prisma.io/docs/orm/release-status |
| Drizzle ORM latest releases | Kit and ORM versions; snapshot changes | 0.45.4 stable; 1.0.0-rc.6 2026-11-20; drizzle-kit 0.31.11 | https://orm.drizzle.team/docs/latest-releases |
| TypeORM documentation | Migrations, `synchronize`, DataSource | 1.1.4, 2026-12-03 | https://typeorm.io/ |
| TypeORM releases | Breaking changes | 1.1.4, 2026-12-03 | https://github.com/typeorm/typeorm/releases |

## Version caveats

- **Alembic** docs are built from the latest branch and can show changelog
  entries newer than the latest PyPI release. Pin the installed version.
  Autogenerate cannot detect table or column renames; review every candidate.
- **Prisma** 8 is a release candidate and changed commands and package layout.
  Do not apply 8 command names to a 7 project.
- **Drizzle** 0.45 stable and 1.0 RC differ; Drizzle Kit's stable line is
  separate from the ORM's.
- **TypeORM** 1.x differs from 0.3.x; verify command names for the installed line.
- Engine-specific DDL, lock and transaction behavior belongs to the engine skill
  (`postgresql*`, `mysql*`, `sqlite*`) and to `database-migrations`, not here.
