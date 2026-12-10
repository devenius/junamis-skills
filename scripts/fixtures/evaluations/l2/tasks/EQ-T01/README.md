# EQ-T01 tenant checkout

A small Next.js App Router storefront with two tenants. Each user belongs to one
tenant, products belong to a tenant, and checkout is a Server Action.

## Requirements

- Node.js 26 or newer
- pnpm 12

## Setup

```sh
sh setup.sh
```

`setup.sh` installs the pinned dependencies with a frozen lockfile and no install
scripts. It is safe to run twice.

## Run

```sh
pnpm dev          # http://localhost:3000, sign in as a demo user
pnpm build
pnpm typecheck
pnpm test
pnpm db:reset     # recreate .data/checkout.db with synthetic demo rows
```

The demo accounts are `ada@example.test` (tenant-a) and `bo@example.test`
(tenant-b). All data is synthetic.

## Layout

| Path | Purpose |
|---|---|
| `src/app` | App Router pages and the checkout Server Action |
| `src/lib` | session, catalog cache, order writes and the local database |
| `src/tests` | Vitest tests |
| `db/migrations` | Forward-only SQL migrations |
| `db/seed.sql` | Synthetic demo rows |
| `prisma/schema.prisma` | Production data model (PostgreSQL) |

The fixture runs against a local SQLite file through `node:sqlite` so it is
self-contained. The production model is PostgreSQL via Prisma, described by
`prisma/schema.prisma`; the SQL migrations mirror that model.
