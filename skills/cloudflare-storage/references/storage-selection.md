# Storage selection

## When to load this reference

Load when you must choose between KV, R2, D1, Queues and Durable Objects, or justify an existing choice to a reviewer.

## Start from requirements, not products

Write these down first:

1. **Shape:** small key-value, large object, relational rows, messages, or coordinated entity state?
2. **Consistency:** must every reader see the latest write, or is staleness of seconds to a minute acceptable?
3. **Access:** read-heavy, write-heavy, range queries, transactions, streaming, or long-lived connections?
4. **Size and growth:** value size, object size, total storage, growth per month.
5. **Durability and recovery:** what loss is acceptable, and what recovery point is required?
6. **Concurrency:** independent requests, or serialized coordination?
7. **Cost driver:** reads, writes, storage, egress, operations or duration.

## Product profiles

### KV

- Designed for high read volumes with low latency, backed by central stores and edge caches.
- Eventually consistent; changes can take up to 60 seconds or more to appear elsewhere, and negative lookups are cached.
- No atomic operations or multi-key transactions.
- Good for configuration, flags, allow-lists, cached API responses and static-ish content.
- Bad for counters, locks, read-after-write flows and source-of-truth records.

### R2

- S3-compatible object storage for large unstructured data.
- Strongly consistent for object reads, writes, metadata, deletes and lists.
- IAM/permission changes are eventually consistent (up to a minute).
- Public custom domains introduce a cache; deletes and overwrites may not be visible until TTL expiry or purge.
- Buckets must be empty before deletion.
- Good for media, uploads, artifacts, backups and data lakes.

### D1

- Managed SQLite with SQL semantics, built-in disaster recovery and Worker/HTTP access.
- Best for relational data with modest write volume and per-tenant or per-project databases.
- Time Travel provides point-in-time recovery within a window (30 days at the time of writing; verify).
- Read replication is sequential-consistent only through the Sessions API; writes always go to the primary.
- Good for application tables, small-to-medium datasets and edge reads with sessions.
- Watch single-primary write throughput and per-query limits.

### Queues

- Asynchronous message delivery between producers and consumers, with batching, retries, delays and dead-letter queues.
- At-least-once delivery: consumers must be idempotent.
- Good for decoupling, buffering spikes, fan-out and retrying unreliable work.
- Not a database: retention is bounded and there is no query language.

### Durable Objects

- One globally named, single-threaded object with transactional, strongly consistent storage.
- Good for coordination, counters, chat rooms, per-entity state, locks and rate limiting.
- Scaling is per object: a hot object is a bottleneck. Shard deliberately.
- New classes should use SQLite-backed storage (generally available at the time of writing).

## Combining products

A common design uses several: R2 for blobs, D1 for metadata, a Queue for async processing, and a Durable Object for coordination. State the role of each and the consistency contract between them. A write spread across two products needs an ordering and reconciliation strategy; there is no cross-product transaction.

## Red flags in a proposed design

- KV as the authoritative store for a workflow that reads its own writes.
- A public R2 bucket for private data.
- A Queue consumer that is not idempotent.
- One Durable Object for all tenants.
- A D1 database shared by unrelated tenants without a row-level access design.
- No retention policy on any product.
- A backup that has never been restored.
