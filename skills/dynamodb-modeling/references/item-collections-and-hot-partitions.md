# Item collections and hot partitions

## Why partitions are the unit of pain

DynamoDB hashes the partition key to a partition. Each partition is designed for about 3,000 read units and 1,000 write units per second. A table can have plenty of aggregate capacity while one key is throttled, because one key value never spans partitions. Adaptive capacity moves traffic between partitions when some are hot and others are cold, but it cannot split a single hot key.

## Detecting skew

- CloudWatch `ConsumedReadCapacityUnits` and `ConsumedWriteCapacityUnits` per table and per index.
- `ThrottledRequests`, `ReadThrottleEvents`, `WriteThrottleEvents`, with the `ThrottlingReason` from the error naming the resource and limit.
- CloudWatch Contributor Insights for the top partition keys.
- Application-side counts per key for a sample window.
- Item-collection size (`ReturnItemCollectionMetrics=SIZE`) when an LSI exists.

## Common hot-key causes

- **Low-cardinality key**: status, region, day, a single tenant, a global settings row.
- **Celebrity or viral item**: one product or user receives most traffic.
- **Monotonic key**: a timestamp or sequence puts all new writes at one end.
- **Unbounded collection**: every child of a parent shares the parent's partition.
- **Skewed sort key**: a query that always starts at the beginning of a huge partition.

## Remedies

| Remedy | When | Cost |
|---|---|---|
| Raise cardinality (composite key with a unique id) | A natural unique value exists | Migration of existing items |
| Write sharding (suffix `#0..#N`) | Write-heavy aggregate with no unique key | Reads must fan out and merge |
| Split the item collection | Unbounded children | More items and queries |
| Move the pattern to a sparse GSI | Rare or state-based query | Index write cost |
| Cache the hot read | Read-mostly celebrity item | Staleness and cache invalidation |

Sharding changes the read path: either query all shards and merge, or maintain a sharded counter and aggregate. Document the shard count and the merge logic.

## Item collections

- All items with one partition key, including LSI entries, are one collection.
- With an LSI, the collection is capped at 10 GB. Exceeding it returns `ItemCollectionSizeLimitExceededException`.
- A collection lives in one partition, so its throughput is capped by that partition.
- Transactions can act on a collection atomically; keep the collection small enough for the 100-action and 4 MB transaction limits.
- Prefer a GSI when a collection is unbounded or expected to exceed 10 GB.

## Item size

- Maximum 400 KB including attribute names.
- Large attributes are read and written in full; a 300 KB item costs many capacity units per operation.
- Move blobs to object storage and keep a pointer.
- Split a large entity only when the access pattern needs the pieces separately; otherwise compression or a pointer may be simpler.

## Validation

Seed skewed data locally, run the query set, and check `ReturnConsumedCapacity` per pattern. A local test cannot reproduce production traffic distribution, so combine it with production metrics before concluding a key is safe.
