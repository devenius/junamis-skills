# Failure modes and recovery

## Wrong project

**Signal:** data or rules change in a project nobody expected.
**Cause:** stale alias or default project.
**Check:** `firebase use`, `cat .firebaserc`, deploy summary.
**Recover:** restore the previous rules/index file or hosting release, fix
aliases, require an explicit `--project` in CI.

## Permissive rules

**Signal:** a user can read another user's document.
**Cause:** `request.auth != null`, a wildcard match, or a missing ownership
predicate.
**Check:** emulator test with two authenticated users and one anonymous one.
**Recover:** deny by default, scope the path, compare uid/tenant, validate
fields, and deploy after the tests pass.

## Missing index

**Signal:** a compound query fails after deploy with a link to create an index.
**Cause:** index not in `firestore.indexes.json`, or deployed after the client.
**Check:** diff the query shape against the index file.
**Recover:** add the index, deploy `--only firestore` before the client, verify
the query on the target project.

## Trigger loop

**Signal:** a function runs repeatedly and writes keep appearing.
**Cause:** the trigger writes to a collection that re-triggers it.
**Check:** invocation graph and document timestamps.
**Recover:** stop or disable the function, add a guard field or idempotency
key, bound retries, redeploy.

## Credential leakage

**Signal:** a service-account key or privileged token in a client bundle.
**Cause:** Admin SDK imported into client code or a key committed.
**Check:** scan build output and repository history.
**Recover:** rotate the key immediately, remove it, inject server-side, and add
a build check.

## Emulator confusion

**Signal:** tests pass but the app hits production, or vice versa.
**Cause:** SDK not connected to the emulator, or env check wrong.
**Check:** log the resolved host/port; assert in test setup.
**Recover:** connect every SDK, gate on an explicit environment flag, and fail
closed when the emulator is expected but absent.

## Offline surprises

**Signal:** a write disappears or an old value returns.
**Cause:** queued writes reconciled last-write-wins, or a listener served cache.
**Check:** disable network and observe `fromCache` metadata.
**Recover:** use server timestamps, transactions for dependent writes, and
surface pending state in the UI.

## Unsafe requests to refuse

- Setting rules to `if true` on a shared or production project.
- Disabling App Check to debug production.
- Deleting a project, site or database to "start clean".
- Using production data or credentials in a test.

Offer an emulator-only alternative, a time-bounded change with approval and a
rollback copy, or stop and report the blocker.

## Reporting blocked work

State what was inspected, what could not be verified, the exact missing
access or version, and the safest next step. Never present an unverified
configuration as working.
