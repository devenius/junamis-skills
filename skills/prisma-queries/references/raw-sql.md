# Raw SQL in Prisma

## When to load this reference

Load when Prisma's query API cannot express the SQL you need, when reviewing `$queryRaw`/`$executeRaw`, when composing dynamic SQL, or when deciding between raw SQL, TypedSQL and a database view.

## 1. When raw SQL is justified

Use it for:

- a query shape the ORM cannot express efficiently (window functions, CTEs, lateral joins, `FOR UPDATE SKIP LOCKED`);
- database features without a Prisma API (full-text search, PostGIS, exclusion constraints);
- a measured case where a hand-written join is materially better than several ORM round trips;
- administrative statements that are not part of the request path.

Do not use it to avoid learning the query API, to bypass tenant scoping, or to hide a missing index. Raw SQL still needs a plan, parameters, tests and the same authorization predicates.

## 2. The four methods

| Method | Returns | Use for |
|---|---|---|
| `$queryRaw` | Rows | `SELECT` and `RETURNING` |
| `$executeRaw` | Affected row count | `INSERT`/`UPDATE`/`DELETE` without returned rows |
| `$queryRawUnsafe` | Rows, from a raw string | Escape hatch only; parameterize |
| `$executeRawUnsafe` | Affected row count, from a raw string | Escape hatch only; parameterize |

Each call runs one statement. You cannot append `select 1; select 2;`. Prepared-statement restrictions apply: for example, PostgreSQL does not allow `ALTER` in a prepared statement, so `$executeRaw` may fail for some DDL.

## 3. Tagged templates are the default

```ts
const email = "user@example.com";
const rows = await prisma.$queryRaw<{ id: string; email: string }[]>`
  SELECT id, email FROM "User" WHERE email = ${email}
`;
```

Prisma escapes the value and chooses the provider's placeholder syntax. Do not build the template string yourself and pass it as a fake tagged template; that removes the safety.

```ts
// SAFE: the value is a parameter.
await prisma.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}`;

// UNSAFE: string interpolation becomes SQL text.
await prisma.$queryRawUnsafe(`SELECT id FROM "User" WHERE id = '${userId}'`);
```

## 4. Values versus identifiers

Tagged placeholders are for data values only. They cannot be table names, column names, sort directions or SQL keywords.

```ts
// Will not work as intended; identifiers are not parameters.
await prisma.$queryRaw`SELECT * FROM ${tableName}`;
```

For a dynamic identifier, allowlist it from trusted constants:

```ts
const SORTABLE = {
  created: Prisma.raw('"createdAt"'),
  title: Prisma.raw('"title"'),
} as const;

const orderBy = SORTABLE[sortKey] ?? SORTABLE.created;
await prisma.$queryRaw(
  Prisma.sql`SELECT id, title FROM "Post" WHERE "organizationId" = ${orgId} ORDER BY ${orderBy} DESC`,
);
```

The `Prisma.raw` fragment is safe only because it comes from a fixed map, never from request text. Document that invariant at the call site.

## 5. Composition

`Prisma.sql`, `Prisma.join` and `Prisma.empty` compose query fragments without losing parameterization.

```ts
import { Prisma } from "../generated/prisma/client";

const ids = [1, 3, 5, 10];
const filter = term
  ? Prisma.sql`AND title ILIKE ${`%${term}%`}`
  : Prisma.empty;

const rows = await prisma.$queryRaw<{ id: number; title: string }[]>`
  SELECT id, title
  FROM "Post"
  WHERE "organizationId" = ${orgId}
  ${filter}
  ORDER BY "createdAt" DESC
  LIMIT ${limit}
`;

const byIds = await prisma.$queryRaw`
  SELECT id, title FROM "Post" WHERE id IN (${Prisma.join(ids)})
`;
```

Rules:

- The static SQL text must be trusted; only values may come from users.
- Never interpolate a user-controlled fragment with ordinary template interpolation inside `Prisma.sql`.
- `Prisma.join` is for lists of values, not identifiers.
- Keep the query readable; a builder that hides parameterization is a review risk.

## 6. Unsafe methods and parameterization

If you must use `$queryRawUnsafe`, pass values as separate arguments and use the provider's placeholders:

```ts
const rows = await prisma.$queryRawUnsafe(
  'SELECT id, email FROM "User" WHERE email = $1',
  email,
);
```

On PostgreSQL use `$1`, `$2`; on MySQL use `?`. This is safe only when the SQL string is static or built from trusted identifiers. Concatenating a value remains an injection.

## 7. Type mapping

Raw results are not Prisma model instances. Prisma maps database values to JavaScript types, but the mapping is not identical across providers:

| Database value | Typical JS result |
|---|---|
| 32-bit integer | `number` |
| 64-bit integer | `bigint` |
| Decimal/numeric | `Prisma.Decimal` |
| Bytes | `Uint8Array` |
| JSON | object/value |
| Timestamp/date | `Date` |
| Boolean | provider-dependent in raw output (`true/false` vs `1/0`) |

Consequences:

- Type the result explicitly: `$queryRaw<Row[]>`.
- Convert `bigint` before JSON serialization; `JSON.stringify` throws on it.
- Convert `Decimal` deliberately; do not let it reach the transport as an object with internal fields.
- Prisma sends JavaScript integers to PostgreSQL as `INT8`; a function expecting `INT4` may need an explicit cast (`${value}::int4`).
- Raw queries perform fewer implicit casts than the ORM. Cast deliberately when a function expects a specific type.

## 8. Injection review

A raw query is a finding unless it meets all of these:

- [ ] Values are bound through tagged templates or positional parameters.
- [ ] Every identifier (table, column, sort, direction) comes from an allowlist, not request text.
- [ ] `Prisma.raw` appears only around trusted constants.
- [ ] No string concatenation of user input into SQL.
- [ ] The query carries the tenant/ownership predicate, or the caller is provably scoped.
- [ ] A hostile input test exists (quotes, `UNION`, comment markers, semicolons).
- [ ] Errors are mapped without echoing SQL or parameters to the client.

Hostile input example for a test:

```ts
const hostile = `' OR 1=1; --`;
const rows = await prisma.$queryRaw`SELECT id FROM "User" WHERE email = ${hostile}`;
// Must return zero rows, not every row, and must not error with a syntax message.
```

## 9. Raw SQL inside transactions

Raw calls can use the transaction handle:

```ts
await prisma.$transaction(async (tx) => {
  await tx.$executeRaw`UPDATE "Account" SET balance = balance - ${amount} WHERE id = ${fromId}`;
  await tx.$executeRaw`UPDATE "Account" SET balance = balance + ${amount} WHERE id = ${toId}`;
});
```

Use `tx.$queryRaw`/`tx.$executeRaw`; the global client would run outside the transaction. Raw statements still need the same lock-ordering and retry discipline as ORM statements.

## 10. TypedSQL and views

- TypedSQL generates types from `.sql` files for supported versions. It improves type safety but does not remove the need for parameter review, plans and tests.
- SQL views can expose a read model the ORM cannot model directly. In v7, views may require a config path (`views.path`) and are version-dependent; confirm support.
- Prefer a view or a database function when the same complex query is reused and can be owned by the database team. Prefer inline raw SQL when the query is one call site and needs application parameters.
- A view does not grant authorization; apply tenant filters in the calling query or in the view definition deliberately.

## 11. When not to drop to SQL

Stay with the query API when the shape is expressible and the plan is acceptable. Raw SQL costs type safety, relation loading, nested writes and portability. Drop to SQL when:

- a measured query is materially better and the index supports it;
- the operation needs a database feature with no Prisma API;
- batching through the ORM produces an unacceptable statement count;
- a database-owned view/function is the correct ownership boundary.

Do not drop to SQL merely to avoid `select`/`include` discipline or a missing index.

## Sources

- Prisma, *Raw queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/using-raw-sql/raw-queries
- Prisma, *TypedSQL* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/using-raw-sql/typedsql
- Prisma, *Transactions and batch queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions
- Prisma, *Error reference* — P2010, P2029 (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- PostgreSQL 19, *SQL Syntax* and *PREPARE* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/sql-prepare.html
- OWASP, *SQL Injection Prevention Cheat Sheet* (accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
