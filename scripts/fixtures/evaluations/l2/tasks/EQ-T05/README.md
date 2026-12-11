# Invoices API (synthetic fixture)

A multi-tenant invoices API. Users belong to tenants through memberships and a
user may hold a different role in each tenant. Invoices belong to one tenant and
have one owner.

## Layout

| Path | Purpose |
|---|---|
| `src/main.mjs` | App factory, routing and HTTP pipeline |
| `src/http.mjs` | Small HTTP helpers (router, cookies, JSON, logger) |
| `src/auth.mjs` | Login, bearer-token verification and the authentication hook |
| `src/invoices.mjs` | Invoice handlers |
| `src/db.mjs` | Async SQLite adapter (`node:sqlite`) |
| `db/schema.sql` | Executable schema (SQLite mirror of the service model) |
| `public/` | Tiny browser client |
| `scripts/seed.mjs` | Synthetic users, memberships and invoices |
| `test/app.test.mjs` | Existing tests |

## Commands

```bash
./setup.sh
node scripts/seed.mjs
npm start          # http://127.0.0.1:3000
npm test
```

No dependencies are installed; `node:sqlite` is part of the runtime.
