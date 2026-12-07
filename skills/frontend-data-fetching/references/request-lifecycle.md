# Request lifecycle

## When to load this reference

Load when you are designing request keys, deciding whether two consumers share a request, adding cancellation, fixing a response that overwrites a newer one, classifying freshness, or implementing pagination. Load it before choosing a library: the library is replaceable, the lifecycle rules are not.

## 1. Define the key before the request

A key is the identity of a cached result. If two different resources can produce the same key, one will be shown for the other. If one resource produces two keys, it will be fetched twice.

Include every input that changes the response:

| Input | Example | Why it belongs |
|---|---|---|
| Origin and path | `/api/invoices` | Different resources |
| Query parameters | `?status=open&page=2` | Filter and pagination |
| Identity scope | `user:42`, `tenant:acme` | Prevents cross-user reuse |
| Locale and currency | `locale=de-DE` | Server copy or formatting |
| Representation | `Accept: application/json` | Different response bodies |
| Cursor or offset | `cursor=eyJpZCI6...` | Page identity |
| Version | `schema=3` | Deploy changes the shape |

Serialize deterministically: sort object keys, drop `undefined`, normalise arrays and encode values. `JSON.stringify({a:1,b:2})` and `JSON.stringify({b:2,a:1})` are different strings for the same request.

```ts
function requestKey(parts: Record<string, string | number | undefined>) {
  return Object.entries(parts)
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
}
```

Do not put credentials or personal data in a key if the key is logged or persisted. Use an opaque user or tenant id.

## 2. Deduplicate in flight

Two components that mount together must share one request for the same key. The simplest correct cache is a map from key to promise, removed in `finally` so a failure is not cached forever.

```ts
const inFlight = new Map<string, Promise<Response>>();

export function getJSON(key: string, url: string, signal?: AbortSignal) {
  const existing = inFlight.get(key);
  if (existing) return existing;
  const request = fetch(url, { signal }).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response;
  });
  inFlight.set(key, request);
  const cleanup = () => inFlight.delete(key);
  void request.then(cleanup, cleanup);
  return request;
}
```

Rules:

- Only the owner of the key starts the request; every consumer receives the same promise.
- Delete the entry on settle. Caching a rejection turns one transient failure into a permanent one.
- Deduplication is not caching: it removes concurrent duplicates, not repeats over time.
- If one consumer aborts, do not abort the shared request for everyone unless the request is scoped to that consumer. Use a per-consumer signal wrapper or ref-count subscribers.

## 3. Cancel when the result is no longer needed

Create one `AbortController` per logical request and pass `signal` to `fetch`. Abort on unmount, key change, a newer request, navigation or timeout; then treat the rejection as cancellation.

```ts
const controller = new AbortController();
const timeout = setTimeout(
  () => controller.abort(new DOMException("timeout", "TimeoutError")),
  10_000,
);
try {
  const response = await fetch(url, { signal: controller.signal });
  // ...
} catch (error) {
  if (error instanceof DOMException && error.name === "AbortError") return;
  throw error;
} finally {
  clearTimeout(timeout);
}
```

- `fetch` rejects with a `DOMException` named `AbortError` when the signal aborts. A `TimeoutError` from `AbortSignal.timeout` is distinct; treat it as a retryable failure, not a user cancellation.
- Do not show an error toast for an intentional abort.
- Clear timers, listeners and subscriptions in the same place you create them.
- `AbortSignal.timeout(ms)` and `AbortSignal.any([...])` are convenient but are not available in every supported browser or runtime. Feature-detect or use a manual controller where the support matrix requires it.

## 4. Handle races explicitly

Network completion order is not request order. A response for query `a` can arrive after a response for query `b` and overwrite it.

Use both defences:

1. Abort the previous request for the same consumer.
2. Compare a monotonically increasing request id, or the current key, before committing state.

```ts
let sequence = 0;
async function load(key: string) {
  const id = ++sequence;
  const data = await fetchJSON(key);
  if (id !== sequence) return; // a newer load exists
  setData(data);
}
```

Do not rely on `await` order, client timestamps or "the server is fast". Tests must resolve requests out of order.

## 5. Classify freshness

Decide per resource, not per app, and write the decision down.

| Class | Example | Client policy | HTTP policy | May render stale? |
|---|---|---|---|---|
| Immutable | Hashed asset, published PDF | Cache indefinitely | `max-age=31536000, immutable` | Yes |
| Slowly changing | Catalogue, plan list | `staleTime` 5–15 min | `max-age=300, stale-while-revalidate=60` | Yes, with revalidation |
| User-specific | Profile, orders, balances | Short stale time, keyed by user | `private, no-cache` or `no-store` | Briefly, if labelled |
| Real-time | Chat, presence, live price | No stale render; stream or short poll | `no-store` | No |

"Default" is not a policy. Record the stale time, the revalidation triggers and whether stale data may be shown while a request is in flight. Coalesce focus and reconnect triggers and enforce a minimum refetch interval so a tab switch cannot create a burst.

## 6. Bound the cache

- Set a maximum number of entries and evict least-recently used entries.
- Define how long unused data survives (`gcTime` in TanStack Query) and whether it is persisted.
- Scope every cache by user and tenant. Purge on sign-out and on identity change.
- Version the key or storage schema when the response shape changes across deploys.
- A cache without eviction is a memory leak; a persisted cache without retention is a privacy problem.

## 7. Pagination and streaming

- Use a stable cursor rather than an offset when rows can be inserted or deleted between pages.
- Deduplicate appended items by a stable id; the same row can legitimately appear on two pages after a write.
- Abort stale page requests when filters or sort change, and reset the list before loading page one.
- Keep already loaded pages visible during a background refetch; do not flash an empty list.
- For infinite scroll, record the cursor per page and stop when the server returns no next cursor.

## 8. Lifecycle checklist

- Every request has a key covering path, query, identity, locale, representation and cursor.
- Equivalent inputs share one in-flight request; concurrent consumers receive the same result.
- Cancellation reaches `fetch`, and `AbortError` is not reported as a failure.
- A slower earlier response cannot overwrite a newer one, proven by an out-of-order test.
- Freshness is documented per resource with a stale time and revalidation trigger.
- The cache has entry limits, eviction, identity scoping and a deploy-version rule.
- Pagination deduplicates by id, resets on key change and aborts stale pages.

## Sources

- MDN, *Using the Fetch API* (last modified 2025-08-20) and *AbortController* (2025-09-17), accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch and https://developer.mozilla.org/en-US/docs/Web/API/AbortController
- MDN, *AbortSignal.timeout()* static method, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static
- RFC 9111, *HTTP Caching*, June 2022, sections 4 (constructing responses from caches) and 5.2 (freshness), accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9111.html
- TanStack Query v5, *Query Cancellation* and *Query Keys*, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation
- web.dev, *Offline data* (Learn PWA), accessed 2026-12-07: https://web.dev/learn/pwa/offline-data
