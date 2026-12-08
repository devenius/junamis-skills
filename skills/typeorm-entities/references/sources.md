# Sources

Checked **2026-12-08**. Re-check versions before making a version-specific claim.

## Version anchors

| Fact | Value | Evidence |
|---|---|---|
| TypeORM npm `latest` | **1.1.4**, 2026-12-03 | <https://www.npmjs.com/package/typeorm> |
| TypeORM 1.0 release | **1.0.0**, 2026-05-19 | <https://github.com/typeorm/typeorm/releases> |
| Legacy line | **0.3.31** | <https://www.npmjs.com/package/typeorm> |
| Minimum Node.js (TypeORM 1.x) | **20** (ES2023) | <https://typeorm.io/docs/releases/1.0/upgrading-from-0.3> |

The authoring Node.js is 26.14.0, which is not evidence of the target project's runtime. TypeScript is not pinned by the checked sources; read the project's `typescript` version and `tsconfig` (`experimentalDecorators`, `emitDecoratorMetadata`, `strictPropertyInitialization`).

## Official documentation

| Page | URL | Used for |
|---|---|---|
| Entities | <https://typeorm.io/docs/entity/entities> | Columns, primary keys, special columns, inheritance, tree entities |
| Embedded entities | <https://typeorm.io/docs/entity/embedded-entities> | `@Column(() => Embeddable)`, flattened columns |
| Relations | <https://typeorm.io/docs/relations/relations> | Relation options, cascade, `@JoinColumn`, `@JoinTable` |
| Eager and lazy relations | <https://typeorm.io/docs/relations/eager-and-lazy-relations> | `eager`, `lazy`, `relationLoadStrategy`, `loadEagerRelations` |
| Indexes | <https://typeorm.io/docs/indexes> | `@Index`, unique/composite/spatial, concurrent, `synchronize: false` |
| Upgrading from 0.3 to 1.0 | <https://typeorm.io/docs/releases/1.0/upgrading-from-0.3> | Removed options, changed defaults, `readonly` removal |
| Data Source options | <https://typeorm.io/docs/data-source/data-source-options> | Driver `type` values and DataSource-level options |

## Release sources

- TypeORM releases: <https://github.com/typeorm/typeorm/releases>
- Changelog: <https://github.com/typeorm/typeorm/blob/master/CHANGELOG.md>
- npm: <https://www.npmjs.com/package/typeorm>

## Caveats

- The 1.x docs are current; 0.3 docs live at <https://v0.typeorm.io>. Do not mix examples across lines.
- `@nestjs/typeorm` 10 and 11.0.0 are incompatible with TypeORM 1.x; 11.0.1+ is required.
- Database type/DDL specifics belong to `postgresql`, `mysql` and `sqlite`.
- External skill recommendations: none; `catalog/external-skills.yaml` has no TypeORM entry.
