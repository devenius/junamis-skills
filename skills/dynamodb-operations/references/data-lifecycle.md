# Data lifecycle

## Streams

- Captures item-level changes; records are retained for 24 hours.
- View types: `KEYS_ONLY`, `NEW_IMAGE`, `OLD_IMAGE`, `NEW_AND_OLD_IMAGES`. The view type cannot be edited; disable and re-enable to change it.
- Ordering is per item, not per partition or table.
- Shards map to partitions and split as the table scales; consumers must respect parent-before-child shard lineage.
- Lambda event source mappings handle shard lineage and ordering; `ParallelizationFactor` can go up to 10 while preserving per-item order.
- At most two readers per shard for single-Region tables (one recommended for global tables).
- No performance impact on the table, but a slow consumer lags or loses records after 24 hours.
- Alarm on `IteratorAge` and consumer errors; use a dead-letter queue or a failure destination.

## TTL

- Enable on the table and name a Number attribute holding Unix epoch seconds.
- Deletion is background and typically happens within a few days after expiry, without consuming write capacity in the source Region.
- Expired items remain readable until deleted; filter them when correctness requires it, and use a condition when updating them.
- Deletes appear in streams as service deletions and are removed from LSIs/GSIs.
- In global tables, TTL deletes replicate and consume replicated write capacity in replica Regions.
- Use TTL for retention, not for exact-time deletion or for compliance guarantees without additional controls.

## Backups

### Point-in-time recovery

- Continuous backup at per-second granularity.
- Default recovery period 35 days; configurable 1–35.
- Restores to a new table, optionally in another Region.
- Disabling and re-enabling resets the recoverable window.
- Restored tables are independent; rebuilding global tables or streams is a separate step.

### On-demand backups

- Full table snapshot, retained until deleted.
- Useful for long retention, change windows and cross-account/cross-Region copies.
- Restore creates a new table.

### AWS Backup

- Centralized policies and vaults across services.
- Restore quotas differ from DynamoDB-native backups.

### Restore quotas (defaults)

- DynamoDB: 50 concurrent restores up to 50 TB.
- AWS Backup: 50 concurrent restores up to 25 TB.

## Exports

Full and incremental export to S3 supports analytics without consuming table capacity. Export windows for incremental export are 15 minutes to 24 hours. Use export instead of `Scan` for bulk analytics.

## Verification

- Restore into a scratch table, compare counts and a key sample, record date and result, then delete the scratch table with approval.
- Confirm TTL is deleting: check TTL metrics and a sample of expired keys.
- Confirm stream consumers keep iterator age bounded under peak.
