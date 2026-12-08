# Pagination, projections and raw SQL

## Pagination

### Offset (`take`/`skip`)

```ts
const [items, total] = await repo.findAndCount({
  where: { tenantId },
  order: { createdAt: "DESC", id: "DESC" },
  take: 20,
  skip: page * 20,
})
```

- Simple and supports a total count.
- Cost grows with depth: the database still walks `offset + limit` rows.
- Unstable if the order is not unique or rows change between pages.
- With joins, verify the generated SQL: `take`/`skip` are pagination-aware, `limit`/`offset` are not.
- `findAndCount` runs two queries.

### Keyset (seek)

```ts
const items = await repo
  .createQueryBuilder("post")
  .where("post.tenantId = :tenantId", { tenantId })
  .andWhere("(post.createdAt, post.id) < (:createdAt, :id)", { createdAt, id })
  .orderBy("post.createdAt", "DESC")
  .addOrderBy("post.id", "DESC")
  .take(20)
  .getMany()
```

- Constant cost at depth, stable under inserts when the sort key is unique.
- Requires a matching composite index and an opaque cursor.
- No cheap total count; return `hasMore` instead.
- Row-value comparison syntax is dialect-specific; use the equivalent `OR` form where unsupported.

Choose offset for small/admin lists, keyset for feeds and large tables.

## Projections

- Find options: `select: { id: true, title: true }`.
- QueryBuilder: `.select(["post.id", "post.title"])`.
- Aggregate: `.select("COUNT(comment.id)", "commentCount").getRawOne()`.
- Avoid hydrating full entities for read-only lists; select the columns the response needs.

Raw rows bypass entity transformation: aliases can collide, bigint/numeric may be strings, dates may be driver-specific objects. Define a row type and map it explicitly instead of casting to an entity.

```ts
type PostRow = { id: string; title: string; commentCount: string }
const rows = await qb.getRawMany<PostRow>()
```

## Parameterized raw SQL

```ts
// QueryBuilder
await repo
  .createQueryBuilder("user")
  .where("user.email = :email", { email })
  .getOne()

// DataSource / QueryRunner, driver placeholders
await dataSource.query("SELECT * FROM users WHERE email = $1", [email])

// Named parameters through QueryBuilder are the portable choice
```

Rules:

- Never concatenate user input into SQL.
- Placeholder syntax is driver-specific: Postgres uses `$1`, MySQL/SQLite use `?`. Check the driver.
- Identifiers (table/column names) cannot be bound; validate against an allow-list.
- `ORDER BY` direction and column are a common injection point; map input to fixed expressions.
- Expansion `IN (:...ids)` is safe with an array parameter.
- Log SQL without sensitive parameter values.

## Streaming and large results

```ts
const stream = await repo
  .createQueryBuilder("user")
  .where("user.tenantId = :tenantId", { tenantId })
  .stream()
```

`stream()` returns raw rows and requires manual entity transformation. For exports, prefer keyset batching with projections over loading everything into memory. Always destroy/release the stream and its connection.

## Caching

TypeORM's query result cache is keyed by SQL and parameters. It is invalidated by TTL or explicit clearing, not by writes to the underlying tables. Treat it as a risk: stale reads after writes are easy. Use an application cache with explicit invalidation for real caching needs.

## Query checklist

- [ ] Unique, indexed order for pagination.
- [ ] Projection limited to needed columns.
- [ ] Parameters, never interpolation.
- [ ] Bounded result set.
- [ ] Tenant/owner predicate present.
- [ ] Generated SQL inspected.
- [ ] `EXPLAIN` at representative volume.
- [ ] Raw-row types mapped deliberately.
