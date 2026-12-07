# Prisma query sources and version register

## When to load this reference

Load when a query API, relation strategy, transaction option, raw-query behavior or error code depends on the installed Prisma major and database provider, or when recording what was verified for a query review.

## 1. Discovery record

```bash
node -p "require('prisma/package.json').version"
node -p "require('@prisma/client/package.json').version"
pnpm list prisma @prisma/client @prisma/adapter-pg --depth 0
rg -n "findMany|findUnique|include:|select:|relationLoadStrategy|\\$transaction|\\$queryRaw" src
npx prisma validate
```

Record the database provider and server version as well. The same Prisma API can generate different SQL and support different features on PostgreSQL, MySQL, SQLite, SQL Server, CockroachDB and MongoDB.

## 2. Query version register (observed 2026-12-07)

| Item | Verified fact | Consequence |
|---|---|---|
| `prisma` dist-tags | `latest: 8.0.0-rc.40`, `prev: 7.10.1` | 8.0 was an RC; use 7.x semantics unless adopted |
| Relation load strategy | `relationLoadStrategy` with `relationJoins` preview in v7; PostgreSQL/MySQL/CockroachDB | Do not assume `join`/`query` on every provider or version |
| `select` + `include` | Cannot be mixed at the same level | Use nested `select` inside `include` for narrowed relations |
| Transactions | Nested writes, `$transaction([])`, interactive `$transaction(fn, options)` | `maxWait` 2000 ms and `timeout` 5000 ms are documented defaults |
| Isolation | Provider-dependent; PostgreSQL default `ReadCommitted` | `Serializable` requires retry on `P2034` |
| Raw queries | Tagged templates and `Prisma.sql`; unsafe variants exist | Identifiers cannot be parameters |
| `$queryRaw` types | `BigInt`, `Decimal`, `Uint8Array`, provider-specific booleans | Map before serialization |
| `createManyAndReturn` | Version/provider-dependent | Confirm support before recommending |
| TypedSQL | Supported in v7 with config `typedSql.path` | Still needs parameter and plan review |
| `omit` | Version-dependent field exclusion | Prefer explicit `select` for auditability |
| Error codes | `P2002`, `P2003`, `P2025`, `P2028`, `P2034`, `P2029` | Map at the data-access seam |

## 3. Documentation map

| Topic | Page |
|---|---|
| CRUD | https://www.prisma.io/docs/orm/v7/prisma-client/queries/crud |
| Relation queries | https://www.prisma.io/docs/orm/v7/prisma-client/queries/relation-queries |
| Filtering and sorting | https://www.prisma.io/docs/orm/v7/prisma-client/queries/filtering-and-sorting |
| Pagination | https://www.prisma.io/docs/orm/v7/prisma-client/queries/pagination |
| Aggregation/grouping | https://www.prisma.io/docs/orm/v7/prisma-client/queries/aggregation-grouping-summarizing |
| Transactions | https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions |
| Raw queries | https://www.prisma.io/docs/orm/v7/prisma-client/using-raw-sql/raw-queries |
| TypedSQL | https://www.prisma.io/docs/orm/v7/prisma-client/using-raw-sql/typedsql |
| Error reference | https://www.prisma.io/docs/orm/v7/reference/error-reference |
| Releases | https://github.com/prisma/prisma/releases |

## 4. Claim limits

- **Statement counts are not portable across shapes.** A join strategy may be one statement on PostgreSQL and a different shape on MySQL; measure the installed provider.
- **`relationJoins` is preview in v7.** Do not present `relationLoadStrategy` as always available.
- **Isolation defaults belong to the database.** Prisma exposes levels; it does not change the provider's default silently.
- **Raw type mapping is not uniform.** Booleans, 64-bit integers and decimals differ by provider; map explicitly.
- **TypedSQL is not a security review.** Parameterization and tenant predicates still need tests.
- **No invented performance claims.** Report measured query counts, timings and plans only.
- **8.0 RC is not stable.** Its client and CLI surface differs; do not mix 8 examples into a 7 project.

## 5. Citation format

```
Prisma, *Relation queries* (v7; accessed 2026-12-07):
https://www.prisma.io/docs/orm/v7/prisma-client/queries/relation-queries
```

Use the versioned page and the access date. For a provider-specific claim, cite the database documentation as well.

## Sources

- Prisma, *CRUD* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/crud
- Prisma, *Relation queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/relation-queries
- Prisma, *Pagination* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/pagination
- Prisma, *Transactions and batch queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions
- Prisma, *Raw queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/using-raw-sql/raw-queries
- Prisma, *Error reference* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- Prisma, *Releases* (accessed 2026-12-07): https://github.com/prisma/prisma/releases
- npm registry, `prisma` dist-tags (observed 2026-12-07): https://registry.npmjs.org/-/package/prisma/dist-tags
