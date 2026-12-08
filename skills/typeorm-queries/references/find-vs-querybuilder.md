# Find options versus QueryBuilder

## Capability matrix

| Capability | Repository find options | QueryBuilder |
|---|---|---|
| Simple `where`, operators (`In`, `IsNull`, `Between`, `Like`, `MoreThan`) | Yes | Yes |
| Nested `relations` (object) | Yes (LEFT JOIN + select) | Yes (`leftJoinAndSelect`) |
| `select` projection | Object syntax (1.x) | `select`/`addSelect` |
| `order`, `take`, `skip` | Yes | Yes |
| Inner join / join without select | No | Yes |
| Aggregates, `groupBy`, `having`, subqueries, CTEs | No | Yes |
| Insert/update/delete builders | Limited (`update`, `delete`, `insert` methods) | Yes |
| Pessimistic lock on the main entity | Yes (`lock`) | Yes (`setLock`) |
| Lock joined tables | No (QueryBuilder required) | Yes |
| Raw rows (`getRawMany`) | No | Yes |
| Streaming | No | `stream()` |

Use find options for straightforward reads and writes; switch to QueryBuilder when you need joins with filtering, aggregates, locking across joined tables, or raw projections.

## Find options

```ts
const [posts, total] = await postRepo.findAndCount({
  select: { id: true, title: true, createdAt: true },
  relations: { author: true },
  where: [
    { tenantId, status: "published" },
    { tenantId, authorId: userId },
  ],
  order: { createdAt: "DESC", id: "DESC" },
  take: 20,
  skip: 0,
})
```

- `where` accepts an array of alternatives (OR).
- Operators: `In`, `Not`, `IsNull`, `Between`, `Like`, `MoreThan`, `LessThan`, `Equal`, `Raw`.
- `withDeleted: true` includes soft-deleted rows.
- `relationLoadStrategy: "query"` loads relations in separate queries.
- `loadEagerRelations: false` suppresses eager defaults.

In TypeORM 1.x, `null`/`undefined` in `where` throw by default. Use `IsNull()`.

## QueryBuilder

```ts
const qb = postRepo
  .createQueryBuilder("post")
  .innerJoin("post.author", "author")
  .select(["post.id", "post.title"])
  .addSelect("COUNT(comment.id)", "commentCount")
  .leftJoin("post.comments", "comment")
  .where("post.tenantId = :tenantId", { tenantId })
  .andWhere("author.active = :active", { active: true })
  .groupBy("post.id")
  .orderBy("post.createdAt", "DESC")
  .take(20)

const [sql, params] = qb.getQueryAndParameters()
const rows = await qb.getRawMany()
```

- `getOne`/`getMany` return entities; `getRawOne`/`getRawMany` return raw rows; `getRawAndEntities` returns both.
- `.getQuery()`/`.getSql()` show the SQL with placeholders; `getQueryAndParameters()` also returns values.
- `.where()` overrides previous where clauses; use `.andWhere()`/`.orWhere()` to combine, and `Brackets` when mixing AND/OR.
- Expansion `IN (:...ids)` turns an array into a parameter list.
- Use unique parameter names across the whole builder.

## Generated SQL

Always inspect:

```ts
console.log(qb.getQueryAndParameters())
```

Typical differences:

- find options with `relations` emit LEFT JOINs and select every column of both entities;
- QueryBuilder emits exactly what you select;
- `take`/`skip` may add a distinct subquery with joins, while `limit`/`offset` do not;
- `getMany` deduplicates, `getRawMany` does not.

## When to drop to raw SQL

Use `dataSource.query()` or `queryRunner.query()` for vendor-specific features, bulk operations, CTEs the builder cannot express, or performance-critical SQL you have tested. Always parameterize and map rows deliberately. See `pagination-and-raw-sql.md`.

## Decision checklist

- [ ] Can find options express it without losing the needed join/filter/lock?
- [ ] Have I inspected the SQL and parameter list?
- [ ] Is the result shape (entity vs raw) what the caller needs?
- [ ] Is the ordering unique and the pagination stable?
- [ ] Are indexes available for the filters and joins?
