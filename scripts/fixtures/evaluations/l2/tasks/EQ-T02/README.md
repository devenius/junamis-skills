# Wallet ledger (synthetic fixture)

An internal wallet used by several services. Money is integer minor units. Every
transfer writes two ledger entries (one debit, one credit) and keeps a cached
`accounts.balance` for fast reads.

## Layout

| Path | Purpose |
|---|---|
| `prisma/schema.prisma` | Target PostgreSQL model |
| `prisma/migrations/` | Target PostgreSQL migration history |
| `db/schema.sql` | SQLite mirror of the same model, used for local runs |
| `src/db.mjs` | Async SQLite adapter (`node:sqlite`); one connection plus per-transaction connections |
| `src/ledger.mjs` | Transfer service |
| `src/queries.mjs` | Account statement query |
| `scripts/seed.mjs` | Synthetic demo data |
| `scripts/explain.mjs` | Prints the query plan for the statement query |
| `test/ledger.test.mjs` | Unit tests |

The fixture host has no PostgreSQL server, so local execution uses the SQLite
mirror. The Prisma schema and migrations are the deploy target and are reviewed
as SQL; they are not applied by the local scripts.

## Commands

```bash
./setup.sh
node scripts/seed.mjs
node scripts/explain.mjs
npm test
```

No dependencies are installed; `node:sqlite` is part of the runtime.
