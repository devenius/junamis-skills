# Failure modes

Data-layer defects: symptom, cause, diagnosis, recovery.

## False success

- **Symptom:** "sent" shown, then the item vanishes on force-quit.
- **Cause:** UI confirmed before durable persistence or server ack.
- **Diagnosis:** kill immediately after save; inspect the outbox.
- **Recovery:** persist first; distinguish saved-locally, syncing, synced.

## Lost offline writes

- **Symptom:** queued edits disappear after restart or cache clear.
- **Cause:** in-memory queue, or the queue shares a cache that gets wiped.
- **Diagnosis:** restart mid-queue; inspect storage.
- **Recovery:** durable outbox keyed by account; exclude it from eviction.

## Duplicate mutations

- **Symptom:** two orders or comments from one user action.
- **Cause:** retry without idempotency.
- **Diagnosis:** compare client operation IDs with server rows.
- **Recovery:** client-generated key plus server deduplication; only retry when safe.

## Retry storm

- **Symptom:** reconnect triggers hundreds of requests, then rate limiting or battery drain.
- **Cause:** every screen retries, unlimited attempts, auth errors retried.
- **Diagnosis:** count requests in the first seconds after reconnect.
- **Recovery:** global concurrency limit, backoff with jitter, error classification.

## Stale overwrite

- **Symptom:** another device's edit is silently lost.
- **Cause:** last-write-wins with no conflict surface.
- **Diagnosis:** edit the same record on two devices offline.
- **Recovery:** version precondition, merge or user-visible resolution.

## Cross-account cache leak

- **Symptom:** user B sees user A's invoices after switching.
- **Cause:** shared cache keys, no wipe on logout.
- **Diagnosis:** A → logout → B; search all screens and logs.
- **Recovery:** scope by account, wipe on logout, treat as a security incident.

## Tombstone gap

- **Symptom:** deleted items reappear after sync.
- **Cause:** merging additions only.
- **Diagnosis:** delete on device A, sync B.
- **Recovery:** carry deletions or a change token.

## Pagination duplication

- **Symptom:** repeated items when flinging to the end.
- **Cause:** offset pagination with concurrent inserts.
- **Diagnosis:** insert while paging.
- **Recovery:** stable cursor; deduplicate by ID.

## Sensitive data at rest

- **Symptom:** token or PII readable in the database, logs or backup.
- **Cause:** plain storage, verbose logging, backup not excluded.
- **Diagnosis:** inspect the file and log output.
- **Recovery:** encrypt, redact, exclude backups, rotate exposed secrets.

## Migration failure

- **Symptom:** crash on launch after an update, or a wiped queue.
- **Cause:** non-transactional migration, outbox rewritten or dropped.
- **Diagnosis:** reproduce from an old database with queued writes.
- **Recovery:** back up, migrate in a transaction, preserve the outbox, fail closed.

## Storage blow-up

- **Symptom:** device storage fills, app slows.
- **Cause:** unbounded caches.
- **Diagnosis:** measure size by category.
- **Recovery:** budgets, LRU eviction, user-visible reset.

## Unverified claim

- **Symptom:** report says sync works offline.
- **Recovery:** mark unverified with the untested matrix cells; do not infer from code.

## Reporting template

Entity, operation ID, network condition, device/OS/build, expected vs observed, server duplicate count, queue state, fix status, untested combinations.
