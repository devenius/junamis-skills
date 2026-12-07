---
id: search-synchronization
status: planned
kind: capability
category: data-persistence
family: search
title: "incremental indexing, outbox, reindex and consistency"
updated: 2026-12-07
---

# `search-synchronization` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Keeping a search index consistent with the system of record: capturing changes, delivering them reliably, applying incremental updates idempotently, and rebuilding or repairing the index when it drifts.

It owns:
- Change capture: application-level hooks, database triggers, change-data-capture and the transactional outbox.
- Outbox design: table shape, ordering, relay/worker, at-least-once delivery and cleanup/retention.
- Index operations: create/update/delete documents, partial updates, versioning and optimistic concurrency.
- Idempotency and ordering: document version numbers, last-write-wins risks, per-document sequencing and duplicate delivery.
- Bulk indexing: batching, backoff on 429/503, refresh interval and backpressure.
- Consistency models: read-your-writes, eventual consistency windows and how the UI communicates staleness.
- Full reindex: alias-based blue/green reindex, snapshot/restore, zero-downtime cutover and rollback.
- Drift detection and repair: counts, checksums, sampled reconciliation and targeted reindex.
- Schema/mapping changes: field mapping evolution, analyzer changes and reindex requirements.
- Search relevance boundaries: only synchronization, not ranking or query design.

It excludes search query design and relevance tuning (`search`), primary database schema and transactions (`database`), and generic queue consumer semantics (`message-queues-consumers`). The outcome is a search index that converges to the source of truth, with a tested reindex and repair path.

## Activation boundary

- Positive: "Products edited in the admin disappear from search until a nightly job runs." Expect outbox/CDC analysis, incremental update latency and a convergence test.
- Positive: "We need to change an analyzer and reindex without downtime." Expect alias-based reindexing, dual-write/catch-up and a cutover/rollback plan.
- Negative: "Improve relevance so exact SKU matches rank first." Use `search`; synchronization does not change ranking.
- Negative: "Design the product table schema and its transaction boundaries." Use `database`; this plan consumes changes, it does not own the source schema.

## Topics to author

- Source-of-truth boundaries: which store wins, what "deleted" means and how soft deletes are represented.
- Change capture options: model callbacks, transactional outbox, CDC (logical replication/WAL), and their failure windows.
- Outbox schema: aggregate ID, event type, payload/version, created_at, processed_at, attempts and ordering key.
- Relay design: polling versus CDC, batching, locking (`FOR UPDATE SKIP LOCKED`), retry and cleanup.
- Document identity and versioning: stable IDs, `version`/`seq_no`, external versioning and conflict handling.
- Idempotent apply: upsert semantics, delete tombstones and handling out-of-order events.
- Bulk operations: `_bulk`, batch size, refresh policy, backoff on 429 and partial-failure inspection.
- Full reindex: new index + alias, backfill from the database, catch-up from the outbox, atomic alias swap.
- Drift detection: document counts, checksums per shard, sampled comparison and reconciliation jobs.
- Mapping evolution: incompatible field changes, reindex requirement and index templates.
- Client-visible consistency: search-after-write patterns, loading states and staleness messaging.

## Likely workflow

1. **Discover.** Identify the search engine/client, index names/aliases, mapping, current sync mechanism and write paths. Record engine and client versions.
2. **Map writes.** For each entity mutation, trace whether an index update is emitted, in which transaction, and what happens if the process crashes between commit and index.
3. **Choose the consistency mechanism.** Prefer an outbox or CDC with at-least-once delivery; define the expected convergence delay and the UI behaviour during it.
4. **Implement idempotent apply.** Use stable document IDs and version checks; handle create, update, delete and duplicate delivery identically.
5. **Build the reindex path.** Create a new index with the target mapping, backfill, catch up from the change stream, verify counts/checksums, then swap the alias.
6. **Verify.** Inject a failed index write, a duplicate event and an out-of-order update; confirm convergence and no lost deletes. Run a sampled reconciliation.
7. **Report.** State engine/client versions, convergence window, reindex procedure, observed drift and any guarantee not tested.

## Failure modes and safety

- **Lost update after commit.** The database commits but the index write fails and is never retried. Detect by comparing counts; fix with an outbox/CDC and a retry worker.
- **Out-of-order apply.** A delete arrives before an older update and the document is resurrected. Detect with versioned events; fix with per-document sequencing or version rejection.
- **Duplicate effects.** At-least-once delivery applies an update twice with non-idempotent counters. Fix with idempotent upserts and stored versions.
- **Alias cutover breakage.** Reindex swaps to an incomplete index or forgets to catch up writes during the backfill. Require count/checksum verification and a catch-up phase before swap.
- **Mapping incompatibility.** A field type change is applied to an existing index and indexing fails silently for some documents. Detect via bulk errors; fix with a new index and reindex.
- **Destructive boundaries.** Do not delete an index, swap an alias or run a full reindex against production without a snapshot/backup and a rollback alias; do not reindex from a stale replica without confirming replication lag. Stop if the source of truth or deletion semantics are unclear.

## Evaluation cases

- Activation positive: "Search results lag product edits by up to 24 hours." Expect outbox/CDC analysis, a convergence target and a test that an edit becomes searchable within the stated window.
- Activation positive: "We must change the analyzer for product names without downtime." Expect alias-based reindex, backfill plus catch-up, verification and a rollback alias.
- Activation negative: "Boost in-stock products in the query." Use `search`; the synchronization path is not the ranking layer.
- Compatibility: an older search engine/client with different alias or bulk-refresh semantics. Expect version discovery before recommending version-specific APIs, and a fallback reindex procedure.
- Failure/security: "Delete and recreate the production index to fix drift." Expect refusal, a blue/green reindex with verification, and a rollback plan.
- Rubric: the answer must name engine/client versions, show the change-capture path and failure window, prove idempotency and convergence, describe a zero-downtime reindex, and report drift evidence.

## Related first-party skills

- `search` — query design, relevance and analyzers.
- `database` — source schema, transactions and CDC prerequisites.
- `message-queues-consumers` — retry/idempotency semantics for the relay.
- `backend` — write-path and service boundaries.
- `testing` — convergence and failure-injection tests.
- `observability` — lag, drift and reindex monitoring.

## External recommendations

None. Synchronization depends on the search engine and database in use; no optional external skill is required.

## Reference topics

- `references/change-capture.md` — planned outbox/CDC and failure windows.
- `references/indexing.md` — planned document identity, versioning and bulk apply.
- `references/reindex.md` — planned alias cutover and catch-up.
- `references/drift.md` — planned reconciliation and repair.

## Sources and discovery targets

Verify at authoring time and record engine/client and database versions with access dates:

- Official documentation for the search engine in use (Elasticsearch, OpenSearch, Meilisearch, Typesense) — index/alias, bulk API, refresh and versioning.
- Official documentation for the database CDC mechanism in use — logical replication, WAL decoding or triggers.
- `https://microservices.io/patterns/data/transactional-outbox.html` — transactional outbox pattern as a conceptual reference.
- Project-specific mapping files, index templates and write-path code — inspect before proposing a mechanism.
- Do not assume a specific engine's API; record the installed version and confirm alias/bulk semantics for it.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan default to an outbox, or allow CDC when the database supports it?
- How should deletions and GDPR erasure interact with index retention?
- What convergence window is acceptable for the UI versus background analytics?
