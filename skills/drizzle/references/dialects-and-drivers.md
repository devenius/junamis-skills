# Dialects and drivers

## When to load this reference

Load when choosing a dialect or driver, validating that an existing combination supports the design, mapping a column type across Postgres/MySQL/SQLite, or explaining why a transaction, `returning()` or pool behaves differently between runtimes.

## The two decisions are separate

**Dialect** determines SQL syntax: types, DDL, operators, upsert and `returning`. **Driver** determines transport and lifecycle: TCP socket, WebSocket, HTTP, embedded file, connection pool, and which transaction forms exist.

A correct project names both:

```ts
import { drizzle } from "drizzle-orm/node-postgres"; // driver: node-postgres
import { pgTable, text } from "drizzle-orm/pg-core";  // dialect: PostgreSQL
```

Mixing a valid driver with the wrong core is the most common dialect failure. It can pass type checking when both are loosely typed, then fail when Kit generates DDL or the driver receives an unknown column type.

## Driver capability matrix

Verify against the installed driver; capabilities change between driver majors. The table records the shape to check, not a promise for every version.

| Driver | Transport | Transactions | Prepared statements | Notes |
|---|---|---|---|---|
| `node-postgres` (`pg`) | TCP pool | `db.transaction(async (tx) => ...)`, savepoints | Yes | Pool is shared per process; close with `pool.end()` |
| `postgres-js` | TCP | Interactive + savepoints | Yes, named prepares | `postgres(url, { max })`; `sql.end()` on shutdown |
| `neon-http` | HTTP | **No interactive transactions** | Driver-dependent | Fast for single statements; use `neon-serverless` or `pg` for transactions |
| `neon-serverless` | WebSocket | Yes | Yes | Serverless-friendly interactive transactions |
| `vercel-postgres` | HTTP/pooled | Verify; typically no interactive transactions | Verify | Serverless constraints apply |
| `aws-data-api` | HTTP | **No interactive transactions** | Verify | Batch/statement APIs differ from `pg` |
| `pglite` | Embedded WASM | Yes, single connection | Yes | No network pool; serial access |
| `mysql2` | TCP pool | Yes | Yes | `returning()` is not available on MySQL |
| `planetscale-serverless` | HTTP | Verify per driver version; usually no interactive transactions | Verify | Use `batch` or a TCP `mysql2` path if a transaction is required |
| `better-sqlite3` | In-process file | Synchronous callback only | Yes | Do not use an `async` transaction callback |
| `libsql` / Turso | Local, WebSocket or HTTP | Local/WebSocket yes; HTTP remote is limited | Yes | Check the chosen client mode, not just the package name |
| `d1` | HTTP (Workers) | **No interactive transactions**; `batch` is atomic | Verify | Design idempotent statements or use Durable Objects for coordination |
| Bun SQLite | In-process | Synchronous/async variants | Yes | Check the Bun SQLite driver path used |
| `expo-sqlite` / `op-sqlite` | Mobile native | Yes, per connection | Verify | Lifecycle follows the app, not a server pool |

Rules that survive version changes:

- HTTP drivers cannot hold a session open for `BEGIN ... COMMIT`. If the invariant needs a transaction, choose a TCP/WebSocket driver or restructure into one atomic statement/batch.
- `returning()` is PostgreSQL/SQLite behavior. MySQL does not provide it; use a follow-up select with the affected key, inside the same transaction.
- A synchronous driver executes the transaction callback synchronously. An `async` callback returns a promise that the driver does not await.

## Type mapping

Write for the real dialect. Similar-looking builders do not imply portability.

| Concept | PostgreSQL (`pg-core`) | MySQL (`mysql-core`) | SQLite (`sqlite-core`) |
|---|---|---|---|
| Integer key | `integer().primaryKey().generatedAlwaysAsIdentity()` or `serial()` | `int().autoincrement().primaryKey()` | `integer().primaryKey({ autoIncrement: true })` |
| 64-bit integer | `bigint({ mode: "number" \| "bigint" })` | `bigint({ mode, unsigned })` | `integer({ mode: "number" \| "timestamp" \| "boolean" })` for 32-bit; store large values as text/blob |
| Decimal/money | `numeric({ precision, scale })`; string by default | `decimal({ precision, scale })`; verify mode | `numeric({ mode: "number" \| "bigint" })` or store minor units as integer |
| Boolean | `boolean()` | `boolean()` (often `tinyint(1)`) | `integer({ mode: "boolean" })` |
| Timestamp | `timestamp({ withTimezone: true, precision, mode: "date" \| "string" })` | `datetime({ fsp, mode })` / `timestamp({ fsp })` | `integer({ mode: "timestamp" })` or `text` with an explicit format |
| UUID | `uuid()` | `char(36)` or `binary(16)` | `text` with validation |
| JSON | `jsonb()` / `json()` | `json()` | `text({ mode: "json" })` or `blob({ mode: "json" })` |
| Enum | `pgEnum(...)` (real database type) | `mysqlEnum(...)` (inline) | No native enum; `text({ enum: [...] })` is typing only |
| Array | `text().array()`, `integer().array()` | Not supported; use a child table or JSON | Not supported; use a child table or JSON |
| Binary | `bytea()` | `binary({ length })` / `varbinary` | `blob({ mode: "buffer" })` |
| Schema namespace | `pgSchema("app").table(...)` | Database, not schema; no `pgSchema` | No schemas |

Precision warnings:

- `numeric` without a mode is returned as a string, which is correct for money and large decimal values. Switching to `number` reintroduces floating-point loss.
- A `timestamp` without time zone stores a wall-clock value. Choose `withTimezone: true` for instants and define the session time zone; a `mode` mismatch changes comparison behavior, not just display.
- SQLite type affinity accepts almost anything. A `text` column does not enforce a date, boolean or enum; constraints and application validation must.

## Connection examples

```ts
// node-postgres: one pool per process
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
export const db = drizzle({ client: pool, schema });
```

```ts
// postgres.js
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
const client = postgres(process.env.DATABASE_URL, { max: 10 });
export const db = drizzle({ client, schema });
```

```ts
// Neon HTTP: single statements; no interactive transaction
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
const db = drizzle({ client: neon(process.env.DATABASE_URL), schema });
```

```ts
// better-sqlite3: synchronous transaction callback
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
const sqlite = new Database("app.db");
const db = drizzle({ client: sqlite, schema });
db.transaction((tx) => {
  tx.insert(users).values({ email: "a@example.com" }).run();
});
```

## Choosing a combination

1. Identify the engine and provider first. A platform may offer both Postgres and MySQL, and multiple drivers.
2. Decide whether the runtime is long-lived, serverless request-scoped, edge, or embedded. This eliminates drivers before API preference.
3. Decide whether the invariant needs interactive transactions, `returning()`, streaming or prepared statements. Cross out drivers that cannot provide them.
4. Size the pool from the deployment shape: `instances × pool size + workers + migration clients + pooler reserve` must stay under the server limit.
5. Confirm Kit can introspect and generate for that dialect and provider; some managed platforms need a proxy or a specific connection mode for DDL.
6. Record the driver version and the exact capability you rely on in the change description.

## Sources

- Drizzle connection overview and driver list, accessed 2026-12-07: https://orm.drizzle.team/docs/connect-overview
- Drizzle PostgreSQL connection guide, accessed 2026-12-07: https://orm.drizzle.team/docs/get-started-postgresql
- Drizzle Neon guide (HTTP versus WebSocket transactions), accessed 2026-12-07: https://orm.drizzle.team/docs/connect-neon
- Drizzle column types reference, accessed 2026-12-07: https://orm.drizzle.team/docs/column-types
- Drizzle transactions documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/transactions
- node-postgres pool documentation, accessed 2026-12-07: https://node-postgres.com/apis/pool
- postgres.js documentation, accessed 2026-12-07: https://github.com/porsager/postgres
- Cloudflare D1 limits and batch behavior, accessed 2026-12-07: https://developers.cloudflare.com/d1/platform/limits/
