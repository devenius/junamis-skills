# Models, keys and embedded data

## When to load this reference

Load when designing a new entity, choosing Hash or JSON, deciding a key scheme, or when nested/embedded data does not round-trip.

## Modeling checklist

For every entity, write this down before code:

```
Entity: Product
Implementation: redis-om (Python) 1.2.0 on redis-py 8.x
Storage: JSON
Key: catalog:product:{id}        # global prefix : model prefix : pk
Primary key: ULID generated on create (or business SKU)
Fields:
  id        ULID         not indexed (key)
  name      str          TEXT, sortable=false
  price     Decimal      NUMERIC, sortable=true
  tags      list[str]    TAG
  location  Point        GEO
  variants  list[Variant] embedded, not indexed
  embedding list[float]  VECTOR (dim=768, cosine)
TTL: none (catalog data); session entities use 1800s
Validation: price >= 0; name 1..200; tags <= 20
```

If you cannot fill this table, the model is not ready.

## Hash or JSON

Choose **Hash** when:

- fields are flat scalars or small strings;
- updates touch individual fields;
- documents are small and numerous;
- per-field expiry is useful (Redis 7.4+);
- memory per object matters.

Choose **JSON** when:

- the entity contains nested objects or arrays of objects;
- different records have different shapes;
- you need atomic path updates (`JSON.SET key $.a.b`);
- the index must reach nested paths;
- the document is read and written as a whole.

Pitfalls:

- A Hash stores everything as strings; your OM converts on read. A bad conversion is a model bug, not a Redis bug.
- A JSON document is a single value; concurrent whole-document read-modify-write loses updates. Prefer path updates or optimistic concurrency.
- Switching storage type for an existing key pattern requires a data migration; the old keys do not become the new type.

## Key design

- **One pattern per entity.** `prefix:entity:{id}` is easier to scan, ACL and migrate than ad-hoc keys.
- **Stable primary key.** If updating an entity regenerates the key, you get a duplicate, not an update.
- **Cluster hash tags.** Operations that touch several keys (transactions, Lua, multi-key reads) need the same slot: `entity:{tenant:42}:1`.
- **No unbounded key growth in the prefix.** A prefix shared with unrelated data makes `SCAN`-based backfills dangerous.
- **Opaque ids.** Do not encode mutable business attributes in the key; renaming becomes a move.
- **Length.** Very long keys cost memory across millions of documents.

Python's ULID default is time-sortable and collision-resistant; it is convenient but not a business key. Keep a separate unique field (SKU, email) with a TAG index if you look up by it.

## Embedded models

- Embedded objects live inside the parent document. They are not separate keys and have no independent TTL or index unless the parent path is indexed.
- Confirm the implementation supports the nesting depth you need. Some mappers flatten embedded objects into dotted Hash fields; others only support JSON.
- Indexing an embedded path means the Query Engine indexes that JSONPath or dotted field. Verify the exact path with `FT.INFO`.
- A list of embedded objects is a JSON array; filtering "any element matches" is a query concern (`redis-om-queries`), not a modeling one.
- Do not embed a large or frequently updated child. It inflates the parent write and read. Reference it by id instead.

## References versus embedding

| Need | Embed | Reference by id |
|---|---|---|
| Child always read with parent | Yes | No |
| Child updated independently | No | Yes |
| Child has its own TTL | No | Yes |
| Child is large or unbounded | No | Yes |
| Need atomic update of both | Yes (single JSON path) | Needs a transaction or Function |
| Need a join in one query | No (OM has no join) | No (resolve in app) |

The OM provides no referential integrity. Deleting a parent does not delete referenced children, and a stale reference is a normal application error to handle.

## Schema evolution

- Add fields as optional with a default; existing documents lack them.
- Rename by adding the new field, dual-reading, backfilling, then removing the old one (expand/contract in `redis-om-migrations`).
- Changing a field's index type requires a new index, not just a new class.
- Keep a model version field for JSON documents that change shape over time.

## Failure signatures

| Signature | Likely cause |
|---|---|
| Field present on save, missing on read | Not persisted (no setter/annotation) or wrong storage path |
| Nested list becomes a string | Hash storage flattened it |
| Duplicate records after update | Primary key regenerated |
| Cross-slot error | Keys in a multi-key operation lack a shared hash tag |
| Old document fails to load | New required field or changed type without a transition |
