# Indexing: identity, versioning, idempotency, bulk and deletes

Load when implementing how events become documents.

## Document identity

- Derive the ID from the source primary key or an immutable surrogate. It must be identical in every event and stable across renames.
- If one source row produces several documents (variants, chunks, translations), the ID must encode the part: `product:123:variant:4`.
- Never use a mutable field (slug, email) as the ID.

## Versioning and ordering

At-least-once delivery plus retries means events can arrive late, twice, or out of order. Make the applied state a function of the highest version seen:

- Store a `version` in the document (source `updated_at`, a sequence, or the outbox id).
- Use external versioning if the engine supports it (Elasticsearch/OpenSearch `version` + `version_type=external`): an older write is rejected instead of overwriting.
- Otherwise read-modify-write with a compare, or accept last-write-wins only when versions are monotonic and the pipeline preserves per-key order.
- Deletes need a version too. Keep a tombstone (or rely on external versioning) so an older update cannot resurrect a deleted document.

## Idempotent apply

An operation is idempotent if applying it twice equals applying it once.

- **Upsert full document**: idempotent if the document is a pure function of the source state.
- **Partial update / increment / append**: not idempotent. Convert to a full recompute, or guard with a version check.
- **Delete**: idempotent by nature (deleting a missing document is a no-op), but the *ordering* against updates is not.
- **Array fields**: appending an event twice duplicates it; rebuild the array from source instead.

Design the event payload so the consumer can recompute the whole document, or so the operation is naturally idempotent. "Exactly once" delivery is not a realistic substitute.

## Deletes

- Hard delete in the source → delete the document.
- Soft delete (`deleted_at`) → either delete the document or set a `deleted` filter field, consistently.
- Permission revocation → update the ACL field (or delete if no access remains).
- Orphan cleanup: a full reindex from the source inevitably drops documents whose rows no longer exist. A periodic orphan check (IDs in the index not in the source) is the safety net.
- Erasure requests (GDPR-style) need a path that removes the document, the outbox payload, and the logs; document it with the privacy owner.

## Bulk operations

- Batch by size and count (measure the sweet spot; large batches increase memory and retry cost).
- Inspect the per-item response. A bulk HTTP 200 can contain `"errors": true` with individual failures.
- Retry only failed items, with backoff on 429/503.
- Control refresh: default near-real-time is usually right; `refresh=wait_for` only for read-your-writes paths, and never per document at high volume.
- Monitor rejected items, queue depth and indexing latency.

## Conflicts

A version conflict means a concurrent writer won. Decide:

- **Retry after re-reading** the source (safe for derived documents);
- **Ignore** if the newer version is already correct;
- **Dead-letter** if it indicates a bug or a non-monotonic version.

Do not blindly retry with the same stale payload.

## Verification

- Apply an event twice: document unchanged.
- Apply v2 then v1: document remains at v2.
- Delete then apply an older update: document stays deleted.
- Force a bulk partial failure: failed items are retried and the rest are not duplicated.
- Reconcile counts and a sampled checksum between source and index.
