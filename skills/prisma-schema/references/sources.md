# Prisma schema sources and version register

## When to load this reference

Load when a schema feature, native type, index option, relation-mode behavior or generation step depends on the installed Prisma version or database provider, or when recording what was verified.

## 1. Discovery record

```bash
node -p "require('prisma/package.json').version"
node -p "require('@prisma/client/package.json').version"
npx prisma validate
npx prisma format
rg -n "generator |datasource |relationMode|previewFeatures|@db\\.|@@index|@@unique" --glob '*.prisma'
psql "$DATABASE_URL" -c '\d+ "Post"'
```

Record the database provider and server version separately. A feature that is valid on PostgreSQL may be rejected or emulated on MySQL, SQLite, SQL Server, CockroachDB or MongoDB.

## 2. Version and feature register (observed 2026-12-07)

| Item | Verified fact | Schema consequence |
|---|---|---|
| `prisma` dist-tags | `latest: 8.0.0-rc.40`, `prev: 7.10.1` | 8.0 was an RC; reason from 7.x unless adopted |
| v7 generator | `prisma-client` default; `output` required; `prisma-client-js` deprecated | Generated client lives in the repo/build output, not `node_modules` |
| v7 config | `prisma.config.ts` holds `schema`, `migrations`, `datasource.url` | The schema may omit `url`; `.env` must be loaded explicitly |
| Referential actions | Five actions; defaults depend on optionality | Always set `onDelete`/`onUpdate` for broad parent relations |
| Implicit m2m | Managed by Prisma; no referential actions | Use explicit join model when the link has payload |
| Relation mode | `foreignKeys` default for relational; `prisma` emulated | Emulation does not check parent existence on create and adds indexes manually |
| Partial indexes | `partialIndexes` preview; PostgreSQL/SQLite/SQL Server/CockroachDB | MySQL unsupported; confirm version and flag |
| PostgreSQL index types | `Hash`, `Gist`, `Gin`, `SpGist`, `Brin` via `@@index` | `ops` must match the native type |
| Full-text index | `fullTextIndex` preview for MySQL/MongoDB | Not a portable search solution |
| Multi-schema / views | Version- and provider-dependent | Verify the installed docs before modeling |
| External tables | `externalTables` experimental in v7 config | Not a substitute for a migration-owned table |

## 3. Documentation map

| Topic | Page |
|---|---|
| Schema overview | https://www.prisma.io/docs/orm/v7/prisma-schema/overview |
| Models and scalar types | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/models |
| Relations | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations |
| Referential actions | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/referential-actions |
| Relation mode | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/relation-mode |
| Indexes | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/indexes |
| Database mapping | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/database-mapping |
| Introspection | https://www.prisma.io/docs/orm/v7/prisma-schema/introspection |
| Generators | https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators |
| Config | https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference |
| Releases | https://github.com/prisma/prisma/releases |

## 4. Claim limits

- **Do not promise check, exclusion, trigger or generated-column support from PSL alone.** They need raw SQL and catalog verification.
- **Partial indexes are preview.** Version, provider and introspection behavior vary; MySQL does not support them.
- **Native types are provider-specific.** `@db.Uuid` and `@db.Timestamptz` are not portable to SQLite or SQL Server.
- **Relation emulation is weaker than foreign keys.** State the create-time gap and orphan risk explicitly.
- **`db pull` can lose hand-written intent.** Diff before accepting an introspection result.
- **No invented defaults.** Naming, ID and timestamp conventions come from the project; cite only documented Prisma behavior.

## 5. Citation format

```
Prisma, *Indexes* (v7; accessed 2026-12-07):
https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/indexes
```

Use the versioned path. If a page moves, use the docs version selector rather than an unversioned substitute without saying so.

## Sources

- Prisma, *Overview of Prisma Schema* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/overview
- Prisma, *Models* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/models
- Prisma, *Relations* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations
- Prisma, *Referential actions* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/referential-actions
- Prisma, *Relation mode* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/relation-mode
- Prisma, *Indexes* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/indexes
- Prisma, *Generators* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators
- Prisma, *Releases* (accessed 2026-12-07): https://github.com/prisma/prisma/releases
- npm registry, `prisma` dist-tags (observed 2026-12-07): https://registry.npmjs.org/-/package/prisma/dist-tags
