# Index design

Load this when choosing an index type, ordering fields, or deciding whether an index earns its cost.

## Index types

| Type | Use | Cost / limit |
|---|---|---|
| Single-field | Simple predicates | One per field; often superseded by a compound prefix. |
| Compound | Multi-field filter + sort | Order matters; one is usually better than several single-field ones. |
| Multikey (array field) | Match array elements | One entry per element; a compound index can have at most one array field. |
| Unique | Enforce identity | Write errors on duplicates; null/missing behavior matters. |
| Partial (`partialFilterExpression`) | Index only a hot subset | Query must include the filter to use it. |
| Sparse | Only documents with the field | Prefer partial with an explicit predicate. |
| TTL | Expire documents | Background deletion, not exact; field must be a Date. |
| Text | Full-text search | One text index per collection; limited ranking and language behavior. |
| Wildcard | Unknown/arbitrary fields | Expensive; large index; limited selectivity. |
| Hashed | Equality, sharding support | No range or sort support. |
| Collation-aware | Case/accent-insensitive equality and sort | Query must specify the same collation. |
| Hidden | Test removal without dropping | Not used by the planner. |

Every index adds write work, memory and build time. The `_id` index is implicit.

## ESR

Equality, Sort, Range, in that order.

```javascript
// find({ tenantId, status }).sort({ createdAt: -1 }).limit(50)
db.orders.createIndex({ tenantId: 1, status: 1, createdAt: -1 })
```

- Equality fields: any order among themselves, but put the most selective combination first when in doubt.
- Sort fields: must follow the same order and direction as the sort (or the exact reverse).
- Range field: last, because a range stops the index from serving later fields for sort/equality efficiently.

Counterexample: `{ createdAt: 1, tenantId: 1 }` cannot serve the query above without an in-memory sort.

## Prefix rules

An index `(a, b, c)` serves:

- `a`
- `a, b`
- `a, b, c`

It does not efficiently serve `b`, `c` or `b, c` alone. A sort on `b` alone is not served. Plan index sets around query shapes, not individual fields.

## Equality, range and sort interactions

- A range on `a` followed by equality on `b`: the index can still filter `b`, but bounds for `b` are less efficient and sort may not be served.
- A sort on a field after a range cannot be index-served in general.
- `$in` behaves like several equality bounds; it can still serve sort if placed before sort fields.

## Partial indexes

```javascript
db.orders.createIndex(
  { tenantId: 1, createdAt: -1 },
  { partialFilterExpression: { status: "open" } }
)
```

The query must include `status: "open"` (or a predicate the planner can prove implies it) to use the index. Great for "active rows are 1% of data", dangerous if the predicate is forgotten.

## Collation

```javascript
db.users.createIndex({ email: 1 }, { collation: { locale: "en", strength: 2 } })
db.users.find({ email: "A@B.com" }).collation({ locale: "en", strength: 2 })
```

If the index has a collation and the query does not specify the same one, the index is not used for that comparison. Unique indexes with a case-insensitive collation enforce case-insensitive uniqueness.

## Multikey

- Each array element gets an entry; `totalKeysExamined` can far exceed `nReturned`.
- A compound index can include at most one array field.
- Some covering and sort behavior is impossible with multikey.
- `$elemMatch` matches multiple conditions on the same element; separate predicates can match different elements.

## Cost model

When proposing an index, state:

- expected selectivity and which queries it serves;
- extra write latency per insert/update/delete;
- index size and cache pressure (`db.collection.stats().indexSizes`);
- build time on the current data volume and the impact on the primary;
- what it replaces (drop a redundant index in the same change when safe).

## Anti-patterns

- One index per field.
- Duplicate prefixes: `(a)` and `(a, b)` both kept when `(a, b)` serves `a`.
- Indexing low-cardinality fields alone (`status`, `isDeleted`).
- Wildcard indexes as a substitute for modeling.
- Sort field before equality field.
- Keeping unused indexes "just in case" without `$indexStats` evidence.
