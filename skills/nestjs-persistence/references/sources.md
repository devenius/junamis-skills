# Persistence sources and version register

## When to load this reference

Load when a persistence claim depends on an ORM, integration package, driver or engine version, or when you need the official source behind a transaction, migration or pool statement. Also load it when recording what was verified for a review.

## Discovery commands

```bash
node -p "require('@nestjs/core/package.json').version"
node -p "process.version"
node -p "require('typeorm/package.json').version" 2>/dev/null
node -p "require('@prisma/client/package.json').version" 2>/dev/null
node -p "require('drizzle-orm/package.json').version" 2>/dev/null
node -p "require('mongoose/package.json').version" 2>/dev/null
pnpm list --depth 0 | rg -i "nestjs|typeorm|prisma|drizzle|mongoose|mikro|sequelize|pg|mysql"
rg -n "synchronize|migrationsRun|forRoot|forRootAsync|forFeature|transaction\\(|\\$transaction|withTransaction|transactional\\(" src
```

Record the project's versions, not the registry's latest. The table below is a snapshot taken while authoring this skill and is not a compatibility promise.

## Version register (observed 2026-12-07)

| Package or feature | Verified fact | Consequence |
|---|---|---|
| `@nestjs/core` 12.6.3 | `engines.node` is `>= 20` | Older Node is unsupported by this major |
| NestJS 12 docs | Built-in `ConsoleLogger` JSON output, structured params and `redact`; NodeAdapter recommended from 12.3 | Deployment advice must gate on the installed major |
| `@nestjs/config` 12.1.1 | `validationSchema` accepts a Standard Schema (Zod, Valibot, ArkType); a custom `validate()` is also supported | Older Joi-only examples may not match this major |
| `@nestjs/typeorm` 12.0.3 | Peer range includes TypeORM `^0.3.0` and a `1.0.0-dev` line | Read the installed TypeORM API, not only the Nest page |
| `@nestjs/mongoose` 12.0.2 | `waitForModelInit` is available from 12.0.2 | Index readiness can fail startup instead of first request |
| `@nestjs/drizzle` 0.0.2 | Young package; `DrizzleModule.forRoot({ drizzle, connection })`, `@InjectDrizzle()`, `autoCloseConnection` default true | Verify the API before recommending it; a custom pool is valid |
| Prisma ORM 7 | Relational clients use driver adapters by default; MongoDB projects remain on Prisma ORM 6 in the Nest recipe | Pool defaults come from the adapter, not v6 URL parameters |
| Prisma 7 + `@prisma/adapter-pg` | Docs list pool max 10, acquire timeout 0, idle 10 s, connection timeout 0 | "No acquire timeout" is a real failure mode |
| TypeORM `DataSource` | `poolSize` and driver options under `extra`; `transaction()` supplies the manager that every query must use | Global manager inside the callback is a common atomicity bug |
| MikroORM `em.transactional()` | Docs document `NESTED` propagation for explicit transactions; `@Transactional()` defaults to `REQUIRED` | Do not assume one propagation model across the API |
| Sequelize 6 | `synchronize` defaults to true in the Nest integration | A production boot can alter tables |
| node-postgres current source | Pool `max` 10, idle 10 s, acquire timeout 0 | Explicit acquire and statement timeouts are required |
| Terminus 12.2.0 | `.withTimeout()`, `.cacheFor()`, `gracefulShutdownTimeoutMs`, 503 `shutting_down` | Health and shutdown claims need the installed Terminus major |
| PostgreSQL 19 | DDL lock levels and `lock_timeout` behavior documented | Migration locking is engine-specific |
| MySQL 8.4 | Metadata locks can block DDL behind open transactions | Test migration timing on the real engine |

## Claim limits

- **Pool defaults are not portable.** The same number means different things in `pg`, Prisma adapters, TypeORM `extra`, Sequelize pool options and a pooler. Cite the layer and version.
- **Migration locking is not uniform.** A migrations table is history, not a mutex. Verify whether the installed tool takes a lock and whether it runs per replica.
- **Nested transaction semantics differ.** Savepoints, propagation enums and "join the current transaction" behavior are ORM-specific. Test the actual call path.
- **Prisma 7 is a breaking change for pooling and shutdown.** Driver adapters own the pool; the old `beforeExit` integration is gone in the Nest recipe.
- **`@nestjs/drizzle` is early.** Treat its API as version-sensitive and confirm it exists in the installed release.
- **Nest documentation may describe the latest major.** A project on Nest 10 or 11 can differ in adapters, logging, config validation and package majors.

## Citation format

Use the page title, the access date and the canonical URL:

```
NestJS, *TypeORM* (accessed 2026-12-07): https://docs.nestjs.com/data/typeorm
Prisma, *Connection pool* (v7; accessed 2026-12-07):
https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
```

Do not cite a search result, a blog summary or a generated snippet as the primary source. If a page has no update date, use the access date and say so.

## Sources

- NestJS, *Databases* (accessed 2026-12-07): https://docs.nestjs.com/techniques/database
- NestJS, *TypeORM* (accessed 2026-12-07): https://docs.nestjs.com/data/typeorm
- NestJS, *Prisma* (accessed 2026-12-07): https://docs.nestjs.com/data/prisma
- NestJS, *Drizzle* (accessed 2026-12-07): https://docs.nestjs.com/data/drizzle
- NestJS, *MongoDB* (accessed 2026-12-07): https://docs.nestjs.com/data/mongodb
- NestJS, *MikroORM* (accessed 2026-12-07): https://docs.nestjs.com/data/mikroorm
- NestJS, *Sequelize* (accessed 2026-12-07): https://docs.nestjs.com/data/sequelize
- NestJS, *Configuration* (accessed 2026-12-07): https://docs.nestjs.com/techniques/configuration
- NestJS, *Lifecycle events* (accessed 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- Prisma, *Connection pool* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Transactions* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/fundamentals/transactions
- TypeORM, *Transactions* (accessed 2026-12-07): https://typeorm.io/docs/transactions
- TypeORM, *DataSource options* (accessed 2026-12-07): https://typeorm.io/docs/data-source/data-source-options
- Drizzle, *Transactions* (accessed 2026-12-07): https://orm.drizzle.team/docs/transactions
- MikroORM, *Transactions* (accessed 2026-12-07): https://mikro-orm.io/docs/transactions
- Mongoose, *Transactions* (accessed 2026-12-07): https://mongoosejs.com/docs/transactions.html
- node-postgres, *Pool* (accessed 2026-12-07): https://node-postgres.com/apis/pool
- PostgreSQL 19, *Explicit Locking* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/current/explicit-locking.html
- MySQL 8.4 Reference Manual, *Metadata Locking* (accessed 2026-12-07): https://dev.mysql.com/doc/refman/8.4/en/metadata-locking.html
