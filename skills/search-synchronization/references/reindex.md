# Zero-downtime reindex and cutover

Load when a mapping, analyzer, engine or data model change requires rebuilding the index.

## When a reindex is unavoidable

- Field type or analyzer change (most mappings are immutable).
- Adding indexed representations that must cover existing documents.
- Engine or major-version upgrade.
- Repair after drift or corruption.
- Changing shard count or index settings that are static.

Adding a new field is usually a live mapping update; changing one is not. Confirm on the installed version.

## Blue/green by alias

```
products-v17  ◀── products-search (read alias)   ← current
products-v18  ◀── products-write (write alias)    ← building
```

1. Create `products-v18` from the target template.
2. Backfill from the source of truth.
3. Catch up changes that occurred during the backfill.
4. Verify.
5. Atomically point the aliases at v18 (one alias action, not two independent calls).
6. Keep v17 for the rollback window, then delete it.

The application must address the alias, never the physical index, or the swap cannot be transparent.

## Backfill

- Read from the primary, or a replica with confirmed near-zero lag. A stale replica silently loses recent changes.
- Page by a stable key (keyset), not a growing offset.
- Throttle to protect the source and the target: bulk size, concurrency, pause on target 429/503.
- Transform with the same code path as incremental indexing where possible; two implementations diverge.
- Record progress so a failed backfill can resume rather than restart.

## Catch-up

Changes continue during the backfill. After it completes:

- Replay the outbox/CDC events from the position captured at backfill start (or reconcile by version).
- Because the backfill may have written a newer state than an early event, version-based rejection is what prevents catch-up from overwriting newer documents with older events.
- Run catch-up until the lag reaches zero and the event stream is drained.
- Only then verify and swap.

A cutover without catch-up is the most common way to "successfully" reindex and lose the last hour of edits.

## Verification before swap

- Document count versus the source (allow for expected soft-deleted exclusions and explain the difference).
- Checksum or sampled field comparison for a set of IDs, including recently edited ones.
- Replay the labeled query set on the new index and compare to the old.
- Facet counts and a permission-negative test.
- Target index health (shards, replicas, disk).

Do not swap on count alone; a count can match with the wrong documents.

## The swap

- Use one atomic alias action (Elasticsearch/OpenSearch `_aliases` with `add`/`remove`; equivalent in other engines or via an application-level switch).
- Make the swap a deploy step with an assertion that the read alias points at the intended index.
- Announce the change and watch latency, error rate and zero-result rate for the rollback window.

## Rollback

- Keep the previous index intact and the previous alias mapping recorded.
- Rollback is another atomic swap, not a rebuild.
- Define the rollback window (hours or days) and the trigger (error rate, relevance regression, data mismatch).
- After the window, snapshot and delete the old index deliberately.

## Rehearsal record

On a production-sized copy, record: backfill duration, catch-up duration, target index size, disk needed for both indices, query latency during the reindex, and rollback time. A reindex plan without these numbers is a guess.

## Engine-specific notes

- **Elasticsearch/OpenSearch**: `_reindex` can copy from a remote or local source, but a source-of-truth backfill is usually safer than copying a possibly-drifted index. Use slices for parallelism, and watch merge pressure.
- **Meilisearch**: settings changes can trigger reindexing; use a new index plus index swap where supported, and understand the task queue.
- **Typesense**: schema changes can block writes; plan a new collection plus alias/switch and a dual-write window.
- **PostgreSQL FTS**: adding a generated `tsvector` column and index on a large table takes locks and I/O; use concurrent index creation and a backfill of the generated values, and plan for the rewrite cost.
