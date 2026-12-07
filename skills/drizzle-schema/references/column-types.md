# Dialect column types

## When to load this reference

Load when choosing a column builder, matching an existing database type, deciding precision or time semantics, or translating a schema between PostgreSQL, MySQL and SQLite. Load before writing DDL that `drizzle-kit` will generate.

## Selection rules

1. Name the semantic type first: identifier, money, instant, duration, boolean, text, JSON, binary or enum.
2. Pick the dialect's exact type and precision. "String" is not a type decision for money or time.
3. Decide whether the database or the application owns the default.
4. Check what the dialect enforces; SQLite affinity and MySQL `tinyint(1)` are not booleans by themselves.

```ts
import { pgTable, integer, numeric, text, timestamp, uuid, boolean, jsonb } from "drizzle-orm/pg-core";

export const invoices = pgTable("invoices", {
  id: uuid().primaryKey().defaultRandom(),
  number: text().notNull(),
  total: numeric({ precision: 14, scale: 2 }).notNull(), // returned as string by default
  currency: text({ enum: ["USD", "EUR", "GBP"] }).notNull(),
  issuedAt: timestamp({ withTimezone: true }).notNull(),
  metadata: jsonb().$type<{ po?: string }>(),
  paid: boolean().default(false).notNull(),
});
```

## PostgreSQL

| Builder | Database type | Notes |
|---|---|---|
| `serial()` / `bigserial()` | `serial` / `bigserial` | Legacy auto-increment; prefer identity for new tables |
| `integer().generatedAlwaysAsIdentity()` | `integer GENERATED ALWAYS AS IDENTITY` | Modern identity; cannot insert an explicit value without `OVERRIDING SYSTEM VALUE` |
| `integer()`, `bigint({ mode: "number" \| "bigint" })` | `integer`, `bigint` | `bigint` as `number` loses precision past 2^53 |
| `numeric({ precision, scale, mode })` | `numeric(p,s)` | Default mode returns string; use it for money |
| `real()`, `doublePrecision()` | `real`, `double precision` | Approximate; not for money |
| `text()`, `varchar({ length })` | `text`, `varchar(n)` | `text` has no performance penalty in Postgres |
| `boolean()` | `boolean` | Real boolean |
| `uuid()`, `.defaultRandom()` | `uuid` | `defaultRandom()` uses `gen_random_uuid()`; check extension/version |
| `timestamp({ withTimezone, precision, mode })` | `timestamp` / `timestamptz` | `mode: "date"` returns `Date`; `"string"` preserves text |
| `date({ mode })`, `time({ precision })`, `interval()` | date/time types | Choose mode deliberately |
| `json()` / `jsonb()` | `json` / `jsonb` | Prefer `jsonb` for indexing/operators; `$type<T>()` only types it |
| `pgEnum("status", [...])` | named enum type | DDL creates the type; adding/removing values has migration rules |
| `integer().array()`, `text().array()` | `integer[]`, `text[]` | Arrays are Postgres-specific |
| `bytea()` | `bytea` | Binary |
| `pgSchema("app").table(...)` | schema-qualified table | Must match `search_path` and migration config |

Generated columns: `.generatedAlwaysAs(sql\`...\`)` for stored computed columns where supported. Check the dialect and Kit output; not every expression is allowed.

## MySQL

| Builder | Database type | Notes |
|---|---|---|
| `int().autoincrement().primaryKey()` | `int AUTO_INCREMENT` | One auto-increment column per table |
| `int({ unsigned: true })`, `bigint({ mode, unsigned })` | `int unsigned`, `bigint unsigned` | Unsigned changes the range and application validation |
| `decimal({ precision, scale })` | `decimal(p,s)` | Exact; string handling in the driver matters |
| `varchar({ length })`, `text()` | `varchar(n)`, `text` | `varchar` requires a length |
| `boolean()` | `tinyint(1)` (commonly) | Check the driver's mapping; not a native boolean |
| `datetime({ fsp, mode })`, `timestamp({ fsp, mode })` | `datetime(fsp)`, `timestamp(fsp)` | `timestamp` range/time-zone behavior differs from `datetime` |
| `json()` | `json` | No `jsonb`; indexing needs generated columns |
| `mysqlEnum("role", [...])` | inline `enum(...)` | Changing values alters the column definition |
| `binary({ length })`, `varbinary({ length })` | `binary`, `varbinary` | No array type |
| `char({ length })` | `char(n)` | Fixed length |

No schema namespaces, no arrays, no native UUID type (use `char(36)`/`binary(16)`), and no `RETURNING` at the SQL level.

## SQLite

| Builder | Storage class | Notes |
|---|---|---|
| `integer({ mode: "number" \| "boolean" \| "timestamp" \| "timestamp_ms" })` | INTEGER | Mode controls JS conversion, not database enforcement |
| `text({ mode: "text" \| "json" })` | TEXT | JSON is text plus parsing; validation is yours |
| `real()` | REAL | Floating point |
| `blob({ mode: "buffer" \| "json" })` | BLOB | Binary/JSON |
| `numeric()` | NUMERIC affinity | Affinity can convert; do not rely on it for money |
| `text({ enum: ["a", "b"] })` | TEXT | TypeScript-only enum; add a CHECK constraint for enforcement |

SQLite has no native boolean, date, enum, array or JSON type. Timestamps are usually integer epoch seconds/milliseconds or ISO text. `ALTER TABLE` is limited: many changes require table rebuild, which Kit represents as create/copy/drop. Test the generated SQL before applying to a populated database.

## Defaults and generated values

| Intent | Declaration | Runs where |
|---|---|---|
| Database default | `.default(value)`, `.defaultNow()`, `.defaultRandom()` | Database, on insert |
| Application default | `.$defaultFn(() => crypto.randomUUID())` | Drizzle client, before the statement |
| Update timestamp | `.$onUpdate(() => new Date())` | Drizzle client, on update |
| Database trigger | SQL migration | Database; outside the schema unless modelled |
| Identity/serial | `.generatedAlwaysAsIdentity()`, `serial()` | Database |

`$defaultFn` does not protect inserts made by another client. If every writer must get the value, use a database default or trigger. Conversely, a database default may require a round trip to read back unless `.returning()` is used.

## Inference modifiers

```ts
import { customType } from "drizzle-orm/pg-core";

const money = customType<{ data: string; driverData: string }>({
  dataType: () => "numeric(14,2)",
});

const userId = text().$type<`user_${string}`>(); // branded compile-time type only
```

- `$type<T>()` narrows TypeScript; it does not validate or convert.
- Where a column builder accepts `enum: [...]`, it is a TypeScript union, not necessarily a database enum/check. Use `pgEnum`, `mysqlEnum` or an explicit `check(...)` when the database must enforce it.
- `customType` changes both database type and mapping; test the driver round trip.
- Nullability modifiers (`.notNull()`) affect both DDL and inferred insert/select types. A nullable column returning `null` is not a bug in Drizzle.

## Sources

- Drizzle PostgreSQL column types, accessed 2026-12-07: https://orm.drizzle.team/docs/column-types
- Drizzle MySQL column types, accessed 2026-12-07: https://orm.drizzle.team/docs/column-types#mysql
- Drizzle SQLite column types, accessed 2026-12-07: https://orm.drizzle.team/docs/column-types#sqlite
- Drizzle generated columns, accessed 2026-12-07: https://orm.drizzle.team/docs/generated-columns
- PostgreSQL 18/19 data types, accessed 2026-12-07: https://www.postgresql.org/docs/current/datatype.html
- MySQL 8.4 data types, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/data-types.html
- SQLite type affinity, accessed 2026-12-07: https://www.sqlite.org/datatype3.html
