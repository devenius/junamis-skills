# Relations, inference and validation

## When to load this reference

Load when declaring relation metadata, debugging `db.query` results that are empty or duplicated, choosing between the 0.45.x relations API and the v1 RC API, or deciding where inferred TypeScript types stop and runtime validation begins.

## Relations are metadata, not constraints

A `relations()` definition tells the relational query builder how tables connect. It does not create a foreign key, and a foreign key does not automatically create relation metadata. Both must exist and agree.

The failure signature is consistent: a relation that references the wrong column produces an empty array or a wrong parent, not a database error. A relation declared on a column with no matching data silently returns nothing.

## 0.45.x relations

```ts
import { relations } from "drizzle-orm";
import { memberships, tenants, users } from "./schema";

export const tenantsRelations = relations(tenants, ({ many }) => ({
  memberships: many(memberships),
}));

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(memberships),
}));

export const membershipsRelations = relations(memberships, ({ one }) => ({
  tenant: one(tenants, {
    fields: [memberships.tenantId],
    references: [tenants.id],
  }),
  user: one(users, {
    fields: [memberships.userId],
    references: [users.id],
  }),
}));
```

Then pass the schema (which includes the relation exports) to the client:

```ts
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
export const db = drizzle({ client: pool, schema });
```

Notes for 0.45.x:

- `fields` is the local column, `references` is the target column. Reversing them is the most common mistake.
- `one` and `many` describe cardinality from the perspective of the table being declared.
- Two relations between the same pair of tables need `relationName` on both sides; otherwise the query builder cannot disambiguate.
- A relation can be declared on only one side; the inverse is convenient but not mandatory.
- Composite keys use arrays in `fields`/`references` in the same order.
- The relational builder compiles to one SQL statement (correlated subqueries/lateral joins in 0.45.x), not one query per row. A large nested payload can still be expensive; inspect the SQL, limit child rows and check indexes on the join keys.

## v1 RC relations

The 1.0 release-candidate line replaces per-table `relations()` with one `defineRelations` call:

```ts
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  tenants: {
    memberships: r.many.memberships(),
  },
  users: {
    memberships: r.many.memberships(),
  },
  memberships: {
    tenant: r.one.tenants({
      from: r.memberships.tenantId,
      to: r.tenants.id,
    }),
    user: r.one.users({
      from: r.memberships.userId,
      to: r.users.id,
    }),
  },
}));

const db = drizzle({ client: pool, relations });
```

Differences that break copied code:

| Concern | 0.45.x | 1.0 RC |
|---|---|---|
| Declaration | `relations(table, ...)` per table | `defineRelations(schema, (r) => ...)` |
| Client option | `schema` | `relations` |
| Field names | `fields` / `references` | `from` / `to` |
| Ambiguity | `relationName` | `alias` |
| Many-to-many | model the join table | `through(...)` |
| Filters | callback `(t, { eq }) => ...` | object filters (`where: { id: 1 }`) |

The v1 RC also changed optional-filter behavior: `undefined` in a relational filter throws from rc.5, and empty relation filters are skipped unless `true`/`false` is used. Do not apply those semantics to a 0.45 project, or vice versa.

## Inference

```ts
export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferInsert;
export type Membership = typeof memberships.$inferSelect;
```

- `$inferSelect` includes database defaults as present values; it is the row shape after decoding, not a JSON DTO.
- `$inferInsert` makes columns with defaults or nullability optional. It does not know whether a caller supplied a valid value.
- A relation does not appear in `$inferSelect` by default; relational query results add it structurally. Export a named result type if the shape crosses a module boundary.
- Dates, decimals and binary columns keep their driver/column mapping. Convert at the persistence boundary; do not send a `Date` or a decimal string to a client that expects another shape.
- `.$type<T>()` narrows the compile-time type without runtime validation or conversion.
- Branded IDs are useful to prevent mixing identifiers, but they are erased at runtime.

```ts
const rows = await db.query.users.findMany({
  columns: { id: true, email: true },
  with: { memberships: { columns: { tenantId: true, role: true } } },
});
// rows[0].memberships is an array; its element type is inferred from the relation
```

## Runtime validation boundary

Inferred types describe the database, not untrusted input. Place validation at the edge:

```ts
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

const newUser = createInsertSchema(users)
  .pick({ email: true })
  .extend({ email: z.string().email() });

const input = newUser.parse(await request.json()); // throws on invalid input
await db.insert(users).values(input);
```

`drizzle-zod` derives a starting schema; it does not know business rules such as tenant membership, role permissions or cross-field invariants. Add those explicitly. If the project uses Valibot, TypeBox, ArkType or Effect Schema, use its Drizzle integration rather than importing a second validator.

Validation never replaces database constraints. A race can pass two validations and violate a unique key; the database must be the final authority, and the application must translate the constraint error.

## Debugging relations

1. Confirm the client received the expected `schema`/`relations` object.
2. Print the generated relation query (`.toSQL()`, or enable logging).
3. Compare the emitted join columns with the actual foreign keys in the database.
4. Run the same join manually on two parent rows and one child row.
5. Check for duplicate rows caused by a one-to-many join; decide whether to aggregate or split the query.
6. Confirm whether the installed version supports the filter/order syntax you used.
7. Add a regression test with two parents and zero/one/many children.

## Sources

- Drizzle relations declaration, accessed 2026-12-07: https://orm.drizzle.team/docs/relations
- Drizzle relational queries, accessed 2026-12-07: https://orm.drizzle.team/docs/rqb
- Relational Queries v1 to v2 guide, accessed 2026-12-07: https://orm.drizzle.team/docs/relations-v1-v2
- Drizzle 1.0.0-rc.5 relational filter changes, published 2026-10-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5
- Drizzle `drizzle-zod` integration, accessed 2026-12-07: https://orm.drizzle.team/docs/zod
- Zod documentation, accessed 2026-12-07: https://zod.dev/
- TypeScript type inference for `$inferSelect`/`$inferInsert`, accessed 2026-12-07: https://orm.drizzle.team/docs/goodies#type-api
