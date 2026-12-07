# Prisma query shapes

## When to load this reference

Load when choosing projection, relation loading, filters, ordering, pagination or aggregation for a Prisma read path, and when you need a concrete statement-count expectation rather than a general N+1 warning.

## 1. Start with the contract

For each read path, write down:

- the caller and the required fields (not "the model");
- the filter, including tenant and soft-delete predicates;
- the sort and the unique tiebreaker;
- the page size and whether a total count is required;
- the worst-case relation cardinality;
- the expected row count at launch and in a year.

The query shape follows from this. A `findMany()` with no `take`, no order and no projection is not a design.

## 2. Projection

```ts
// Broad: returns every scalar, including fields the endpoint does not need.
const posts = await prisma.post.findMany({ where: { organizationId } });

// Narrow: explicit fields and bounded relations.
const posts = await prisma.post.findMany({
  where: { organizationId, deletedAt: null },
  orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  take: 50,
  select: {
    id: true,
    title: true,
    createdAt: true,
    author: { select: { id: true, name: true } },
    _count: { select: { comments: true } },
  },
});
```

- `select` and `include` cannot be mixed at the same level. To include all scalars plus a narrowed relation, use `include: { relation: { select: ... } }`; otherwise use `select` throughout.
- Selecting a relation does not make the response safe. Check that the nested fields omit password hashes, tokens, internal flags and personal data.
- `omit` (version-dependent) can exclude fields while keeping the rest, but an explicit `select` is easier to audit.
- Large `Text`, `Json` and `Bytes` columns dominate payload size. Leave them out of list endpoints unless needed.

## 3. Relation loading

| Shape | Strategy | Statements | Risk |
|---|---|---|---|
| One to-one included | Join or separate query | 1–2 | Low |
| One to-many included | Join or separate query | 1–2 | Row/payload growth |
| Two nested to-many levels | Join or one query per table | 1–3 | Multiplicative payload |
| Fluent relation call | Separate query | 2 | Easy to hide in a helper |
| Per-row relation access in a loop | N+1 | 1 + N | Grows with page size |

```ts
// Explicit strategy; confirm provider/version support and preview flag.
const users = await prisma.user.findMany({
  relationLoadStrategy: "join",
  take: 20,
  select: {
    id: true,
    name: true,
    posts: {
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, title: true },
    },
  },
});
```

`join` typically reduces round trips but can produce a large intermediate result; `query` issues one statement per table and merges in the application. Neither is universally faster. Measure with the real data distribution and check the generated SQL.

Bound every to-many relation. An unbounded `posts: true` inside a 50-row page can return thousands of rows and serialize slowly even if the SQL is fast.

## 4. Filters

```ts
const posts = await prisma.post.findMany({
  where: {
    organizationId,
    deletedAt: null,
    status: { in: ["PUBLISHED", "SCHEDULED"] },
    OR: [
      { title: { contains: q, mode: "insensitive" } },
      { body: { contains: q, mode: "insensitive" } },
    ],
    comments: { some: { authorId: userId } },
  },
  orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  take: 25,
});
```

- `some`/`every`/`none` on to-many and `is`/`isNot` on to-one are relation filters. They can generate `EXISTS`/anti-join SQL or separate queries; inspect it.
- `every` on an empty relation is true. If "has at least one matching child" is intended, use `some`.
- `contains` with `mode: "insensitive"` is provider-dependent. On PostgreSQL it usually becomes `ILIKE`, which a B-tree index does not serve well; consider a trigram or full-text index (raw SQL) for large tables.
- `in` with thousands of values can exceed parameter limits or produce a poor plan; batch by a few hundred and merge.
- Null semantics are SQL semantics. Verify `{ field: null }`, `{ not: null }` and `{ not: { equals: null } }` in the generated SQL rather than assuming they are equivalent.
- Tenant and soft-delete predicates are not automatic. Put them in a shared query builder or repository function so they cannot be forgotten.

## 5. Pagination

### Offset

```ts
const page = await prisma.post.findMany({
  where: { organizationId, deletedAt: null },
  orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  skip: (pageNumber - 1) * pageSize,
  take: pageSize,
  select: { id: true, title: true },
});
```

Offset is simple and supports page numbers. At deep offsets the database still scans and discards rows, and concurrent inserts shift the window, causing duplicates or gaps.

### Cursor

```ts
const rows = await prisma.post.findMany({
  where: { organizationId, deletedAt: null },
  orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  take: pageSize + 1,
  ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  select: { id: true, title: true, createdAt: true },
});
const hasMore = rows.length > pageSize;
const items = hasMore ? rows.slice(0, pageSize) : rows;
```

The cursor value must belong to a unique ordering key. If the sort is `(createdAt desc, id desc)`, the cursor can be the `id` only when `id` is unique and the ORM's cursor semantics match that composite order. Otherwise use an explicit keyset predicate:

```ts
where: {
  organizationId,
  OR: [
    { createdAt: { lt: lastCreatedAt } },
    { createdAt: lastCreatedAt, id: { lt: lastId } },
  ],
},
```

Test page boundaries while inserting and deleting rows. A cursor that is "usually fine" will duplicate on ties.

## 6. Ordering determinism

- Always add a unique tiebreaker (`id`) to a non-unique sort.
- Do not expose a random sort for a paginated feed; the next page will be inconsistent.
- `nulls: "first"|"last"` support and default null ordering vary by provider; verify.
- A case-insensitive sort may not use the index used by a case-sensitive filter. Align column collation and index.
- Deep `orderBy` on a computed or related field can force a sort of a large set; check the plan.

## 7. Counts and aggregation

```ts
const [items, total] = await prisma.$transaction([
  prisma.post.findMany({ where, orderBy, take: 25, select: { id: true, title: true } }),
  prisma.post.count({ where }),
]);

const stats = await prisma.comment.groupBy({
  by: ["postId"],
  where: { postId: { in: postIds } },
  _count: { _all: true },
});
```

- A count on every page can dominate the request. Make the total optional, approximate, or cache it with an explicit staleness budget.
- `_count` inside a select is convenient but still a database operation; measure it on large relations.
- `groupBy` is useful for batched counts and avoids one query per parent. Check the generated SQL and index on the grouping key.
- `distinct` can hide a join fan-out, but it also hides a modeling problem. Prefer a shape that does not duplicate parents.

## 8. Statement-count expectations

| Endpoint | Target | Evidence |
|---|---|---|
| Detail by unique key | 1 | Query log/trace |
| List with author | 1 (join) or 2 (query) | Count at page size 10 and 50 |
| List with author and comment count | 1–2 | Check `_count` SQL |
| List with two to-many relations | 1 (join) or 3 | Bound both relations |
| Batched child lookup | 2 total | Parents + `in` query |
| Search with relation filter | 1–2 | Inspect `EXISTS`/join and plan |

If the count changes when page size changes, it is N+1. See [N+1 and dropping to SQL](n-plus-one.md).

## Sources

- Prisma, *CRUD* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/crud
- Prisma, *Relation queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/relation-queries
- Prisma, *Filtering and sorting* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/filtering-and-sorting
- Prisma, *Pagination* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/pagination
- Prisma, *Aggregation, grouping and summarizing* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/aggregation-grouping-summarizing
- PostgreSQL 19, *Using EXPLAIN* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/using-explain.html
