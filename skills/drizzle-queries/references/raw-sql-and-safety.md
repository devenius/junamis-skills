# Raw SQL and safety

## When to load this reference

Load when the query builder cannot express an operation, when adding `sql` fragments or `db.execute`, when a dynamic identifier or sort key is involved, or when reviewing code for SQL injection and unsafe interpolation.

## The safe default

Use the `sql` tagged template. Values interpolated with `${...}` become bound parameters, never text:

```ts
import { sql } from "drizzle-orm";

const email = "a@example.com";
const rows = await db.select().from(users)
  .where(sql`lower(${users.email}) = lower(${email})`);
// emits: where lower("users"."email") = lower($1)
```

Use it for:

- a database function or operator the builder does not expose;
- an expression index/filter or a computed projection;
- a query that is clearer as SQL than as a chain of builder calls;
- `db.execute` for statements with no typed builder equivalent.

## Interpolation rules

| Fragment | Meaning | Safety |
|---|---|---|
| `${value}` | Bound parameter | Safe for values |
| `${table.column}` | Quoted column reference | Safe for known schema objects |
| `sql.identifier(name)` | Quoted identifier | Safe for dynamic names **on 0.45.2+**; still allowlist |
| `sql.as(expr, alias)` | Aliased expression | Fixed escaping in 0.45.2 |
| `sql.raw(text)` | Verbatim SQL | Unsafe with any external input |
| `sql.join(parts, sep)` | Join fragments | Safe if parts are safe |
| `sql.placeholder("name")` | Named parameter for prepared statements | Safe |
| `sql.param(value)` | Explicit parameter wrapper | Safe; use for array/JSON edge cases |

Never do:

```ts
const sort = req.query.sort; // "created_at; drop table users"
await db.select().from(orders).orderBy(sql.raw(sort)); // injection
```

Do:

```ts
const sortable = {
  createdAt: orders.createdAt,
  total: orders.total,
} as const;
const column = sortable[req.query.sort as keyof typeof sortable] ?? orders.createdAt;
await db.select().from(orders).orderBy(desc(column));
```

For a column that is not statically known, allowlist names and quote with `sql.identifier`:

```ts
const allowed = new Set(["email", "created_at"]);
if (!allowed.has(name)) throw new BadRequest("unknown column");
const identifier = sql.identifier(name);
const rows = await db.select().from(users)
  .where(sql`${identifier} = ${value}`);
```

`sql.identifier` is not a validation function. It quotes, but on versions before 0.45.2 its escaping had a CWE-89 defect; upgrade and keep the allowlist.

## Dynamic predicates

```ts
const filters = [eq(orders.tenantId, tenantId)];
if (status) filters.push(eq(orders.status, status));
if (since) filters.push(gte(orders.createdAt, since));
const rows = await db.select().from(orders).where(and(...filters));
```

- Build an array of predicates, then `and(...filters)`; do not concatenate SQL strings.
- An empty filter array is acceptable only if returning all rows is intended; otherwise require a tenant predicate.
- `.$dynamic()` is for conditionally extending a builder; it does not validate anything. Keep the tenant predicate unconditional.
- For an optional value, make the omission explicit (`if (value !== undefined)`) rather than relying on a falsy check that drops `0` or `false`.

## `sql.raw` boundaries

Legitimate uses are rare: DDL fragments, a fixed `order by nulls last` clause, or a vendor-specific syntax that cannot be parameterized. When you must:

1. Take no external input, or allowlist the exact values.
2. Quote identifiers with `sql.identifier`, not string concatenation.
3. Keep the raw fragment as a constant near the query, not assembled from request data.
4. Add a test that sends hostile input and asserts it is treated as a value or rejected.

## Typing raw results

```ts
const [{ count }] = await db
  .select({ count: sql<number>`count(*)`.mapWith(Number) })
  .from(orders);
```

- `sql<T>` sets the compile-time type; it does not convert. Use `.mapWith()` when the driver returns a string (counts, numerics, bigints).
- `db.execute(sql...)` returns a driver-specific result; on `node-postgres` it is a `QueryResult` with `.rows`, while other drivers may return arrays. Inspect the installed driver rather than assuming.
- Raw results bypass column codecs/mappers. Parse dates, decimals and JSON deliberately.
- Do not cast an `unknown` result to a domain type without runtime checks.

## Injection test

```ts
it("treats hostile input as a value", async () => {
  const hostile = "x' OR 1=1 --";
  const rows = await db.select({ id: users.id }).from(users)
    .where(eq(users.email, hostile));
  assert.deepEqual(rows, []);
});
```

Also test:

- a dynamic sort/column name is rejected unless allowlisted;
- a `like`/`ilike` pattern does not become SQL syntax (`%` and `_` are still pattern characters, not injection);
- a `sql.raw` path is unreachable from request data;
- template literals are not used to build table names.

## Review checklist

- [ ] Every external value is a bound parameter.
- [ ] Every dynamic identifier is allowlisted and quoted.
- [ ] `sql.raw` appears only with constants or closed enums.
- [ ] `sql<T>` has a converter where the driver returns text.
- [ ] Tenant/owner predicates remain unconditional.
- [ ] Logs do not print parameter values that contain secrets.
- [ ] A hostile-input test exists for the changed path.

## Sources

- Drizzle `sql` operator and placeholders, accessed 2026-12-07: https://orm.drizzle.team/docs/sql
- Drizzle dynamic query building, accessed 2026-12-07: https://orm.drizzle.team/docs/dynamic-query-building
- Drizzle release 0.45.2 (identifier/as escaping fix), published 2026-03-27: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- OWASP SQL Injection Prevention Cheat Sheet, accessed 2026-12-07: https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
- PostgreSQL lexical structure and quoting, accessed 2026-12-07: https://www.postgresql.org/docs/current/sql-syntax-lexical.html
- node-postgres query result API, accessed 2026-12-07: https://node-postgres.com/apis/result
