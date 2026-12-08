# Drift detection, repair and failure modes

Load when the index and the source disagree, or after a sync incident.

## What drift looks like

- A document exists in the source but not in the index (lost create/update).
- A document exists in the index but not in the source (missed delete, orphan, stale tenant).
- A document exists in both but a field differs (stale payload, partial update, wrong transform).
- Duplicates (two documents for one entity, bad ID derivation).
- Counts match but content differs (the most dangerous case).

Counts are a weak signal: they can match while documents are wrong and differ while everything is fine (soft deletes, multi-document entities).

## Detection methods

| Method | Cost | Detects |
|---|---|---|
| Source vs index count per entity/tenant | Low | Gross loss or orphans |
| Max(version/updated_at) in index vs source | Low | Stuck pipeline |
| Checksum of a projection (id + updated_at + hash) per bucket | Moderate | Field staleness at scale |
| Sampled full-document comparison | Moderate | Transform bugs |
| Orphan query (index IDs not in source) | Moderate | Missed deletes, tenant leaks |
| Missing query (source IDs not in index) | Moderate | Lost writes |
| Query-set replay | Moderate | Ranking/data regressions |

Bucket by tenant and entity type so drift is localized and a repair is scoped. A single global checksum tells you "something is wrong" but not what.

## Reconciliation job

1. Produce a canonical stream of `(id, version, hash)` from the source, ordered by ID.
2. Scroll/stream the same projection from the index.
3. Merge-compare: missing, orphan, stale, duplicate.
4. Emit repair events (reindex that ID from source, or delete the orphan) through the same idempotent pipeline.
5. Cap the repair rate and observe index load.
6. Report a drift summary before and after, and re-run to confirm convergence.

Run it on a schedule and after every incident, reindex or mapping change.

## Common failure modes

### Lost update after commit
The source committed but the index write failed and was never retried.
- Detect: missing-ID comparison, stuck max version.
- Fix: transactional outbox or CDC with a retrying relay, plus reconciliation.

### Out-of-order apply / resurrection
A delete arrives before an older update; the update recreates the document.
- Detect: a deleted ID that reappears; version going backwards.
- Fix: per-document ordering, external versioning, tombstones.

### Duplicate effects
Non-idempotent update applied twice.
- Detect: counters or arrays that are larger than the source.
- Fix: full-document recompute or version-guarded updates.

### Poison message
One event fails forever and blocks the queue.
- Detect: queue depth, repeated error on one ID.
- Fix: bounded retries, dead-letter with the error, alert, manual repair.

### Bulk partial failure
Items fail inside a 200 response and are ignored.
- Detect: `errors: true` in the response, per-item status not inspected.
- Fix: parse the response, retry only failures, alert on sustained rejections.

### Alias cutover to an incomplete index
Backfill done, catch-up skipped, alias swapped.
- Detect: post-swap count/checksum mismatch, user reports.
- Fix: rollback alias, catch up, verify, swap again.

### Replication lag in the backfill
Reading a stale replica loses recent writes.
- Detect: replica lag at backfill time.
- Fix: read from primary or a verified-fresh replica; replay from the change stream.

### Mapping incompatibility
Field type changed and some documents are rejected during reindex.
- Detect: per-item rejections in bulk.
- Fix: correct mapping or transform, rerun the failed IDs.

## Repair discipline

- Prefer repair through the normal pipeline so idempotency and versioning apply.
- Do not hand-edit production documents without a record of what changed and why.
- Cap and throttle repairs; a repair storm can take down the cluster.
- Verify convergence after repair (the same comparison that found the drift).
- Keep an incident log: when drift started, what was lost, what was repaired, what was unrecoverable.
