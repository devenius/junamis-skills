---
name: frontend-data-fetching
description: "Design and review frontend data fetching: request keys, client and HTTP caching, cancellation, race handling, bounded retries, invalidation after mutations, pagination and offline behavior. Use when data is stale or duplicated, a slow response overwrites a newer one, retries amplify an outage, caches leak between users, mutations do not refresh related views, or fetch behavior must be made testable. Framework-independent; load a framework skill only for adapter details."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend data fetching

## Purpose and activation

Produce a predictable request lifecycle: one key per distinct resource, one in-flight request per key, a defined cache and freshness policy, cancellation when the consumer no longer needs the result, bounded retries only where safe, and invalidation that keeps related views consistent. The deliverable is a written policy plus tests for the race, failure and mutation paths.

Activate this skill when:

- A view shows stale data, duplicate requests or a response that overwrites a newer one.
- Retries, polling or reconnects create load spikes or infinite loops.
- A mutation succeeds but related lists, counts or detail views remain stale.
- Cache entries leak across users, tenants, locales or deploys.
- You must choose between HTTP caching, a client cache and a data-fetching library.
- Pagination, infinite scroll or prefetching duplicates or loses items.
- Fetch behavior needs deterministic tests for delay, abort, failure and retry.

## When not to use

- **Presenting loading, empty, error and optimistic states.** Use `frontend-feedback`; this skill supplies the lifecycle those states consume.
- **Where fetched data sits relative to other client state.** Use `frontend-state`.
- **Form validation and submission UX.** Use `frontend-forms`; this skill owns the request policy behind a mutation.
- **Backend idempotency, pagination contracts and error taxonomy.** Use `backend-http-api` and `backend-resilience`; the client cannot invent them.
- **Service worker and offline application architecture.** Use a PWA or `frontend-performance` skill (planned); this skill covers the fetch and cache boundary.
- **Authentication and authorization policy.** Use `authentication` and `authentication-authorization` (planned).
- **Framework-specific server rendering, server actions or loaders.** Use the detected `react`, `vue`, `angular`, `svelte` or `solidjs` skill for adapter details.
- **Generic HTTP debugging outside a frontend data path.** Use the relevant backend or networking skill.

## Project discovery

1. **Request inventory.** List every request: trigger, inputs, consumer, response shape, sensitivity, freshness requirement and whether it mutates.
2. **Existing data layer.** Is there a library (for example TanStack Query, SWR, Apollo, a framework loader) or hand-rolled fetch code? Record its version and defaults.
3. **Cache layers.** Browser HTTP cache, CDN, service worker, client memory cache, persisted cache. Note who controls each and what the current headers are.
4. **Identity and tenancy.** Which requests are user- or tenant-specific? How are credentials sent? Is any shared cache in the path?
5. **Failure contract.** Status codes, error body shape, retryability, rate-limit headers, correlation IDs, idempotency support.
6. **Consistency requirements.** Which views must update together after a mutation? What staleness is acceptable and for how long?
7. **Traffic patterns.** Polling, focus refetch, reconnect refetch, prefetch, infinite scroll, background sync.
8. **Test harness.** Ability to delay, abort, fail, replay and count requests; access to fake timers; a mock server or route interception.
9. **Acceptance criteria.** The observable freshness, recovery and traffic behavior that proves completion.

## Workflow

1. **Define the key before the request.** A key must include every input that changes the response: path, query, tenant, locale, user scope, pagination cursor and relevant headers. Serialize deterministically; object key order must not create duplicate entries.
2. **Choose the cache layer deliberately.** Use HTTP caching for shareable responses and client caching for per-user or per-view data. Do not add a client cache in front of a correctly cached CDN response without a reason, and do not rely on the browser cache for data that must be fresh.
3. **Set freshness per data class.** Classify each resource as immutable, slowly changing, user-specific or real-time. Define stale time, revalidation triggers and whether stale data may render. Record the decision; "default" is not a policy.
4. **Deduplicate in flight.** Concurrent consumers of the same key share one request. Only the owner of the key may start it, and every consumer receives the same result or error.
5. **Cancel when the result is no longer needed.** Create an `AbortController` per request, pass `signal` to `fetch`, abort on unmount, key change, newer request or timeout, and treat `AbortError` as cancellation rather than failure. Clean up listeners and timers.
6. **Handle races explicitly.** A slower earlier response must not overwrite a newer one. Abort the previous request and/or compare a request sequence before committing state. Do not rely on network ordering.
7. **Retry only safe failures.** Retry network errors, timeouts, `408`, `429` and selected `5xx` responses for idempotent requests. Do not retry `4xx` validation, authorization or not-found responses. Use capped exponential backoff with jitter and honor `Retry-After`. For non-idempotent mutations, retry only with an idempotency key or a server-provided status check.
8. **Bound concurrency and refresh triggers.** Do not refetch on every focus, reconnect or render. Coalesce triggers, skip hidden tabs where appropriate, and set a minimum interval. Avoid polling faster than the product needs.
9. **Invalidate after mutations.** On success, update or invalidate the exact affected key, then the related lists, counts and detail views. Prefer server-confirmed values. If you update optimistically, define rollback and reconcile with the next fetch.
10. **Handle pagination and streaming.** Use a stable cursor or offset, deduplicate by item ID, abort stale page loads when filters change, and keep previously loaded pages visible during a refetch. Do not append a page from an old filter to a new list.
11. **Validate the response at the boundary.** Do not trust the shape. Parse into the expected type, reject malformed payloads with a safe error, and never feed raw HTML into the DOM without sanitization.
12. **Verify and report.** Test delay, abort, race, retry, rate limit, auth expiry, mutation invalidation and cache isolation. Record commands, request counts and anything not exercised.

### Policy decision points

| Situation | Safe default | Alternative | Decide by |
|---|---|---|---|
| Public, cacheable GET | HTTP cache with explicit `Cache-Control` and validator | Client cache only | Whether a shared cache is allowed and how fresh the data must be |
| User-specific GET | Private client cache keyed by identity; `private`/`no-store` at the edge | Short-lived HTTP cache | Sensitivity and tolerance for staleness |
| Immutable asset or reference data | Long max-age with content hashing | Revalidate each load | Whether the URL changes with content |
| Transient failure | Bounded retry with backoff | Immediate error with manual retry | Operation safety and user impact |
| Non-idempotent mutation | No automatic retry; idempotency key if retry is needed | Server status-check endpoint | Whether the server can deduplicate |
| Focus/reconnect refetch | Revalidate stale keys with a minimum interval | No automatic refetch | Whether stale data could mislead an action |
| Pagination | Cursor with stable ordering | Offset for small, stable sets | Whether the underlying data changes between pages |
| Cache after deploy | Version or invalidate on release | Long-lived cache with revalidation | Risk of mixing old clients with new response shapes |

## Correctness, security and operations

- **Correctness.** One key, one in-flight request, one committed result. Include every response-changing input in the key. A mutation must not leave a related view silently stale. Timestamps from the client are not a substitute for server ordering.
- **Security.** Send credentials only to intended origins; understand `same-origin` versus `include` and the CORS implications. Protect state-changing requests against CSRF. Never put tokens or personal data in query strings. Treat every response as untrusted: validate shape and encode at the sink. Scope client caches by user and tenant, purge on sign-out, and never serve one user's cached response to another. Shared HTTP caches must not reuse authenticated responses without explicit, correct directives; prefer `private` or `no-store`. Guard against cache poisoning by respecting `Vary` and not reflecting unkeyed headers.
- **Privacy.** Error logs and analytics must not capture response bodies, tokens or personal data. Persisted caches need retention and deletion rules.
- **Accessibility.** Fetch state is announced through the feedback layer: keep existing content during refresh, do not move focus on completion, and announce errors once. Ensure a retry control is keyboard reachable and named.
- **Performance.** Avoid request waterfalls by parallelizing independent requests and prefetching on intent. Deduplicate, compress, paginate and request only needed fields. Measure LCP, INP and payload size with the project's tools; do not quote an unmeasured improvement. A client cache that grows without eviction is a memory leak.
- **Operations.** Cache directives and keys are part of the deploy contract. A response-shape change requires cache versioning or invalidation. Monitor error rate, retry volume, cache hit ratio and request latency; a retry storm is visible in traffic before it is visible in the UI.
- **Version-dependent advice.** `AbortSignal.timeout`, `fetch` keepalive, streaming APIs, library defaults and framework loaders vary by runtime and major version. Confirm the installed versions before naming an API or default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Stale response wins | Old data replaces new after fast navigation | Abort the previous request; commit only the current sequence |
| Duplicate requests | Same endpoint called several times per render | Share one in-flight promise per key; stabilize dependencies |
| Infinite refetch | Request triggers state that retriggers the request | Remove the state loop; key on stable inputs; coalesce triggers |
| Retry storm | Traffic multiplies during an outage | Cap attempts, add jitter, honor `Retry-After`, open a circuit |
| Retry of a failed write | Duplicate record or charge | Retry only with an idempotency key or status check |
| Cache key collision | Different filters or users share an entry | Include every input and identity scope; test isolation |
| Cross-user cache leak | User B sees User A's data | Scope and purge; never persist shared identity data |
| Mutation leaves stale UI | List or count does not update | Invalidate exact and related keys; test after mutation |
| Abort treated as error | Cancel shows an error toast | Detect `AbortError`; suppress terminal error UI |
| Pagination duplicates | Same item appears twice after scroll | Deduplicate by stable ID; use a stable cursor |
| Old page appended | Filter change mixes results | Abort stale page requests; reset the list on key change |
| Auth refresh loop | Every 401 triggers another refresh | Single-flight refresh; stop after one attempt; sign out |
| Unbounded cache | Memory grows during a session | Set entry limits, eviction and persistence policy |
| Raw HTML injected | XSS from a response field | Parse as data; sanitize only with an approved sanitizer |

If the server cannot distinguish retryable from terminal failures or does not support idempotency, record the gap and do not add automatic retries to the unsafe path. Report blocked verification when the harness cannot delay or abort requests.

## Verification and completion criteria

- **Key coverage:** tests prove that changing each input produces a different cache entry, and that equivalent inputs share one.
- **Cancellation:** navigate away or change a filter mid-request; the request is aborted, no state updates after abort, and no error is announced.
- **Race:** delay request A, resolve request B, then resolve A; B's data remains.
- **Retry policy:** for each failure class, assert the attempt count, delay growth, jitter presence and `Retry-After` handling. Use fake timers where possible.
- **Mutation consistency:** perform a mutation and assert that the detail, list, count and related views reflect the server-confirmed state.
- **Cache isolation:** switch user or tenant and assert no previous data is served from memory, storage or the service worker.
- **HTTP behavior:** inspect response headers with the browser network panel or `curl -sI <url>`; confirm `Cache-Control`, `Vary`, `ETag` and status codes match the policy. Do not test against production with real user data.
- **Traffic:** count requests during mount, focus, reconnect and polling windows; confirm the coalescing policy.
- **Evidence:** record the command, mock server or route interception, timings, request counts and anything not run.

Complete when every request has a documented key and freshness policy, cancellation and race tests pass, retries are bounded and safe, mutations invalidate consistently, caches are identity-scoped, and the report names any unverified backend contract.

## Related first-party skills

Load only what the task needs. Planned skills are marked `(planned)`; when one is unavailable, apply this skill's method and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `frontend-feedback` | Loading, empty, error or optimistic presentation is the visible problem | This skill owns the request lifecycle |
| `frontend-state` | Cache data is being copied into a global store or ownership is unclear | This skill owns the cache boundary |
| `frontend-forms` | The mutation is a form submission | This skill owns the request policy |
| `frontend-performance` (planned) | Waterfalls, payload size or Core Web Vitals are measured problems | This skill supplies fetch-level techniques |
| `frontend-accessibility` | A broader review of announcements and focus is needed | This skill supplies the lifecycle |
| `frontend-security` (planned) | Cache isolation, CSRF or response handling dominates | Add a security review |
| `react` (ready); `vue`, `angular`, `svelte`, `solidjs` (planned) | Framework loaders, server components or reactivity change the implementation | Adapter details only |
| `testing` (planned) | A test strategy or new test level is missing | This skill names the network scenarios |
| `security` | Credentials, CORS, CSRF or cache poisoning cross a trust boundary | Security owns the control decision |
| `performance` | A measured budget or profiling method is the missing input | Support only |

## External recommendations

None. No external skill is required, and none is bundled. Data-fetching libraries are project dependencies, not recommendations; select one only after discovery, and keep the policy independent of the library so it can be replaced. First-party fallback: this skill, its references, and the framework skill only for adapter behavior.

## Sources

- MDN, Using the Fetch API, last modified 2025-08-20; AbortController, 2025-09-17 — accessed 2026-12-07.
- MDN, HTTP caching, last modified 2026-08-14; `Cache-Control`, 2026-09-17; `Retry-After`, 2025-11-21; 429 Too Many Requests, 2026-06-22 — accessed 2026-12-07.
- RFC 9111, HTTP Caching, June 2022; RFC 9110, HTTP Semantics, June 2022 — accessed 2026-12-07.
- TanStack Query v5 documentation, Query Cancellation, Query Invalidation and Query Retries, accessed 2026-12-07. The installed major version must be confirmed.
- web.dev, Offline data (Learn PWA), accessed 2026-12-07.
- W3C, WCAG 2.2, Recommendation dated 12 December 2024, SC 4.1.3 Status Messages — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Request lifecycle](references/request-lifecycle.md) | Designing keys, deduplication, cancellation, race handling, pagination and cache lifetime |
| [Retries and invalidation](references/retries-and-invalidation.md) | Choosing retry classes, backoff, idempotency, auth refresh, mutation invalidation and optimistic reconciliation |
| [HTTP caching](references/http-caching.md) | Setting `Cache-Control`, validators, `Vary`, shared versus private caches, CDN and service-worker behavior |
| [Failure modes](references/failure-modes.md) | Diagnosing stale overwrites, retry storms, duplicate requests, cache leaks, pagination duplication and auth loops |
