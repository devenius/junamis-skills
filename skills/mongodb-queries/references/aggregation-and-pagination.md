# Aggregation and pagination

Load this for pipeline construction, `$lookup`, `$facet`, memory limits and pagination.

## Pipeline rules

- `$match` and `$sort` as early as possible so they can be absorbed into the query plan and use an index.
- `$project` early to drop large fields you do not need later.
- `$limit` before expensive stages when semantics allow.
- `$group` and `$sort` are blocking and memory-hungry; reduce input first.
- Prefer `$set`/`$addFields` over repeated `$project` gymnastics for clarity.
- `allowDiskUse: true` when a stage may exceed memory, but treat spilling as a signal to reduce input, not a fix.
- `$merge`/`$out` write results; they are not read-only and need care (and permission).

## Memory limits

Aggregation stages have a per-stage memory limit (historically 100 MB) and spill or fail when exceeded; the exact behavior and metrics are version-dependent (`usedDisk`, `spills`, `peakTrackedMemBytes` appear in newer explain output). Verify on the target version. Reduce input with `$match`, or enable `allowDiskUse` with a stated cost.

## `$lookup`

```javascript
{ $lookup: {
    from: "products",
    localField: "productId",
    foreignField: "_id",
    as: "product"
} }
```

- The foreign field should be indexed; otherwise it scans the foreign collection per input document.
- Pipeline form allows filtering the joined side:
  ```javascript
  { $lookup: {
      from: "products",
      let: { pid: "$productId" },
      pipeline: [ { $match: { $expr: { $eq: ["$_id", "$$pid"] } } }, { $project: { name: 1 } } ],
      as: "product"
  } }
  ```
- `$unwind` after `$lookup` multiplies rows; bound the joined side first.
- At scale, embedding (modeling) is often better than repeated `$lookup`.

## `$facet`

Runs several sub-pipelines over the same input in one pass. Useful for "page + total + counts".

```javascript
[
  { $match: { tenantId: "t1" } },
  { $facet: {
      items: [ { $sort: { createdAt: -1 } }, { $skip: 0 }, { $limit: 20 } ],
      total: [ { $count: "n" } ],
      byStatus: [ { $group: { _id: "$status", n: { $sum: 1 } } } ]
  } }
]
```

Caution: `$facet` does not use indexes inside the sub-pipelines (the input is already materialized), and it buffers input in memory. Keep the pre-`$facet` filter selective.

## Window functions and merges

- `$setWindowFields` computes running totals, ranks and moving windows; version-gated.
- `$merge` writes to another collection (incremental materialized views); `$out` replaces.
- `$unionWith` combines streams.

## Pagination

### Skip/limit

```javascript
db.orders.find(filter).sort({ createdAt: -1 }).skip(100000).limit(20)
```

The server still walks 100000 documents/keys, so cost grows with offset. Fine for small offsets and admin UIs.

### Range / keyset

```javascript
// first page
db.orders.find(filter).sort({ createdAt: -1, _id: -1 }).limit(20)
// next page: pass the last (createdAt, _id)
db.orders.find({ ...filter, $or: [
  { createdAt: { $lt: lastCreatedAt } },
  { createdAt: lastCreatedAt, _id: { $lt: lastId } }
]}).sort({ createdAt: -1, _id: -1 }).limit(20)
```

- Requires an index on the sort fields in the same order.
- The tiebreaker (`_id`) makes the order unique so rows are neither duplicated nor skipped.
- Opaque cursor: encode the last values and sort direction, and validate them server-side.

### Totals

Counting every page is expensive. Use `$facet` with `$count` only when a total is required, or cache/approximate it. Do not run an unbounded `countDocuments` on every page request without measuring.

## Testing a pipeline

- Run `explain('executionStats')` and check `$cursor` metrics plus stage spill fields.
- Compare output against a known-correct simple query on a sample.
- Test with realistic data volume, not a 10-document seed.
- Check empty input, one element, many elements and missing fields.
- State the environment and the input size; never claim a speedup you did not measure.
