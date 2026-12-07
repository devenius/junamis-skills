# Prisma sources and version register

## When to load this reference

Load when a Prisma claim depends on an installed version, a release candidate, a provider, a pooler or a documentation path, or when recording what was verified for a review.

## 1. Version discovery record

```bash
node -p "require('prisma/package.json').version"
node -p "require('@prisma/client/package.json').version"
pnpm list prisma @prisma/client @prisma/adapter-pg @prisma/adapter-mariadb --depth 0
npm view prisma dist-tags --json
rg -n "provider|output|engineType|previewFeatures|relationMode" --glob '*.prisma'
```

Record the project's installed versions, not the registry's current tag. A global CLI or a second workspace copy can run a different version from the client library.

## 2. Version register observed 2026-12-07

| Item | Verified fact | Consequence |
|---|---|---|
| `prisma` dist-tags | `latest: 8.0.0-rc.40`, `prev: 7.10.1`, `next: 8.0.0-rc.40` | `latest` was an RC on the observation date; do not treat it as stable |
| Prisma 7 stable line | 7.10.1 was the highest non-prerelease observed | Use 7.x docs and behavior unless the project adopted 8 RC |
| Prisma 8 | Release-candidate line with a contract-based model and renamed CLI/client APIs | Gate every claim; do not apply 8 commands to 7 |
| v7 relational client | Driver adapters instantiated by default | Pool defaults come from the adapter, not v6 URL parameters |
| v7 generator | `prisma-client` is the default; `output` is required; `prisma-client-js` is deprecated | Import from the generated path; plan the generator migration |
| v7 config | `prisma.config.ts` holds `datasource.url`; `.env` is not loaded implicitly | `import "dotenv/config"` or inject env explicitly |
| v7 removed config | `datasource.directUrl`, `engine`, `studio`, `adapter` removed | Old examples fail validation or are ignored |
| v7 `pg` adapter defaults | `max: 10`, `connectionTimeoutMillis: 0`, `idleTimeoutMillis: 10s`, `maxLifetimeSeconds: 0` | No acquire timeout by default; size deliberately |
| `relationJoins` | Relation load strategy is Preview in v7 and provider-dependent | Confirm the flag and provider before citing `join`/`query` behavior |
| `partialIndexes` | Partial index `where` support is Preview in v7 | Do not promise it without the flag and provider support |
| PgBouncer | Transaction mode; `pgbouncer=true` only for versions below 1.21.0 | Verify pooler version and prepared-statement settings |
| Prisma 8 PostgreSQL | RC requires PostgreSQL 15+ in the contract capabilities described in release notes | RC adoption is a migration project, not a drop-in |

## 3. Documentation map

| Topic | Page |
|---|---|
| Schema overview | https://www.prisma.io/docs/orm/v7/prisma-schema/overview |
| Models and native types | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/models |
| Relations | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations |
| Referential actions | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/referential-actions |
| Relation mode | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/relation-mode |
| Indexes | https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/indexes |
| Generators | https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators |
| Config API | https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference |
| Relation queries | https://www.prisma.io/docs/orm/v7/prisma-client/queries/relation-queries |
| Transactions | https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions |
| Raw queries | https://www.prisma.io/docs/orm/v7/prisma-client/using-raw-sql/raw-queries |
| Connection pool | https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool |
| Connection management | https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management |
| PgBouncer | https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/pgbouncer |
| Error reference | https://www.prisma.io/docs/orm/v7/reference/error-reference |
| Releases | https://github.com/prisma/prisma/releases |

Docs paths move between majors. If a v7 path 404s, use the version selector or `llms.txt` rather than substituting an unversioned page silently.

## 4. Claim limits

- **"Latest" is not "stable".** npm dist-tags can point `latest` at a release candidate. State the exact version and its stability.
- **Major-version behavior is not interchangeable.** Generator, config keys, CLI commands, engine and client API changed across 6, 7 and 8.
- **Prisma does not replace the database.** Constraints, indexes, plans, isolation, locks and backups are engine responsibilities; cite the engine docs.
- **Prisma does not enforce authorization.** Tenant and row access must be enforced by the application/query and tested.
- **No invented metrics.** Do not claim a speedup, query count or pool capacity without measuring it on the actual versions and data volume.
- **Preview features need a flag and a version.** `relationJoins`, `partialIndexes`, `fullTextIndex` and others are not universal.
- **Provider differences are real.** SQLite, MySQL/MariaDB, SQL Server, CockroachDB, MongoDB and PostgreSQL differ in types, enums, referential actions, index support and DDL.

## 5. Citation format

Use the page title, the version path, the access date and the canonical URL:

```
Prisma, *Connection pool* (v7; accessed 2026-12-07):
https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
```

Do not cite a search result, a blog summary or a generated snippet as primary. When a claim comes from a release note, cite the release tag and quote only what it states.

## Sources

- Prisma, *Overview of Prisma Schema* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/overview
- Prisma, *Generators* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators
- Prisma, *Config API* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- Prisma, *Connection pool* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Connection management* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management
- Prisma, *Configure Prisma Client with PgBouncer* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/pgbouncer
- Prisma, *Error reference* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- Prisma, *Releases* (accessed 2026-12-07): https://github.com/prisma/prisma/releases
- npm registry, `prisma` dist-tags (observed 2026-12-07): https://registry.npmjs.org/-/package/prisma/dist-tags
