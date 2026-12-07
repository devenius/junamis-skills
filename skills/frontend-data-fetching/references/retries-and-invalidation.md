# Retries and invalidation

## When to load this reference

Load when a failure needs a retry policy, a retry loop is amplifying an outage, a mutation leaves related views stale, or an optimistic update needs rollback and reconciliation.

## 1. Classify before retrying

| Outcome | Retry automatically? | Notes |
|---|---|---|
| Network error, DNS or connection reset | Yes, idempotent requests only | The request may not have reached the server |
| Timeout | Yes, idempotent only | Distinguish a user abort |
| `408 Request Timeout` | Yes | The server did not receive the full request |
| `429 Too Many Requests` | Yes, after `Retry-After` | Otherwise you deepen the limit |
| `500`, `502`, `503`, `504` | Yes, bounded | `501` and `505` are terminal |
| `400`, `409`, `422` | No | Fix the request |
| `401` | Once, through a single refresh flow | Then sign out; never loop |
| `403`, `404` | No | Permission or absence is terminal |
| `AbortError` | No | Intentional cancellation |
| Parse or schema error | No | Retrying returns the same bad shape |

Retrying a non-idempotent `POST` can duplicate a charge or record. Retry it only with an idempotency key that the server enforces, or not at all.

## 2. Bound the budget

Use capped exponential backoff with jitter:

```ts
function delayFor(attempt: number, base = 500, cap = 30_000) {
  const exponential = Math.min(cap, base * 2 ** attempt);
  return Math.random() * exponential; // full jitter
}
```

| Attempt | Ceiling before jitter | With cap 30 s |
|---|---|---|
| 1 | 1 s | 0–1 s |
| 2 | 2 s | 0–2 s |
| 3 | 4 s | 0–4 s |
| 4 | 8 s | 0–8 s |
| 5 | 16 s | 0–16 s |
| 6 | 32 s | 0–30 s |

- Cap the number of attempts, often 2–3 for interactive reads and fewer for writes.
- Jitter prevents synchronised clients from retrying in lockstep.
- Honour `Retry-After` when present: it is either delta-seconds or an HTTP-date. Do not retry earlier; clamp absurd values to a local maximum and surface the wait.
- Stop when offline, when the tab is hidden and the work is not required, or when the same key has already failed terminally.
- A retry storm is visible in request volume before it is visible in the UI. If error rate and retry volume rise together, reduce attempts and add a circuit breaker rather than more retries.

## 3. Idempotency

RFC 9110 defines `GET`, `HEAD`, `PUT`, `DELETE`, `OPTIONS` and `TRACE` as idempotent; `POST` is not. Idempotency means the intended effect of multiple identical requests equals one request, not that the response body is identical.

For a retryable write:

- Generate an idempotency key per logical operation, not per attempt.
- Send it in a header the server documents, for example `Idempotency-Key`.
- Keep the same key and body across retries.
- Define the server's conflict behaviour: replay the stored response, or reject with a documented status.
- Do not put the key in a query string, where it leaks into logs and caches.

If the server has no idempotency support, remove automatic retries from the write path and offer a manual, user-initiated retry.

## 4. Authentication refresh

A `401` is not a normal retry.

- Refresh once, in a single-flight promise shared by all callers.
- Queue requests that arrive during the refresh; replay at most once after success.
- If refresh fails, clear the session and sign out; do not retry the original request.
- Never treat `403` as an expiry; it is a permission decision.
- Exclude the refresh endpoint itself from the interception to avoid recursion.
- Test concurrent `401`s and assert that only one refresh request is made.

## 5. Invalidate after a mutation

On a successful mutation, update the exact resource, then every view that derives from it.

| Mutation | Update or invalidate | Also check |
|---|---|---|
| Create item | Item detail, list page(s), total count | Filtered lists the item may enter |
| Update item | Item detail, affected list rows, aggregate counts | Summary widgets and badges |
| Delete item | Remove detail, lists, counts | Selected row and open editor |
| Bulk action | Every affected detail, all lists, counts | Partial-failure result |
| Settings change | Settings, dependent features, session claims | Other tabs via a storage event if supported |

- Prefer server-confirmed values over locally invented ones.
- Invalidate by key prefix for list pages only when the server cannot return the exact affected rows.
- If you update optimistically, keep the mutation pending until the server confirms and reconcile the response with the cache.
- Invalidate after the mutation resolves, not when the button is clicked.
- A mutation that succeeds but leaves a related view stale is an incomplete implementation, not a polish item.

## 6. Optimistic updates

1. Cancel in-flight reads for the affected key so an old response cannot overwrite the optimistic value.
2. Snapshot the previous cache value.
3. Apply the optimistic value.
4. On success, replace it with the server response or invalidate.
5. On failure, restore the snapshot and show the error.
6. Revalidate related keys.

Use optimistic updates only when the operation is reversible in the UI and the server is idempotent or the user can retry. Use pessimistic updates for payments, destructive actions and anything authorization-sensitive.

## 7. Verify

- Assert the attempt count for each failure class, with fake timers.
- Assert that delays grow, are capped and include jitter. Do not assert an exact random value.
- Assert that `Retry-After` is honoured for `429` and `503`.
- Assert that an aborted request is not retried.
- Assert that a mutation refreshes detail, list, count and related view.
- Assert that an optimistic failure restores the previous value exactly.
- Assert that concurrent `401`s produce one refresh.

## Checklist

- Retry classes are explicit and non-idempotent writes are excluded.
- Attempts, cap and jitter are configured; `Retry-After` is honoured.
- Idempotency keys are stable per logical operation and server-enforced.
- Auth refresh is single-flight, one attempt and fails closed.
- Every mutation names its exact and related keys.
- Optimistic updates have rollback and reconciliation tests.

## Sources

- MDN, *Retry-After* (last modified 2025-11-21) and *429 Too Many Requests* (2026-06-22), accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After and https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429
- RFC 9110, *HTTP Semantics*, June 2022, section 9.2.2 (idempotent methods) and section 15 (status codes), accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- RFC 9111, *HTTP Caching*, June 2022, section 4.4 (invalidation), accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9111.html
- TanStack Query v5, *Query Retries* and *Query Invalidation*, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/query-retries and https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation
- web.dev, *Offline data* (Learn PWA), accessed 2026-12-07: https://web.dev/learn/pwa/offline-data
