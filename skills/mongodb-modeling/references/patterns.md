# Patterns

Load this for recurring MongoDB document patterns: bucketing, outliers, subsets, time-series, versioning and migration.

## Bucketing

Group children into bounded documents.

- Fixed count: one bucket per 100 events, with `count` and `first`/`last` metadata.
- Time window: one bucket per hour or day per sensor.
- Size-bounded: close a bucket when it reaches a byte estimate.

Reads for "recent N" become one or two bucket reads. Updates touch one bounded document. Include a bucket key in `_id` or an indexed field so the query can target the right bucket.

## Outlier

Most parents have few children; a few have thousands. Keep the normal children embedded and move the outliers to a side collection with a flag. Query both paths, or route by the flag.

## Subset

Embed only the hot subset (recent, unread, first page) and reference the rest. The parent stays small and the common read stays single-document. The cost is two shapes and a rule for promotion between them.

## Computed

Store an aggregate next to the source (`reviewCount`, `avgRating`, `balance`) to avoid recomputing on read. You now own consistency: update in the same write, a transaction, or a change stream, and reconcile periodically.

## Time-series collections

For append-heavy timestamped measurements, a time-series collection stores data in buckets with a `timeField`, `metaField` and `granularity`. Benefits are compression and query efficiency; costs are restrictions on updates and deletes, and version-gated options. Verify the exact options for the target major before relying on them. A manual bucketing pattern is the portable fallback.

## Capped collections

Fixed-size, insertion-ordered, overwrite-oldest. Useful for bounded logs or caches that only read in order. They cannot be freely updated or deleted from, so they are wrong for anything mutable.

## TTL

A TTL index on a `Date` field lets the server remove documents after expiry (a background process, not exact). Use it for sessions, idempotency records and expiring caches. It does not archive; copy first if history matters.

## GridFS

For files larger than 16 MB, GridFS stores chunks in two collections. Use it when the file itself must live in MongoDB; otherwise object storage is usually cheaper.

## Schema versioning

- Add a `schemaVersion` field when shapes will change.
- Make changes additive: new optional fields with defaults.
- Dual-read and dual-write during rollout: old documents and old app versions must keep working.
- Migrate lazily on read/write or in batches; never assume a big-bang rewrite.

## Batched migration with resume point

```javascript
// Pseudocode: process by _id range, record the last id, make each batch idempotent.
let lastId = checkpoint._id;
while (true) {
  const batch = db.orders.find({ _id: { $gt: lastId }, schemaVersion: { $lt: 2 } })
    .sort({ _id: 1 }).limit(500).toArray();
  if (batch.length === 0) break;
  for (const doc of batch) {
    db.orders.updateOne({ _id: doc._id, schemaVersion: { $lt: 2 } }, { $set: { /* new shape */ }, $inc: { schemaVersion: 1 } });
  }
  lastId = batch[batch.length - 1]._id;
  saveCheckpoint(lastId);
}
```

- Filter on the old shape so re-runs skip done documents.
- Keep batches small enough to bound lock and cache impact.
- Handle documents that fail conversion: record them for manual review.
- Rehearse on a snapshot and time it before production.
- Keep a reverse migration or a verified backup for rollback.

## Tenancy patterns

| Pattern | Isolation | Cost |
|---|---|---|
| Tenant field in shared collections | Logical, enforced by app + index | One leak-prone filter; cheapest. |
| Collection per tenant | Stronger, easy per-tenant drop | Many collections, metadata overhead. |
| Database per tenant | Strong, per-tenant backup/restore | Operational sprawl. |

Start shared with a centralized tenant filter and tenant-scoped indexes; move to stronger isolation only with evidence (regulation, noisy neighbor, per-tenant restore).
