# Failure modes

## Hot partition

**Symptom**: throttling while average table capacity is low; one key dominates Contributor Insights.

**Cause**: low-cardinality key, celebrity item, monotonic key, or an unbounded item collection.

**Detect**: per-key metrics, throttle reasons, item-collection size.

**Recover**: raise cardinality, shard writes with a documented merge path, split the collection, or cache the hot read. Plan the data migration; a key change is a delete plus a put.

## Scan disguised as a query

**Symptom**: correct results, latency and consumed capacity that grow with table size.

**Cause**: `Scan`, or a `Query` whose `FilterExpression` does most of the selection.

**Detect**: read the request; compare `ScannedCount` with `Count`; check `ReturnConsumedCapacity`.

**Recover**: redesign the key or add a sparse GSI; add `Limit` and pagination meanwhile.

## Projection sprawl

**Symptom**: storage and write cost grow with each index; most projected attributes are never read.

**Detect**: compare projections with the attributes used by query code.

**Recover**: switch to `KEYS_ONLY` or `INCLUDE`; create the replacement GSI, shadow traffic, then remove the old one.

## Stale GSI read

**Symptom**: read-after-write misses the item.

**Cause**: GSI reads are eventually consistent only.

**Recover**: read the base table with `ConsistentRead`, or tolerate lag explicitly. Never claim strong consistency on a GSI.

## Conditional-write race

**Symptom**: lost updates, or a flood of `ConditionalCheckFailedException`.

**Cause**: no condition, a condition on a different attribute than the one updated, or blind retry.

**Recover**: version attribute plus `ConditionExpression`; map failure to a conflict; re-read; make the retry idempotent.

## Item too large

**Symptom**: `ValidationException` on put or update.

**Cause**: unbounded embedded list/map, binary payload, long attribute names.

**Recover**: move blobs out, split the entity, compress, and verify the access pattern still works.

## LSI collection over 10 GB

**Symptom**: `ItemCollectionSizeLimitExceededException`.

**Cause**: unbounded children under one partition key with an LSI.

**Recover**: delete or archive items, or move the pattern to a GSI. An LSI cannot be dropped without recreating the table.

## Destructive change

**Symptom**: table or index deleted or recreated on live data.

**Prevention**: backup, new-index-then-cutover, explicit approval, a named rollback. Never run it as a test.

## Reporting

When a number is not measured, say so. When validation cannot run locally, mark the work blocked and name the missing endpoint or data.
