# Failure modes and recovery

## Wrong project deployed

**Signal:** production changed during a staging deploy.
**Cause:** alias drift or a missing `--project`.
**Check:** `firebase use`, deploy output, hosting release history.
**Recover:** redeploy the previous rules/index/function/hosting artifacts,
verify, then fix aliases and require explicit targets in CI.

## Rules broke clients

**Signal:** permission-denied spikes after release.
**Cause:** rules deployed before compatible client code, or a predicate the
query cannot satisfy.
**Check:** error codes, rules diff, emulator reproduction.
**Recover:** roll back rules immediately, reproduce, fix, retest, redeploy
with the client.

## Function retry storm

**Signal:** the same event processed repeatedly, rising bill.
**Cause:** non-idempotent handler plus retries.
**Check:** logs with event ids and write counts.
**Recover:** disable or cap instances, add an idempotency key and guard field,
set `retry: false` or bounded retries, redeploy.

## Cold starts

**Signal:** occasional high latency on low-traffic functions.
**Cause:** scale to zero and new instances.
**Check:** execution logs, instance counts.
**Recover:** reduce bundle and dependencies, set a justified minimum
instance count, move latency-critical work elsewhere.

## Hosting 404 or stale asset

**Signal:** a route or new asset is missing after deploy.
**Cause:** rewrite order, wrong `public` directory, or caching.
**Check:** `firebase.json`, deployed file listing, response headers.
**Recover:** fix rewrite order or build output, redeploy, purge or version
cache keys.

## Quota exhausted

**Signal:** writes or reads fail for everyone.
**Cause:** free tier exhausted or a runaway query.
**Check:** usage dashboard and recent changes.
**Recover:** stop the source, bound queries, wait for reset or enable billing
with approval, then add guardrails.

## Unexpected bill

**Signal:** cost spike without traffic growth.
**Cause:** egress, function invocations, retries, storage, or unbounded reads.
**Check:** billing breakdown by SKU, usage graphs.
**Recover:** cap instances, bound queries, remove listeners, set budgets,
review retention.

## Secret exposure

**Signal:** a key appears in source or logs.
**Cause:** committed config or verbose logging.
**Check:** repository and log scan.
**Recover:** rotate immediately, remove, use the secret manager, add a scan to
CI.

## Unsafe requests to refuse

- Deleting a project, site or database for a clean slate.
- Disabling App Check or opening rules on production to debug.
- Running tests with production credentials or data.
- Force-pushing or rewriting release history during an incident.

Offer a staged alternative, a time-bounded change with approval and rollback,
or stop and report the blocker with the exact missing access.

## Honest reporting

State the target, the exact commands run, their output, and what was not
verified. Never claim a deploy or test succeeded without evidence.
