# N+1 queries and when to drop to SQL

## When to load this reference

Load when a Prisma list endpoint issues one query per row, when an `include` graph returns far more data than expected, or when deciding whether to batch through the ORM or write one SQL statement.

## 1. Prove N+1

N+1 is a statement count proportional to rows, not a feeling that a page is slow.

```ts
let count = 0;
const prisma = new PrismaClient({
  log: [{ emit: "event", level: "query" }],
});
prisma.$on("query", () => { count++; });
```

Measure at page size 10 and 50. If the count grows by roughly 40, the path is N+1. Record the SQL fingerprint, not the parameters.

Common sources:

- a `for` loop calling `findUnique`/`findFirst` per parent;
- a mapper/helper that touches a relation for each item;
- the fluent API (`user.findUnique(...).posts()`), which issues a second query per chain;
- serialization that lazily loads a relation (less common in Prisma than in lazy ORMs, but possible through helpers);
- one `_count` or aggregate call per row in application code.

## 2. Fix by loading the relation once

```ts
// N+1: one query for posts, then one author query per post.
const posts = await prisma.post.findMany({ where, take: 50 });
for (const post of posts) {
  post.author = await prisma.user.findUnique({ where: { id: post.authorId } });
}

// One query (join) or two (query strategy), bounded and projected.
const posts = await prisma.post.findMany({
  where,
  orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  take: 50,
  select: {
    id: true,
    title: true,
    author: { select: { id: true, name: true } },
  },
});
```

`select`/`include` is the first fix. Check the generated SQL: a join strategy may produce one statement; a query strategy may produce two. Both are bounded by the page size, not the row count inside the page.

## 3. Batch by key (two queries)

When a join is unsuitable — different databases, a service boundary, a complex child filter, or a provider that cannot join efficiently — fetch parents, then children by key.

```ts
const posts = await prisma.post.findMany({
  where,
  take: 50,
  select: { id: true, title: true },
});

const postIds = posts.map((p) => p.id);
const comments = await prisma.comment.findMany({
  where: { postId: { in: postIds }, deletedAt: null },
  orderBy: { createdAt: "asc" },
  select: { id: true, postId: true, body: true },
});

const byPost = new Map<string, typeof comments>();
for (const comment of comments) {
  const list = byPost.get(comment.postId) ?? [];
  list.push(comment);
  byPost.set(comment.postId, list);
}
```

This is two statements regardless of page size. Watch the `in` list length; batch at a few hundred to avoid parameter limits and poor plans.

## 4. Count relations without loading them

```ts
const posts = await prisma.post.findMany({
  where,
  take: 25,
  select: {
    id: true,
    title: true,
    _count: { select: { comments: true, likes: true } },
  },
});
```

`_count` is cheaper than loading every child, but it is still work. For many parents, a grouped aggregate can be better:

```ts
const counts = await prisma.comment.groupBy({
  by: ["postId"],
  where: { postId: { in: postIds }, deletedAt: null },
  _count: { _all: true },
});
```

Measure both. A grouped aggregate plus a map is often one extra query; `_count` inside the parent query may be one statement but can complicate the plan.

## 5. DataLoader and request-scoped batching

Use a DataLoader when many independent resolvers ask for the same entity type during one request (common in GraphQL):

```ts
const userLoader = new DataLoader<string, User>(async (ids) => {
  const users = await prisma.user.findMany({
    where: { id: { in: [...ids] } },
    select: { id: true, name: true },
  });
  const byId = new Map(users.map((u) => [u.id, u]));
  return ids.map((id) => byId.get(id) ?? new Error(`Missing user ${id}`));
});
```

Rules:

- One loader per request, not a module-global cache.
- Batch within a tick; do not hold requests open indefinitely.
- Do not use a cache as the primary N+1 fix; it hides the shape and goes stale under writes.
- A loader that queries per key defeats its purpose.

## 6. Pagination and N+1 interact

An endpoint can be two queries at page size 10 and 42 at page size 50 if a relation is loaded lazily inside a mapper. Test at the maximum page size the API allows, not the default.

For cursor pagination, count the statements for the first page, a middle page and the last page. Cursor predicates should not add queries.

## 7. When one SQL statement is simpler

A raw join is reasonable when:

- the ORM would issue many queries for aggregates, window functions or complex filters;
- the result is a read model, not entities;
- the query is measured faster at representative volume;
- the index supports the join and sort.

```ts
const rows = await prisma.$queryRaw<{
  id: string;
  title: string;
  commentCount: bigint;
  lastCommentAt: Date | null;
}[]>`
  SELECT p.id, p.title,
         COUNT(c.id) AS "commentCount",
         MAX(c."createdAt") AS "lastCommentAt"
  FROM "Post" p
  LEFT JOIN "Comment" c
    ON c."postId" = p.id AND c."deletedAt" IS NULL
  WHERE p."organizationId" = ${orgId}
    AND p."deletedAt" IS NULL
  GROUP BY p.id
  ORDER BY p."createdAt" DESC, p.id DESC
  LIMIT ${limit}
`;
```

Check the plan, the parameterization and the type mapping (`COUNT` is often `bigint`). Do not hand-write a join just because it is shorter; compare statement count and latency at the same volume.

## 8. Decision table

| Situation | Preferred fix |
|---|---|
| One to-one/to-many relation per page | `select`/`include`, bounded |
| Two independent child collections | Two batched queries or a measured join |
| Aggregate counts per parent | `_count` or `groupBy` |
| GraphQL field resolvers | Request-scoped DataLoader |
| Cross-service or cross-database data | Batch by key at the boundary |
| Window functions, complex CTEs | Raw SQL/read model, with a plan |
| Only a missing index | `prisma-schema`/`database`, not a query rewrite |
| Pool wait masquerading as slow SQL | `prisma-operations` |

## 9. Verification

- [ ] Statement count is constant across page size (or grows only with bounded relation levels).
- [ ] The count is asserted in a test with a fixed fixture.
- [ ] The SQL is inspected for the expected join/aggregate.
- [ ] The index supports the join/sort; `EXPLAIN` at representative volume.
- [ ] The response payload is bounded and omits secrets.
- [ ] Error and empty-result paths are tested, not only the happy path.

## Sources

- Prisma, *Relation queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/relation-queries
- Prisma, *Aggregation, grouping and summarizing* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/aggregation-grouping-summarizing
- Prisma, *Raw queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/using-raw-sql/raw-queries
- Prisma, *Pagination* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/pagination
- GraphQL DataLoader documentation (accessed 2026-12-07): https://github.com/graphql/dataloader
- PostgreSQL 19, *Using EXPLAIN* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/using-explain.html
