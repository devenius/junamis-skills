# Sources

Checked **2026-12-08**. Re-check before making a version-specific claim.

## Version anchors

| Fact | Value | Evidence |
|---|---|---|
| TypeORM npm `latest` | **1.1.4**, 2026-12-03 | <https://www.npmjs.com/package/typeorm> |
| TypeORM 1.0 release | **1.0.0**, 2026-05-19 | <https://github.com/typeorm/typeorm/releases> |
| Legacy line | **0.3.31** | <https://www.npmjs.com/package/typeorm> |
| Minimum Node.js (TypeORM 1.x) | **20** (ES2023) | <https://typeorm.io/docs/releases/1.0/upgrading-from-0.3> |

The authoring Node.js is 26.14.0, not the target project's runtime. TypeScript is not pinned by these sources; read the project's version and `tsconfig`.

## Official documentation

| Page | URL | Used for |
|---|---|---|
| Migrations setup | <https://typeorm.io/docs/migrations/setup> | `migrations`, `migrationsRun`, `migrationsTableName`, `migrationsTransactionMode` |
| Migrations index | <https://typeorm.io/docs/migrations/why> | Migration model and CLI entry points |
| Query Runner API | <https://typeorm.io/docs/query-runner> | `QueryRunner.query` used inside migrations |
| Data Source options | <https://typeorm.io/docs/data-source/data-source-options> | DataSource migration options |
| Data Source API | <https://typeorm.io/docs/data-source/data-source-api> | `runMigrations`, `undoLastMigration`, `synchronize`, `destroy` |
| Transactions | <https://typeorm.io/docs/transactions> | Transaction and QueryRunner semantics |
| Indexes | <https://typeorm.io/docs/indexes> | Concurrent index option and `migrationsTransactionMode: none` |
| Upgrading from 0.3 to 1.0 | <https://typeorm.io/docs/releases/1.0/upgrading-from-0.3> | Removed APIs (`ormconfig.env`, globals), defaults |

## Release sources

- TypeORM releases: <https://github.com/typeorm/typeorm/releases>
- Changelog: <https://github.com/typeorm/typeorm/blob/master/CHANGELOG.md>
- npm: <https://www.npmjs.com/package/typeorm>

## Database sources

Dialect-specific DDL, lock and transaction behavior is researched and maintained by the first-party `postgresql`, `mysql` and `sqlite` skills and their references; this skill states only the TypeORM-facing consequences. Verify the actual server version in the project.

## Caveats

- The 1.x docs are current; 0.3 docs live at <https://v0.typeorm.io>. Do not mix CLI conventions.
- `migration:revert` reverses the `down` method, not data.
- Generated SQL is a diff and can be destructive; it is never an approved change.
- External skill recommendations: none; `catalog/external-skills.yaml` has no TypeORM entry.
