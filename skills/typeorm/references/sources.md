# Sources

All sources were checked on **2026-12-08**. Versions move: re-check before making a version-specific claim.

## Version anchors

| Fact | Value | Evidence |
|---|---|---|
| TypeORM npm `latest` | **1.1.4**, published 2026-12-03 | <https://www.npmjs.com/package/typeorm> |
| TypeORM 1.0 release | **1.0.0**, 2026-05-19 | <https://github.com/typeorm/typeorm/releases> |
| Legacy line | **0.3.31** (0.3.x maintenance) | <https://www.npmjs.com/package/typeorm> |
| Minimum Node.js for TypeORM 1.x | **20** (ES2023 output) | <https://typeorm.io/docs/releases/1.0/upgrading-from-0.3> |
| Docs versions | 1.x at typeorm.io; 0.3.x at v0.typeorm.io | <https://typeorm.io/docs/getting-started> |

The authoring environment's Node.js (26.14.0) is not evidence of the target project's runtime. TypeScript is not pinned by the sources checked here; read the project's `typescript` version and `tsconfig` (`experimentalDecorators`, `emitDecoratorMetadata`, `strict`) during discovery.

## Official documentation

| Page | URL | Used for |
|---|---|---|
| Getting started / docs index | <https://typeorm.io/docs/getting-started> | Versioned docs entry point |
| Upgrading from 0.3 to 1.0 | <https://typeorm.io/docs/releases/1.0/upgrading-from-0.3> | Removed APIs, driver changes, behavior changes |
| Entities | <https://typeorm.io/docs/entity/entities> | Columns, primary keys, special columns, inheritance |
| Relations | <https://typeorm.io/docs/relations/relations> | Relation options, cascade, join columns/tables |
| Eager and lazy relations | <https://typeorm.io/docs/relations/eager-and-lazy-relations> | `eager`, `lazy`, `relationLoadStrategy`, `loadEagerRelations` |
| Indexes | <https://typeorm.io/docs/indexes> | `@Index`, unique/composite/spatial, concurrent indexes |
| Data Source options | <https://typeorm.io/docs/data-source/data-source-options> | Driver `type` values, `synchronize`, migrations options |
| Data Source API | <https://typeorm.io/docs/data-source/data-source-api> | `initialize`, `destroy`, `transaction`, `query`, `runMigrations` |
| Migrations setup | <https://typeorm.io/docs/migrations/setup> | `migrations`, `migrationsRun`, `migrationsTableName`, `migrationsTransactionMode` |
| Select using Query Builder | <https://typeorm.io/docs/query-builder/select-query-builder> | Parameters, joins, pagination, locking, raw results |
| Transactions | <https://typeorm.io/docs/transactions> | `transaction()`, isolation levels, QueryRunner |

## Release and changelog sources

| Source | URL |
|---|---|
| TypeORM releases | <https://github.com/typeorm/typeorm/releases> |
| TypeORM changelog | <https://github.com/typeorm/typeorm/blob/master/CHANGELOG.md> |
| npm package page | <https://www.npmjs.com/package/typeorm> |

## Caveats

- The 1.x docs describe the current API. The 0.3 docs are separate; do not mix examples.
- `@nestjs/typeorm` compatibility is version-sensitive: 10 and 11.0.0 use the removed `Connection` class and crash with TypeORM 1.x; 11.0.1+ is required.
- Database-specific behavior (DDL transactions, online DDL, `ALTER TABLE`, index builds, lock levels) is owned by the database and engine skills; this family states only what TypeORM does.
- External skill recommendations: none. `catalog/external-skills.yaml` has no TypeORM entry.
