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
| Select using Query Builder | <https://typeorm.io/docs/query-builder/select-query-builder> | Parameters, joins, take/skip, locking, raw results, streaming |
| Find Options | <https://typeorm.io/find-options> | `where`, `relations`, `select`, pagination, operators |
| Eager and lazy relations | <https://typeorm.io/docs/relations/eager-and-lazy-relations> | `eager`, `lazy`, `relationLoadStrategy`, `loadEagerRelations` |
| Transactions | <https://typeorm.io/docs/transactions> | `transaction()`, isolation, QueryRunner |
| Query Runner | <https://typeorm.io/docs/query-runner> | QueryRunner lifecycle |
| Data Source API | <https://typeorm.io/docs/data-source/data-source-api> | `transaction`, `query`, manager |
| Relations | <https://typeorm.io/docs/relations/relations> | Relation options and join behavior |
| Upgrading from 0.3 to 1.0 | <https://typeorm.io/docs/releases/1.0/upgrading-from-0.3> | Removed APIs, `invalidWhereValuesBehavior`, lock-mode changes |

## Release sources

- TypeORM releases: <https://github.com/typeorm/typeorm/releases>
- Changelog: <https://github.com/typeorm/typeorm/blob/master/CHANGELOG.md>
- npm: <https://www.npmjs.com/package/typeorm>

## Caveats

- 1.x docs are current; 0.3 docs live at <https://v0.typeorm.io>. Do not mix examples.
- Lock modes, placeholder syntax and `EXPLAIN` are database-specific; defer to `postgresql`, `mysql`, `sqlite` and `database`.
- External skill recommendations: none; `catalog/external-skills.yaml` has no TypeORM entry.
