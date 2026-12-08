# Failure modes: workers, cache, deploy and runtime

Diagnostics for `symfony-operations`. Confirm versions before applying a version-specific fix.

## Unconsumed queue

**Symptom:** Messages are dispatched but never handled; the queue grows.

**Detection:** Transport tooling shows depth > 0 with zero consumers; `ps` shows no worker; `debug:messenger` shows the routing.

**Recovery:** Start a supervised worker for the routed transport; alert on depth and consumer count. Check the worker log for a crash loop.

## Infinite retry

**Symptom:** One poison message retries forever and starves the queue.

**Detection:** Attempt count in the failure/transport metadata; repeated identical errors in the log.

**Recovery:** Bound `max_retries`, configure a `failure_transport`, and throw a permanent-failure exception for deterministic errors. Fix the cause before replay.

## Duplicate side effects

**Symptom:** A charge, email or shipment happens twice.

**Detection:** Redeliver a message deliberately in a test; look for repeated external side effects.

**Recovery:** Idempotency key + deduplication store; make the handler check before acting. At-least-once is unavoidable.

## Deploy/cache race

**Symptom:** 500s or mixed behavior right after a release; errors mention missing classes or stale templates.

**Detection:** Timing of errors against the deploy log; `opcache_get_status()`; release directory contents.

**Recovery:** Warm in the new release, switch atomically, reload PHP-FPM if OPcache does not validate timestamps, keep a rollback release.

## Cold cache every deploy

**Symptom:** Latency spike after each deploy; cache hit ratio resets.

**Detection:** `prefix_seed` default vs release path; cache keys change.

**Recovery:** Set a fixed `framework.cache.prefix_seed`; share `cache.app` across hosts.

## Worker memory growth

**Symptom:** Worker RSS climbs until OOM kill.

**Detection:** Process metrics over time; `--memory-limit` hits.

**Recovery:** Keep `--memory-limit`/`--time-limit`/`--limit`, fix leaks (detached entities, growing arrays), and let the supervisor recycle.

## Message contract break

**Symptom:** Old queued messages fail to deserialize after deploy.

**Detection:** Failure transport shows unserialize errors right after release.

**Recovery:** Make message changes backward-compatible (optional constructor args, defaults), drain before breaking changes, or version the message class and keep both handlers temporarily.

## Scheduler overlap

**Symptom:** The same recurring job runs twice.

**Detection:** Duplicate execution logs with timestamps.

**Recovery:** Use a lock store and a single scheduler worker; make the job idempotent.

## Secrets in logs

**Symptom:** A token, password or personal data appears in log output.

**Detection:** Log search/scanner; code review of log calls.

**Recovery:** Remove the log, rotate the secret, fix the call site, and add a test or lint rule.

## Unstable `APP_SECRET`

**Symptom:** Users are logged out or signed URLs break after deploy.

**Detection:** Compare the secret across releases and hosts.

**Recovery:** Set one stable secret from the environment/vault on all servers; do not regenerate per deploy.

## Reporting blocked work

If the broker, database or PHP binary is unavailable, report exactly which drill could not run. Never claim a worker consumed a message or a deploy rehearsal passed when it did not execute.
