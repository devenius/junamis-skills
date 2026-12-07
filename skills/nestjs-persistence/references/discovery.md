# Persistence discovery

## When to load this reference

Load before advising on any NestJS data path: when the ORM, driver, integration package, migration tool or connection topology is not already recorded. Load it again when a proposed answer depends on a repository API, migration command or pool option that may not exist in the installed version.

## 1. Detect the stack from evidence

| Evidence | Likely stack | Next question |
|---|---|---|
| `@nestjs/typeorm` + `typeorm`; `@Entity`, `@Column`, `DataSource` | TypeORM | Which DataSource and migration CLI? |
| `@nestjs/mongoose` + `mongoose`; `@Schema`, `@InjectModel` | Mongoose | Are indexes awaited before traffic? |
| `@nestjs/drizzle` or `drizzle-orm`; table functions in `schema.ts` | Drizzle | Is `DrizzleModule` or a custom pool used? |
| `@nestjs/sequelize` + `sequelize-typescript`; `@Table`, `@Column` | Sequelize | Is `synchronize` still on? |
| `@mikro-orm/nestjs`; `@Entity`, `EntityManager`, `mikro-orm.config.ts` | MikroORM | Is request context enabled? |
| `@prisma/client`; `schema.prisma`, `PrismaClient` | Prisma | Which major and driver adapter? |
| `pg`, `postgres`, `mysql2`, `better-sqlite3` used directly | Raw driver or query builder | Who owns the pool and close path? |
| `kysely`, `knex` without a Nest package | Query builder behind a provider | Are migrations run by the same library? |

Do not accept a folder named `repositories/` as proof of a repository pattern. Read the constructors and the module imports.

## 2. Discovery commands

```bash
node -p "require('@nestjs/core/package.json').version"
node -p "process.version"
pnpm list --depth 0 | rg -i "typeorm|prisma|drizzle|mongoose|mikro|sequelize|kysely|knex|pg|mysql|sqlite"
rg -n "forRoot|forRootAsync|forFeature|InjectRepository|InjectModel|InjectDataSource|InjectDrizzle|PrismaService" src test
rg -n "synchronize|migrationsRun|autoLoadEntities|manualInitialization|waitForModelInit" src
rg -n "migration:|prisma migrate|drizzle-kit|mikro-orm migration|sequelize-cli|umzug" package.json src .github 2>/dev/null
find . -maxdepth 3 -type d \( -name migrations -o -name prisma -o -name drizzle \) -not -path '*/node_modules/*'
```

Record the exact major of the integration package, the ORM and the database driver. The NestJS page and the ORM page may describe a newer major than the project runs.

## 3. Integration wiring patterns

| Integration | Registration | Injection | Lifecycle owner |
|---|---|---|---|
| TypeORM | `TypeOrmModule.forRootAsync({ useFactory })`, `forFeature([Entity])` | `@InjectRepository(Entity)` or `DataSource` | `@nestjs/typeorm` initializes and destroys the DataSource |
| Prisma | `PrismaModule` exports a `PrismaService` provider | `PrismaService` | The service calls `$connect`/`$disconnect` in Nest hooks |
| Drizzle | `DrizzleModule.forRoot({ drizzle, connection })` or `forRootAsync` | `@InjectDrizzle()` | Module closes the client when `autoCloseConnection` is true (default) |
| Mongoose | `MongooseModule.forRootAsync`, `forFeature([{ name, schema }])` | `@InjectModel(Name)` | `@nestjs/mongoose` owns the connection |
| MikroORM | `MikroOrmModule.forRoot(...)`, `forFeature([Entity])` | `EntityManager`, `@InjectRepository(Entity)` | The package creates request context and closes on shutdown |
| Sequelize | `SequelizeModule.forRoot(...)`, `forFeature([Model])` | `@InjectModel(Model)` | `@nestjs/sequelize` owns the Sequelize instance |
| Plain driver | Custom provider factory returning a pool or client | Token for the pool | Your provider must close it on `onModuleDestroy` |

Three checks after wiring:

1. **One pool per process.** Search for `new Pool`, `new PrismaClient`, `mongoose.connect`, `drizzle(` and `createConnection`. Every construction outside the root provider is a candidate duplicate.
2. **Async options are validated.** `forRootAsync` should read from `ConfigService` or a validated config object, not from ad-hoc `process.env` reads spread across modules.
3. **Tests use the same adapter and connection strategy.** A test module that invents its own client can pass while production wiring fails.

## 4. Identify the migration mechanism

| Tool | Config / files | Generate | Apply | Locking caveat |
|---|---|---|---|---|
| TypeORM | `data-source.ts`, `ormconfig.*`, `migrations/` | `typeorm migration:generate` | `typeorm migration:run` or `migrationsRun` | The migrations table records history; it does not by itself serialize two runners |
| Prisma | `prisma/schema.prisma`, `prisma/migrations/` | `prisma migrate dev` | `prisma migrate deploy` | Deploy is intended for environments; verify the installed major's locking behavior |
| Drizzle | `drizzle.config.ts`, `drizzle/` | `drizzle-kit generate` | `drizzle-kit migrate` or `migrate()` | Nest docs warn that startup migration races across instances |
| MikroORM | `mikro-orm.config.ts`, `@mikro-orm/migrations` | `mikro-orm migration:create` | `mikro-orm migration:up` | Verify schema snapshot and lock behavior for the installed major |
| Sequelize | `.sequelizerc`, `migrations/`, Umzug | `sequelize-cli migration:generate` | `sequelize-cli db:migrate` | CLI runs outside Nest DI |
| Mongoose | No built-in schema migrations | Custom script or `migrate-mongo` | Custom job | Index changes and data backfills need their own strategy |

A migration tool that reads `.env` does not use `ConfigModule`. Confirm which environment the command sees before running it against a shared database.

## 5. Questions to answer before advice

- Which package actually opens the connection, and is it created once per process?
- Does the project use a repository abstraction, active-record models, a query builder or raw SQL?
- Which writes form one invariant, and which handle do they share today?
- Are relations eager, lazy, `include`/`with`/`populate`, or loaded manually?
- Where do tenant, owner and soft-delete predicates live, and can a new method omit them?
- Is there a replica, pooler, read/write split or per-tenant database?
- Which migration command runs in CI or release, and does it run once or per replica?
- Which tests touch a real database, and how is state reset between tests?

If any answer is missing, mark it unknown rather than filling it from a framework tutorial.

## Sources

- NestJS, *Databases* (accessed 2026-12-07): https://docs.nestjs.com/techniques/database
- NestJS, *TypeORM* (accessed 2026-12-07): https://docs.nestjs.com/data/typeorm
- NestJS, *Prisma* (accessed 2026-12-07): https://docs.nestjs.com/data/prisma
- NestJS, *Drizzle* (accessed 2026-12-07): https://docs.nestjs.com/data/drizzle
- NestJS, *MongoDB* (accessed 2026-12-07): https://docs.nestjs.com/data/mongodb
- NestJS, *MikroORM* (accessed 2026-12-07): https://docs.nestjs.com/data/mikroorm
- NestJS, *Sequelize* (accessed 2026-12-07): https://docs.nestjs.com/data/sequelize
- Prisma, *Prisma Migrate* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate
- TypeORM, *Migrations* (accessed 2026-12-07): https://typeorm.io/docs/migrations/why
- Drizzle, *Migrations* (accessed 2026-12-07): https://orm.drizzle.team/docs/migrations
