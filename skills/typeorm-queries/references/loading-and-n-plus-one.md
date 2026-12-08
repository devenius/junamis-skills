# Relation loading and N+1

## How relations load

| Mechanism | Where declared | Behavior |
|---|---|---|
| `eager: true` | Entity | Every `find*` loads it; QueryBuilder does not unless joined |
| `lazy: true` | Entity | `Promise` resolved on access, needs a context |
| `relations` find option | Query | LEFT JOIN + select for that query |
| `leftJoinAndSelect` / `innerJoinAndSelect` | Query | Explicit join, filter and select |
| `relationLoadStrategy` | Query or DataSource | `join` (one statement) or `query` (separate statements) |
| Batched `In` | Application code | One query per relation level |

## The N+1 pattern

```ts
const posts = await postRepo.find({ take: 50 })
for (const post of posts) {
  post.comments // lazy relation -> 50 extra queries
}
```

Symptoms: query count scales with row count; latency grows when the page size or relations grow; the database sees many identical statements differing only by FK.

Detection:

- query logging (`logging: ["query"]`) or an APM trace;
- count statements per request in a test;
- look for repeated SQL with different parameters.

## Fixes in order

1. **Join** for many-to-one/one-to-one and small collections: `relations: { author: true }` or `leftJoinAndSelect`.
2. **Batch** with `In`: collect the parent IDs, fetch children in one query, group in memory.
3. **`relationLoadStrategy: "query"`** for a few nested relations: TypeORM runs one query per relation instead of one giant join.
4. **Projection/aggregate** when you only need counts or a few fields.
5. Only then consider eager loading, and only for a small, universally needed relation.

## Cartesian explosion

Joining two one-to-many relations at once produces `rowsA × rowsB` per parent. Example: 100 posts × 10 comments × 5 tags = 5000 rows for 100 posts. `getMany()` deduplicates entities but the database still produced and transferred the rows.

Mitigations:

- `relationLoadStrategy: "query"`;
- separate batched queries;
- aggregate in SQL and project;
- paginate the root entity with `take`/`skip` and inspect the SQL.

## Eager and lazy hazards

- Eager applies to every `find*`, including list endpoints and nested calls, and can recurse.
- Eager relations are skipped by QueryBuilder; mixing styles makes behavior inconsistent.
- Lazy relations fail or issue queries after the entity leaves its manager context, especially in serialization.
- `nullable: false` owning relations use INNER JOIN in TypeORM 1.x, which can drop parent rows when data violates the constraint.

## Batching example

```ts
const posts = await postRepo.find({ where: { tenantId }, take: 20 })
const authorIds = [...new Set(posts.map((p) => p.authorId))]
const authors = await authorRepo.findBy({ id: In(authorIds) })
const byId = new Map(authors.map((a) => [a.id, a]))
posts.forEach((p) => (p.author = byId.get(p.authorId)!))
```

Two queries regardless of page size. Watch the `IN` list size on very large batches and chunk if needed.

## Measuring

- Assert the statement count in an integration test.
- Record payload bytes and selected columns.
- Re-run `EXPLAIN` after reshaping.
- Compare at the same data volume; do not claim an improvement without before/after evidence.
