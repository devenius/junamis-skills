# TypeORM operating model

## Version lines that change advice

| Line | Status (2026-12-08) | What it means |
|---|---|---|
| 1.x | Current stable, latest 1.1.4 | `DataSource` only; global helpers and `ormconfig.env` removed; Node.js 20+; ES2023 output; `sqlite3` driver dropped in favor of `better-sqlite3`. |
| 0.3.x | Legacy line, 0.3.31 | `DataSource` exists, but deprecated globals and aliases still exist. |
| 0.2.x | Old | `createConnection`, `getRepository`, `@EntityRepository` and `getCustomRepository`. Do not apply its patterns to a 0.3/1.x project. |

Check `node_modules/typeorm/package.json` or the lockfile. Never infer the major from a snippet.

## DataSource lifecycle

A DataSource owns the driver, the connection pool, entity metadata and the migration executor.

```ts
import "reflect-metadata"
import { DataSource } from "typeorm"

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [__dirname + "/entities/**/*{.js,.ts}"],
  migrations: [__dirname + "/migrations/**/*{.js,.ts}"],
  synchronize: false,
  logging: ["error"],
})
```

- Create one instance per process (or one per database). Multiple instances mean multiple pools.
- `await dataSource.initialize()` at startup; `await dataSource.destroy()` on shutdown.
- In NestJS, `TypeOrmModule.forRoot(...)` owns initialization and shutdown. Use `@InjectDataSource()`/`@InjectRepository()` rather than constructing a second DataSource.
- Tests should build a separate DataSource against a disposable database, run migrations, and destroy it afterward.
- `isInitialized` is the 0.3+/1.x property; `isConnected` belongs to 0.2.

## Driver selection

The `type` option selects the driver; the corresponding npm package must be installed.

| Database | `type` | Driver package |
|---|---|---|
| PostgreSQL (also Aurora Postgres) | `postgres` | `pg` |
| MySQL (also Aurora MySQL) | `mysql` | `mysql2` |
| MariaDB | `mariadb` | `mysql2` (1.x supports only `mysql2` for the MySQL family) |
| SQLite | `better-sqlite3` (1.x) | `better-sqlite3` |
| SQL Server | `mssql` | `mssql` |
| MongoDB | `mongodb` | `mongodb` (driver v7+ in TypeORM 1.x) |

Do not copy a `type` value from an old tutorial. In particular, `type: "sqlite"` with the `sqlite3` package does not work on TypeORM 1.x.

## Schema ownership

| Environment | Recommended owner |
|---|---|
| Local development | `synchronize: true` is tolerable for a disposable database only |
| Shared development / staging / production | Reviewed migrations, `synchronize: false` |
| Test | Migrations against a disposable database (or an explicit schema dump) |

`migrationsRun: true` runs pending migrations at startup. It is convenient but dangerous with multiple replicas: every instance races to migrate. Prefer a single migration job before rollout, or a database lock.

## Entity, repository and manager

- Entities are registered through `entities` (classes or globs). An unregistered entity is silently unknown to the DataSource.
- `dataSource.getRepository(Entity)` returns a repository bound to the DataSource manager.
- `dataSource.manager` is the base `EntityManager`; inside `dataSource.transaction(async manager => …)` the callback manager is the transactional one.
- `repository.save(entity)` performs a SELECT by primary key, then INSERT or UPDATE. It fires subscribers and cascades. `repository.update()`/`insert()` are direct statements that skip much of that behavior.
- `repository.remove(entity)` deletes by entity; `softRemove`/`softDelete` use `@DeleteDateColumn`.

## NestJS integration

- `@nestjs/typeorm` registers the DataSource as a provider. Versions 10 and 11.0.0 reference the removed `Connection` class and crash with TypeORM 1.x; use 11.0.1 or later.
- Keep persistence logic in services/repositories, not in module wiring.
- For request-scoped transactions, create a provider that opens a transaction per request; do not rely on the global repository inside it.

## Upgrade checklist

1. Read the TypeORM 1.0 upgrade guide and run the codemod in a branch (`npx @typeorm/codemod v1 src/ --dry` first).
2. Align `typeorm`, `@nestjs/typeorm` and driver packages.
3. Replace removed globals, string-based `select`/`relations`, `findByIds`, `exist`, `printSql` and deprecated lock modes.
4. Decide `invalidWhereValuesBehavior` explicitly; 1.x throws on `null`/`undefined` where clauses by default.
5. Run migrations and the full test suite against a disposable database, then verify `schema:log` is clean.
