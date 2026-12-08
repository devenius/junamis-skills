# Failure modes and recovery

## Query fails after deploy

**Signal:** `The query requires an index` with a console link.
**Cause:** composite index missing or deployed after the client.
**Check:** compare the query shape with `firestore.indexes.json`; run on the
emulator and a staging project.
**Recover:** add the index, `firebase deploy --only firestore:indexes`, wait for
the build, then verify the query. Roll back the client if needed.

## Permission denied on a valid-looking query

**Signal:** rules reject a list even though documents are visible individually.
**Cause:** rules cannot prove the query's result set.
**Check:** read the rule predicate and the query filters.
**Recover:** add the filter the rule checks, relax the rule to a provable
predicate, or restructure the data. Do not open the rule to debug.

## Permission denied on write

**Signal:** update rejected while create works.
**Cause:** `request.resource.data` validation written for the whole document.
**Check:** test create, update and delete separately.
**Recover:** use `diff().affectedKeys().hasOnly([...])` for update, validate
required fields on create.

## Rules too slow or denied by limits

**Signal:** denial after adding cross-document checks.
**Cause:** more than 10 (single) or 20 (multi-document) `get()`/`exists()`
calls.
**Check:** count accesses per operation.
**Recover:** denormalize the needed field, cache it in the document, or split
the request.

## Offline write lost or stale data shown

**Signal:** an old value reappears, or a local edit vanishes.
**Cause:** last-write-wins reconciliation; listener serving cache.
**Check:** disable network, inspect `fromCache`, compare two clients.
**Recover:** use transactions for dependent writes, server timestamps, and
show pending state in the UI.

## Transaction retries forever or fails

**Signal:** repeated callback execution or an abort.
**Cause:** contention, reads after writes, offline client, or long-running
work.
**Check:** logs, number of contending writers.
**Recover:** shorten the transaction, move side effects out, use
`FieldValue.increment`, retry with backoff, queue while offline.

## Unexpected bill

**Signal:** usage spikes without traffic growth.
**Cause:** unbounded list queries, always-on listeners, rules `get()` loops, or
a retry storm.
**Check:** Firestore usage dashboard, query logs, function invocations.
**Recover:** bound queries, paginate, remove listeners, denormalize, cap
functions, set budgets and alerts.

## Data corruption

**Signal:** documents missing fields or duplicated aggregates.
**Cause:** non-atomic multi-document update, or a function retry.
**Check:** compare with a backup/export.
**Recover:** restore from export/PITR if enabled, repair with an idempotent
script, then add a transaction or batch and a guard.

## Safe defaults

- Back up or export before destructive migrations.
- Deploy rules and indexes with the code that depends on them.
- Test offline and contention paths, not only the happy path.
- Never run a repair script against production without a dry run.
- Report unverified behavior instead of assuming it.
