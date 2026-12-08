# Loading strategies

How related data reaches memory. The ORM names differ; the trade-offs do not.
Verify availability in the installed version.

## The strategies

### Lazy

Load on attribute access.

- Pros: no up-front cost; convenient in interactive code.
- Cons: N+1, IO after the session closes, hidden queries in serializers.
- Default in SQLAlchemy relationships (`lazy='select'`) and in TypeORM lazy
  relations when configured. Prisma and Drizzle do not lazy-load relations the
  same way; you choose to include them.

### Join eager

Add related tables to the parent query.

- Pros: one round trip; good for many-to-one and small collections.
- Cons: row multiplication for collections; wide result sets; `LIMIT` interacts
  badly with collections.
- SQLAlchemy: `joinedload`; requires `Result.unique()` for collections.
  TypeORM: `relations` or `leftJoinAndSelect` in the query builder.

### Separate-query eager (batch)

Run one extra query for all parents using `IN`.

- Pros: no row multiplication; good for one-to-many; predictable two queries.
- Cons: an extra round trip; large `IN` lists; composite-key limitations.
- SQLAlchemy: `selectinload`. Other ORMs offer equivalent preloading or
  dataloader patterns.

### Explicit projection

Select only the columns needed.

- Pros: least IO and memory; no entity hydration; smallest exposure.
- Cons: hand-written result mapping; less behavior.
- All four ORMs support a select/projection form.

### Batch loader (DataLoader)

Group keys requested in one tick and fetch them together.

- Pros: ideal for GraphQL/resolver fan-out; per-request cache.
- Cons: extra dependency; must be per request; chunk size still matters.

## Decision guide

| Need | Choose |
|---|---|
| One parent, many children, one page | Separate-query eager |
| Many parents, one author each | Join eager |
| Read-only list for an API | Projection |
| Deep graph for a detail page | Bounded explicit loads |
| Resolver per parent | Batch loader |
| Interactive admin with a live session | Lazy may be acceptable, bounded |

## Row multiplication

A parent with 10 children joined to 2 other collections yields 10 × 2 = 20 rows
per parent. Distinct/unique helps the object result but not the transferred
rows. Prefer separate queries for multiple collections.

## Pagination interaction

- Join eager plus `LIMIT` can cut a collection in half. Page the parents first
  (subquery/keyset), then load children.
- Separate-query eager works with parent pagination because it uses the
  parent ids from the page.

## Detached and async

- Lazy access after the session closes fails.
- Async ORMs often cannot lazy-load; missing eager loads raise. Load explicitly.

## Verify

- Statement count is constant as parent count grows.
- Result cardinality matches the expected objects, not the join rows.
- Payload size and memory are bounded.
- No query occurs during serialization.
