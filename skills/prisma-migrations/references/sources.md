# Prisma migration sources and version gates

## When to load this reference

Load when confirming a command, artifact path, flag, provider behavior or version claim before putting it in a migration plan or a review comment. Load it before answering any question that starts with "does Prisma support..." or "which command applies...".

## Verified version state

Observed on 2026-12-07 from npm dist-tags and the official documentation:

| Package/line | State | Consequence |
|---|---|---|
| `prisma` / `@prisma/client` | `latest` is `8.0.0-rc.40`; `prev` is `7.10.1` | Prisma 8 is a release candidate, not the stable default |
| Prisma 7.x | Current stable documentation line | Config file owns CLI datasource URLs; relational clients default to driver adapters |
| Prisma 6.x | Earlier supported line | Datasource URL in `schema.prisma`; classic Rust query engine default |
| Prisma 8.x RC | Migration folders hold TypeScript/JSON operations, not `migration.sql` | Do not apply 7.x paths or editing steps to an 8.x project |

Every claim in this skill is gated on discovery:

```bash
node -p "require('prisma/package.json').version"
node -p "require('@prisma/client/package.json').version"
pnpm prisma -v
pnpm prisma migrate --help
```

`prisma -v` also reports the engine components and platform, which matter for binary targets and for distinguishing library engine from driver adapters.

## Major-line differences that change migration advice

| Concern | Prisma 6 | Prisma 7 | Prisma 8 RC |
|---|---|---|---|
| CLI datasource URL | In `schema.prisma` `datasource.url` | In `prisma.config.ts` / `prisma7.config.ts` | Verify config reference for the RC |
| `.env` loading | Prisma CLI loads it | Must import `dotenv/config` in config | Verify |
| Shadow database URL | `shadowDatabaseUrl` in datasource | `datasource.shadowDatabaseUrl` in config | Verify |
| Migration artifact | `migration.sql` per folder | `migration.sql` per folder | TypeScript/JSON operation folder (`ops.json`) |
| `db push` generate step | Ran generate unless skipped | Does not run generate | Verify |
| Driver adapters | Preview/optional | Default for relational datasources | Verify |
| Concurrent index support | Not generated; manual and version-sensitive | Improved in the 7.4 line; still verify per provider | Verify |

Do not migrate a 6.x project's command advice to 7.x without re-checking the config location and adapter behavior. Do not present 8 RC guidance as stable.

## Official documentation index

Migration and deployment:

- Development and production: https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production
- Baselining: https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/baselining
- Customizing migrations: https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/customizing-migrations
- Patching and hotfixing: https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/patching-and-hotfixing
- Shadow database: https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/shadow-database
- Migration histories: https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/migration-histories
- Prototyping with `db push`: https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/prototyping-your-schema
- Seeding: https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding
- Deploying database changes: https://www.prisma.io/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate

Reference:

- CLI reference: https://www.prisma.io/docs/orm/v7/reference/prisma-cli-reference
- Config reference: https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- Error reference: https://www.prisma.io/docs/orm/v7/reference/error-reference
- Database features: https://www.prisma.io/docs/orm/v7/reference/database-features
- Releases: https://github.com/prisma/prisma/releases

Engine and provider behavior (load only when the plan depends on it):

- PostgreSQL 19 `ALTER TABLE`: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19 `CREATE INDEX`: https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 19 explicit locking: https://www.postgresql.org/docs/19/explicit-locking.html
- MySQL 8.4 online DDL: https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html
- SQLite `ALTER TABLE`: https://www.sqlite.org/lang_altertable.html

## How to verify a claim

1. **Version.** Read the installed majors, not the website banner. If the project is on 6.x, use the v6 docs path or the version selector.
2. **Command.** Run `prisma <command> --help`. Flag names and accepted values change across majors.
3. **Config.** Check whether the project has `prisma.config.ts`. If yes, datasource URLs are probably there; if no, check `schema.prisma`.
4. **Artifact.** List a recent migration folder. A `migration.sql` confirms the 6/7 shape; TypeScript/JSON files confirm the 8 RC shape.
5. **Provider.** Read the engine version and test the statement on a copy. A provider may reject DDL that the generic docs allow.
6. **Record the date.** Put the access date next to any claim copied into a plan.

## Known ambiguity: transaction wrapping

Prisma's transaction behavior around a migration script depends on provider and version, and the documentation has historically been ambiguous. PostgreSQL rejects `CREATE INDEX CONCURRENTLY` inside a transaction block; Prisma's engine support for it changed in the 7.4 line. Do not assert "Prisma always wraps migrations in a transaction" or "Prisma never does". Instead:

- keep concurrent index statements in their own migration;
- do not add explicit `BEGIN`/`COMMIT`;
- rehearse with the exact CLI version and provider;
- confirm that the statement succeeds outside any wrapper the deployment runner adds.

## Source hygiene

- Do not cite a blog post for a lock mode or a command flag; use the official reference or a measured test.
- Do not invent provider-specific defaults such as `max_connections` or shadow database quotas.
- Do not claim a migration is online because it is transactional, or safe because it is generated.
- Mark RC and preview behavior explicitly and keep a first-party fallback for the stable line.

## Sources

- Prisma, *Development and production* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production
- Prisma, *Prisma CLI reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-cli-reference
- Prisma, *Prisma Config reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- Prisma releases, accessed 2026-12-07: https://github.com/prisma/prisma/releases
- PostgreSQL 19, *ALTER TABLE* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
