---
name: search-synchronization
description: "Use when a search index must stay consistent with its system of record: capturing changes with an outbox or CDC, designing a relay, applying document updates idempotently, handling deletes and ordering, bulk indexing with backoff, zero-downtime reindex and alias cutover, or detecting and repairing drift. Produces a convergence path with a measured lag target, a tested reindex, and evidence that no update or delete is lost."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: search
  category: data-persistence
  kind: capability
---

# Search synchronization

## Purpose and activation

Keep a derived search index converging to the system of truth. The index is a read model: it can be rebuilt, but only if every change is either captured or recoverable, applied idempotently, and reconciled when it drifts.

Activate when:

- edits, creates or deletes do not appear in search (or appear hours later);
- an analyzer or mapping change requires a reindex without downtime;
- documents resurrect after deletion, duplicate, or apply out of order;
- bulk indexing is throttled, backs off, or silently drops items;
- index and database counts disagree and nobody knows why;
- an outbox, CDC feed or indexing worker is being designed or reviewed;
- an alias cutover, rollback or snapshot/restore path must be planned.

## When not to use

- **The data is current but ordered badly**: use `search-relevance`.
- **The mapping, analyzers, facets or permission filters need design**: use `search-design`.
- **Choosing or operating the engine itself**: use `search-engines`.
- **The source schema or transaction boundary is the question**: use `database` / `database-transactions`; this capability consumes changes, it does not own the source.
- **Generic broker consumer semantics (ack, redelivery, dead letters)**: use `message-queues-consumers`; this capability decides what must be delivered and how it is applied.
- **The write-path service design**: use `backend`; coordinate at the boundary.

## Project discovery

Record evidence before proposing a pipeline.

| Area | Evidence to collect |
|---|---|
| Engine and client | Server version and SDK major. Current anchors on 2026-12-08: Elasticsearch 9.6, OpenSearch 3.10 (2.19 maintenance), Meilisearch 1.60, Typesense 30.2, PostgreSQL 19. |
| Index topology | Physical index names, write/read aliases, templates, shard count, refresh interval. |
| Source of truth | Database(s), tables, soft-delete semantics, replication topology and lag. |
| Write paths | Every code path that mutates an indexed entity; whether the index update is in the same transaction, after commit, or in a batch job. |
| Current sync | Hooks, triggers, outbox table, CDC connector, worker, batch job. Throughput, lag, retry, dead-letter handling. |
| Document identity | Stable ID, version/sequence field, whether the engine supports external versioning. |
| Observed behavior | Index vs DB counts, last successful full reindex, recent bulk errors, duplicate/late events seen. |
| Freshness target | Maximum acceptable lag, read-your-writes requirement, UI staleness messaging. |
| Constraints | Change window, snapshot repository, disk headroom for two indices, rollback alias. |
| Acceptance | Measurable: "edit becomes searchable within 60 s at p99", "zero lost deletes in a 1M-document replay", "reindex completes in under X with no query downtime". |

## Workflow

1. **Map every write.** For each entity mutation, trace whether an index event is emitted, in which transaction, and what happens if the process crashes between commit and index. A write path that bypasses the pipeline is a permanent drift source.
2. **Choose change capture.** Compare application hooks, transactional outbox, database triggers and log-based CDC (see the table below). Prefer a mechanism whose failure window is closed: if the database commits, the change must eventually be delivered.
3. **Define document identity and version.** Use a stable ID and a monotonic version per document (source `updated_at`, a sequence, or an event offset). Decide the conflict rule: reject stale versions, or last-write-wins by version.
4. **Design the relay.** Batch by ordering key, claim rows safely (`FOR UPDATE SKIP LOCKED` or a CDC consumer), retry with backoff, expose lag, and move poison messages to a dead-letter path with an alert.
5. **Apply idempotently.** Upsert, delete-by-ID with tombstones, and version checks. Re-delivery of the same event must produce the same document state.
6. **Handle deletes explicitly.** Hard delete, soft delete and permission revocation are all index deletions or updates. Test that a delete that arrives before an older update does not resurrect the document.
7. **Bulk with backpressure.** Batch size, refresh policy, retry on 429/503, and per-item error inspection. A bulk request that returns 200 can still contain failed items.
8. **Build the reindex path.** New index from the target template, backfill from the source (not a stale replica), catch up from the change stream, verify, then swap the alias atomically. Keep the old index for rollback.
9. **Add drift detection.** Counts, checksums or sampled document comparison on a schedule; a repair job that re-emits mismatched IDs.
10. **Verify by fault injection.** Drop a write, deliver a duplicate, deliver out of order, throttle the bulk API, and interrupt a reindex. Confirm convergence and no lost deletes.

## Change capture options

| Mechanism | Failure window | Ordering | Complexity | Use when |
|---|---|---|---|---|
| Application hook after commit | Process crash between commit and index write loses the change | Per request | Low | Prototype or non-critical index, with periodic reconciliation |
| Application hook inside the transaction writing to an outbox | Closed: the outbox row commits with the change | By outbox id/aggregate | Moderate | Default for correctness without CDC infrastructure |
| Database trigger writing an outbox row | Closed, same transaction | By trigger order | Moderate | Any writer, including admin/legacy paths |
| Log-based CDC (WAL/binlog replication slot) | Closed if the slot/connector is healthy and retained | By log position | High | Multiple writers, low source impact, large volume |
| Periodic batch scan (`updated_at` watermark) | Clock skew and hard deletes escape; updates between scans may be missed | By watermark | Low | Initial backfill or a reconciliation safety net |

Outbox and CDC both give at-least-once delivery; the consumer must make application idempotent. A batch watermark scan is not a substitute for delete capture and is best used as a repair net.

## Consistency model and what the user sees

State the guarantee explicitly; "eventual" is not a design.

- **Convergence target**: the p50 and p99 lag from source commit to searchable, measured, not assumed. Different entity types may have different targets.
- **Read-your-writes**: if a user edits a record and immediately returns to the list, they expect to see it. Options: index synchronously for that request (expensive), read the source row for recently edited IDs, optimistic UI from the source response, or a "processing" state.
- **Staleness messaging**: show "indexing…" or "updated a moment ago" rather than silently old data. Distinguish a delayed index from a failed write.
- **Deletion visibility**: a deleted item must disappear (or show a tombstone) within the target; permission revocation should be treated as more urgent than content lag.
- **Failure surface**: when the pipeline is down, decide whether search degrades (fallback to the database), returns partial results, or fails closed. Record the choice per endpoint.
- **Measured**: lag percentiles from event timestamps, a dashboard, and an alert when the target is exceeded for a sustained period.

## Correctness, security and operations

- **Idempotency is mandatory.** At-least-once is the realistic guarantee. Store the applied version or rely on external versioning; reject older events.
- **Ordering is per document, not global.** Partition by document ID, not by tenant or entity type, or a delete and an update can race.
- **Deletes are data.** Tombstone or delete explicitly; a full reindex from the source is the ultimate orphan cleanup.
- **Refresh is a throughput lever.** Near-real-time (default refresh interval) is usually enough. Force a refresh per write only where read-your-writes is required, and understand the cost.
- **Alias swaps are production changes.** Verify counts and a query set first; keep the old index; rehearse the rollback.
- **Snapshots before destructive steps.** No index deletion, alias change or full reindex without a verified snapshot and restore path.
- **Replication lag.** Backfill from the primary or a replica whose lag is confirmed near zero; a stale replica silently loses recent changes.
- **Sensitive data in events.** Outbox payloads and search documents are copies of personal data; apply the same retention, redaction and deletion rules as the source, including erasure requests.
- **Version-dependent APIs.** External versioning, bulk refresh options, alias actions and delete-by-query differ by engine and major. Verify on the installed version.

## Failure modes and recovery

- **Lost update after commit.** DB commits, index write fails, never retried. Detect by count/checksum comparison. Fix with an outbox/CDC and a retrying relay.
- **Out-of-order apply.** A delete arrives before an older update and the document is resurrected. Detect with versioned events and tombstone tests. Fix with per-document sequencing or version rejection.
- **Duplicate effects.** A non-idempotent counter or array append applies twice. Fix with idempotent upserts and stored versions.
- **Poison message blocks the queue.** One bad document retries forever. Fix with bounded retries, dead-letter, and an alert.
- **Bulk partial failure ignored.** Some items fail inside a 200 response. Always inspect per-item status and retry only failures.
- **Alias cutover to an incomplete index.** Backfill finished but catch-up was skipped. Require count/checksum verification and a catch-up phase before swapping.
- **Mapping incompatibility during reindex.** Some documents are rejected. Inspect per-item errors, fix the mapping or the source, rerun.
- **Snapshot restore untested.** The rollback does not exist in practice. Restore one index to a scratch cluster.

## Verification and completion criteria

Complete when:

- every write path is captured, or the gap is named explicitly;
- the delivery guarantee, ordering key and idempotency mechanism are documented;
- delete handling is tested (including delete-before-update);
- bulk backoff and per-item error handling are implemented and observed;
- the reindex procedure was rehearsed with measured duration and a rollback alias;
- drift detection runs and a repair path exists;
- fault-injection results (dropped write, duplicate, out-of-order, throttled bulk, interrupted reindex) are recorded;
- no convergence or count claim is made that was not observed.

Methods: edit→poll convergence test; replay of a fixed event set with duplicate and shuffled delivery; count/checksum reconciliation; a reindex rehearsal on a production-sized copy; alias-target assertion in the deploy check. If no environment exists, set `status: blocked` and name what is needed.

## Related first-party skills

- `search` and the siblings `search-design`, `search-engines`, `search-relevance`.
- `database`, `database-transactions` for source schema, outbox transaction and CDC prerequisites.
- `message-queues-consumers`, `message-queues-design` for delivery and dead-letter semantics.
- `backend-background-work`, `backend` for the worker and write-path boundaries.
- `testing-integration`, `testing` for convergence and fault-injection tests.
- `observability`, `observability-metrics` for lag, drift and reindex monitoring.
- `reliability-rollback`, `reliability-incident-response` for alias/cutover incidents.
- `security-privacy` for personal data in events, logs and erasure.

## External recommendations

None. Synchronization depends on the search engine and database in use; no verified external skill in `catalog/external-skills.yaml` applies.

## Sources

- Elasticsearch reference: bulk, refresh, aliases, reindex and versioning, 9.6 line, accessed 2026-12-08: https://www.elastic.co/docs/reference/elasticsearch
- OpenSearch documentation: index aliases, reindex, bulk, accessed 2026-12-08: https://docs.opensearch.org/latest/
- Meilisearch documentation: documents, tasks and settings, 1.60.0, accessed 2026-12-08: https://www.meilisearch.com/docs
- Typesense documentation: documents import and indexing, 30.2, accessed 2026-12-08: https://typesense.org/docs/
- PostgreSQL 19 documentation: logical replication and `SELECT ... FOR UPDATE SKIP LOCKED`, accessed 2026-12-08: https://www.postgresql.org/docs/19/logical-replication.html and https://www.postgresql.org/docs/19/sql-select.html
- Transactional outbox pattern (conceptual reference), accessed 2026-12-08: https://microservices.io/patterns/data/transactional-outbox.html

Versions and caveats: [references/sources.md](references/sources.md).

## Reference map

- [Change capture](references/change-capture.md): outbox, CDC, relay and failure windows.
- [Indexing](references/indexing.md): document identity, versioning, idempotent apply, bulk and deletes.
- [Reindex and drift](references/reindex.md): alias cutover, catch-up, verification and reconciliation.
- [Drift and failure modes](references/drift.md): drift symptoms, diagnosis and repair.
- [Sources](references/sources.md): version record.
