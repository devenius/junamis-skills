# Loading strategy and generated SQL

## Three ways relations get loaded

| Mechanism | Declared where | When it loads |
|---|---|---|
| `eager: true` | Entity relation | Automatically on `find*` methods only; QueryBuilder disables it unless you join explicitly. |
| `lazy: true` | Entity relation | When the returned `Promise` property is awaited; requires an active context. |
| Explicit `relations` / `leftJoinAndSelect` | Query | Only for that query. |

Eager relations are loaded with LEFT JOIN by default. In TypeORM 1.x, a `nullable: false` relation that owns its join column (`ManyToOne`, owning `OneToOne`) uses INNER JOIN, which can exclude parent rows if the data violates the constraint. `eager: true` is allowed on only one side of a relation.

## relationLoadStrategy

`relationLoadStrategy` controls how relations are fetched:

- `"join"` (default) — one SQL statement with JOINs.
- `"query"` — the root entity plus separate queries per relation.

Set it per query (`find({ relationLoadStrategy: "query" })`) or per DataSource. The `query` strategy avoids a cartesian explosion when several one-to-many relations are joined at once; the `join` strategy is usually fewer round trips for a single small relation. Verify availability in the installed version before recommending it.

`loadEagerRelations: false` suppresses automatic eager loading for one query.

## find options versus QueryBuilder

| Need | find options | QueryBuilder |
|---|---|---|
| Simple filters, relations, pagination | Yes | Yes |
| Inner join, join without select | No (v1 removed the `join` option) | Yes |
| Aggregates, grouping, subqueries, CTEs | No | Yes |
| Raw rows without entity hydration | No | `getRawMany` |
| Locking joined tables | Main table only | Yes |
| `take`/`skip` semantics with joins | Yes | Yes |

In TypeORM 1.x, `select` and `relations` use object syntax only:

```ts
await userRepository.find({
  select: { id: true, email: true },
  relations: { profile: true, posts: true },
  where: { tenantId },
  order: { id: "DESC" },
  take: 20,
  skip: 0,
})
```

## Read the SQL

```ts
const qb = repo.createQueryBuilder("user").where("user.id = :id", { id })
const [sql, params] = qb.getQueryAndParameters()
```

Or enable logging:

```ts
new DataSource({ /* ... */ logging: ["query", "error"] })
```

Count statements per request, not per repository call. `save` is at least a SELECT plus a write; cascades add more.

## N+1 reasoning

Classic N+1: load N parents, then touch a relation per parent.

```ts
const posts = await postRepo.find({ take: 50 })
for (const post of posts) console.log(await post.author) // N extra queries
```

Fixes, in order of preference:

1. Join/select the relation when the cardinality is one-to-one or many-to-one and the payload is small.
2. Batch with `In`: collect foreign keys, run one query, group in memory.
3. Use `relationLoadStrategy: "query"` for a small number of nested relations.
4. Accept eager loading only for a genuinely always-needed, small relation.

## One-to-many joins and pagination

Joining a one-to-many relation multiplies rows. `take`/`skip` are TypeORM's pagination-aware methods (they may generate a distinct subquery), unlike raw `limit`/`offset`. Always inspect the generated SQL and the returned row count: a `getMany()` may deduplicate entities while `getRawMany()` does not.

## Projections

- Find options: `select: { id: true, name: true }`.
- QueryBuilder: `.select(["user.id", "user.name"])`.
- Aggregates: `.select("COUNT(*)", "count").getRawOne()`.
- Raw rows bypass entity transformation: column aliases can collide, and database types (bigint as string, numeric as string, dates) are not converted to your TypeScript types.

## Evidence to record

- SQL before and after (redacted).
- Statement count per request.
- Row counts and cardinalities used.
- `EXPLAIN` output at representative data volume.
- Which loading strategy was chosen and why.
