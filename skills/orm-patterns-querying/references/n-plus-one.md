# N+1

One query for the parents, then one per parent for a relation. It is the most
common ORM performance defect and is usually invisible in unit tests.

## Detect

1. Enable SQL logging for one request.
2. Group statements by normalized text (ignore bind values).
3. A statement repeated N times with different parameters, where N equals the
   number of parent rows, is N+1.
4. Cross-check the rows returned and the latency.

Signals:

- a loop over entities that touches a relationship;
- a serializer/template that reads `post.author.name`;
- an accessor or property that queries;
- a per-id `findUnique` inside a map;
- GraphQL resolvers that fetch per parent.

## Reproduce deterministically

Seed enough parents that the multiplication is obvious (for example 50) and
assert a statement count. A count assertion is stable in CI; a latency
assertion is not.

## Repair

| Cause | Fix |
|---|---|
| Loop accesses a lazy relation | Load the relation in the parent query (join or separate batch) |
| Serializer triggers a relation | Project the fields the response needs |
| Per-id lookup | Fetch all ids with `IN`/`ANY`, then group in memory |
| Resolver fan-out | Batch/DataLoader with a chunk limit |
| Deep nested include | Load level by level, bounded |
| Count query per row | Aggregate in one grouped query |

## Join versus separate query

- **Join** (for example SQLAlchemy `joinedload`, TypeORM `relations` join):
  one round trip, but a one-to-many multiplies rows and needs distinct/unique.
  Good for many-to-one and small collections.
- **Separate batch** (`selectinload`, a second `IN` query): two round trips,
  no row multiplication, good for collections. Watch the `IN` size and
  composite-key support.

## Verify

- Before: N+1 statements.
- After: constant statements independent of parent count.
- Result set identical, including ordering and duplicates.
- Query count assertion committed with the fix.

## Mistakes

- Adding a cache instead of fixing the shape.
- Eager-loading everything to silence the count.
- Forgetting `distinct`/`unique` after a join, changing result cardinality.
- Fixing the endpoint but not the serializer used elsewhere.
