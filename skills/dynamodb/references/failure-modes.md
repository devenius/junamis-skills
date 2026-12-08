# Failure modes

Diagnostics for the most common DynamoDB failures at the family level. Load the child reference for the fix.

## Throttling despite spare capacity

**Symptom**: `ProvisionedThroughputExceededException` or `ThrottlingException` while the table's average consumed capacity is low.

**Likely causes**: a hot partition key; a GSI with insufficient write capacity; an item larger than assumed; an on-demand table growing faster than its previous peak; an account-level request quota.

**Diagnose**: read `ThrottlingReason` from the error, per-index CloudWatch throttle metrics, Contributor Insights for hot keys, and item sizes. Confirm which resource (table or index) and which limit (provisioned, account, key range) is named.

**Fix**: redistribute the key or shard writes (modeling); add GSI capacity, change mode or request a quota increase (operations).

## Scan behind a filter

**Symptom**: correct results, high latency and consumed capacity that scales with table size.

**Diagnose**: inspect the request for `Scan`, or a `Query` whose `FilterExpression` selects most of the result. Compare `ScannedCount` with `Count` and read `ReturnConsumedCapacity`.

**Fix**: redesign the key or add a sparse GSI; use pagination with a bounded `Limit`.

## Missing item after write

**Symptom**: write succeeds, immediate read does not see the item.

**Likely causes**: eventually consistent read of the base table; query of a GSI that has not caught up; reading a different Region of a global table.

**Fix**: use `ConsistentRead` on the base table for read-after-write, or tolerate lag explicitly. Do not assume a GSI is current.

## Conditional write conflict

**Symptom**: `ConditionalCheckFailedException` under concurrency, or lost updates when no condition is used.

**Fix**: add a version attribute and a `ConditionExpression`, map the exception to a conflict, and re-read before retrying. Use `ReturnValuesOnConditionCheckFailure=ALL_OLD` to see the current item. Make retries idempotent.

## Item too large

**Symptom**: `ValidationException` on put or update.

**Likely causes**: an unbounded list or map embedded in one item; large binary attributes; attribute names counted toward 400 KB.

**Fix**: move blobs to object storage, split the entity, or compress. Model the access pattern that needs the whole item before splitting.

## Unproven backup

**Symptom**: PITR is enabled but no one knows whether restore works.

**Fix**: restore into a scratch table, compare item counts and a sample of keys, record the date and result, then delete the scratch table with approval.

## Reporting

Never quote an unmeasured throughput, count or latency. When a fact is unverified, label it an assumption and name the check that would confirm it. When the environment is unavailable, report `blocked` with the missing access.
