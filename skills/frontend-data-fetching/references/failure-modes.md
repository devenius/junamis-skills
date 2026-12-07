# Frontend data-fetching failure modes

## When to load this reference

Load when data is stale, duplicated, missing, overwritten or leaked between users, or when retries and refetches behave unexpectedly. Use the diagnosis table to move from a symptom to a mechanism, then apply the smallest fix at that layer.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Old response replaces new | No abort or sequence check | Delay one request and resolve out of order | Abort the previous request; commit only the current id |
| Same endpoint called many times | Unstable key or dependency; no in-flight dedup | Log keys and call counts per render | Stable key; share one promise per key |
| Infinite refetch loop | Request updates state that retriggers it | Trace which state change starts the request | Remove the loop; key on stable inputs |
| Traffic spikes during an outage | Unbounded retries, no jitter | Compare error rate with retry volume | Cap attempts, add jitter, honour `Retry-After`, circuit-break |
| Duplicate record or charge | Retrying a non-idempotent write | Inspect the retry path and HTTP method | Idempotency key or no automatic retry |
| User B sees User A data | Cache key lacks identity, or persisted cache not purged | Switch users within one session | Scope by user and tenant; purge on sign-out |
| List stale after edit | Mutation does not invalidate related keys | Perform an edit and inspect cached keys | Invalidate exact and related keys |
| Cancel shows error | `AbortError` treated as failure | Navigate away mid-request | Detect abort; suppress error UI |
| Duplicate items after scroll | Offset pagination plus inserts; no id dedupe | Insert a row between page loads | Cursor pagination; dedupe by id |
| Old filter result appended | Stale page response not aborted | Change filter during load | Abort stale pages; reset the list |
| Refresh loop on `401` | Every `401` triggers a refresh | Count refresh calls for concurrent `401`s | Single-flight refresh; one attempt; sign out |
| Memory grows during a session | Unbounded cache or retained listeners | Heap snapshot; count cache entries | Entry limit, eviction, cleanup |
| XSS from a response field | Raw HTML injected into the DOM | Trace the sink for fetched strings | Render as text; approved sanitizer only |
| Works locally, stale for users | CDN or service worker holds an old response | Inspect response headers and SW cache | Purge or version; correct `Cache-Control` |

## Race and duplicate triage

1. **Reproduce with controlled timing.** Delay the first request and resolve the second first. If the UI ends on the first response, the race is confirmed.
2. **Log the key and the sequence.** Print the serialized key and a request id at start and commit. Two ids for one logical load means unstable inputs; one id committed twice means missing identity.
3. **Check the dependency list.** A key built from an object or array recreated each render invalidates itself. Serialize primitives before caching.
4. **Separate dedup from caching.** Concurrent duplicates need a shared promise; repeats over time need a cache with a freshness policy. Fixing one does not fix the other.

## Cache isolation and privacy

- Include user, tenant and locale in every key that can change the response.
- Never persist a shared cache entry under a key without identity. An in-memory cache is still shared between accounts in the same tab after sign-out.
- Purge memory, `localStorage`, IndexedDB and service-worker caches on sign-out and on identity change.
- Shared HTTP caches must not reuse authenticated responses without explicit directives that permit it; storage and reuse are separate rules. `private` is for the browser cache, not a licence to persist.
- Keep tokens and personal data out of URLs, cache keys and analytics. Error logs must not capture response bodies.
- Test isolation by switching identity in one session and asserting that no previous value is rendered, read or replayed.

## Retry storms

A retry storm is a traffic problem caused by a UI policy.

- Confirm it by comparing failed request rate with retried request count. If retries scale with failures, the policy is amplifying the outage.
- Reduce attempts and add full jitter. Honour `Retry-After` for `429` and `503`.
- Stop retrying non-idempotent writes without an idempotency key.
- Pause non-essential polling and prefetching while the service is degraded.
- Add a circuit breaker or a global "service unavailable" state that requires a user action to resume.
- Do not "fix" a storm by lengthening the spinner; that hides the load without reducing it.

## Recovery order

1. **Stop the unsafe action.** Do not retry a destructive or non-idempotent operation to see whether it works.
2. **Preserve evidence.** Capture the request URL without secrets, the status, relevant headers, timings and request count. Do not paste tokens or customer data.
3. **Reduce the case.** Remove unrelated components until one request and one consumer remain.
4. **Name the mechanism.** Key collision, missing cancel, missing sequence, unbounded retry, cache scope, or wrong cache layer. If you cannot name it, you are not ready to fix it.
5. **Apply the smallest fix at the right layer.** Do not replace the data library to fix one unstable key, and do not add a client cache to hide a broken HTTP policy.
6. **Add the regression test.** It must fail before the fix and pass after: out-of-order resolution, abort without error, retry counts, mutation invalidation or identity switch.
7. **Re-run the broader checks.** Report request counts and any scenario that could not be exercised.

## Blocked work

Report `blocked` when:

- the harness cannot delay, abort or replay requests, so the race or retry path cannot be proven;
- the backend does not document idempotency, retryability or rate-limit headers;
- credentials, tenancy or authorization context is unavailable for the isolation test;
- production-only data or a shared environment would be required to reproduce the defect.

State what was attempted, the exact command or request, the missing contract or capability, the smallest decision needed and what remains unverified. Never replace a missing result with a claim based on a different environment.

## Sources

- MDN, *Using the Fetch API* (last modified 2025-08-20) and *AbortController* (2025-09-17), accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch and https://developer.mozilla.org/en-US/docs/Web/API/AbortController
- MDN, *Retry-After* (2025-11-21) and *429 Too Many Requests* (2026-06-22), accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After and https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429
- RFC 9111, *HTTP Caching*, June 2022, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9111.html
- TanStack Query v5, *Query Cancellation*, *Query Retries* and *Query Invalidation*, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation
- web.dev, *Offline data* (Learn PWA), accessed 2026-12-07: https://web.dev/learn/pwa/offline-data
