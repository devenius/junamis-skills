# HTTP caching

## When to load this reference

Load when setting `Cache-Control`, validators or `Vary`; deciding between browser, CDN and client caches; debugging a stale or wrongly shared response; or defining service-worker caching.

## 1. Name the cache layer

| Layer | Controlled by | Best for | Main risk |
|---|---|---|---|
| Browser HTTP cache | Response headers | Repeat visits to the same URL | Users see stale or private data |
| Shared CDN/proxy | Response headers and CDN config | Public, cacheable GETs at scale | Cross-user leakage, purge delays |
| Service worker cache | Application code (Cache API) | Offline shell and explicit offline data | Stale app code, unbounded storage |
| Client memory cache | App or data library | Per-view, per-user data and dedup | Memory growth, identity leaks |

Each layer has its own freshness and invalidation. Adding a client cache in front of a correctly cached CDN response is usually waste; relying on the browser cache for data that must be fresh is a bug.

## 2. Cache-Control directives

| Directive | Meaning | Use | Trap |
|---|---|---|---|
| `max-age=N` | Fresh for N seconds in any cache | Public or private responses with a known lifetime | Too long for changing data |
| `s-maxage=N` | Freshness for shared caches; overrides `max-age` | CDN-controlled public data | Ignored by browser caches |
| `no-cache` | May store, must revalidate before reuse | Data that must be current but validates cheaply | Misread as "do not store" |
| `no-store` | Do not store in any cache | Sensitive or truly real-time responses | Removes offline and back/forward benefits |
| `private` | Only the browser cache may store | User-specific responses | Does not make the data safe to persist |
| `public` | Shared caches may store | Explicitly shareable responses | Dangerous with `Authorization` |
| `must-revalidate` | Once stale, revalidate; do not serve stale | Correctness-critical data | Adds a round trip when stale |
| `immutable` | Do not revalidate while fresh | Content-hashed assets | Wrong for mutable URLs |
| `stale-while-revalidate=N` | Serve stale for N seconds while refreshing | Tolerant lists and feeds | Needs a revalidation path that works |

`stale-while-revalidate` is an extension defined in RFC 5861, not core RFC 9111. Check that the CDN supports it before relying on it.

## 3. Freshness by data class

| Data | Header | Client cache |
|---|---|---|
| Hashed JS, CSS or font | `Cache-Control: public, max-age=31536000, immutable` | Not needed |
| Public catalogue | `Cache-Control: public, max-age=300, stale-while-revalidate=60` | Short stale time |
| Public detail page | `Cache-Control: public, max-age=60, must-revalidate` | Revalidate on focus |
| Authenticated profile | `Cache-Control: private, no-cache` | Keyed by user; short stale time |
| Balance or permission | `Cache-Control: no-store` | Never serve stale |
| Error response | `Cache-Control: no-store` | Do not cache errors |

If no explicit freshness is present, a cache may apply a heuristic, commonly based on `Last-Modified`. Do not rely on heuristics for correctness; send an explicit directive.

## 4. Validators and conditional requests

- The server sends `ETag` (strong or weak) and/or `Last-Modified`.
- The client repeats it as `If-None-Match` or `If-Modified-Since`.
- A `304 Not Modified` has no body; the cache reuses the stored representation and refreshes its metadata.
- `ETag` is precise; `Last-Modified` has one-second granularity and is a weak validator.
- A `200` with a new validator replaces the stored entry.

```http
GET /api/invoices/42 HTTP/1.1
If-None-Match: "v7-8f14e45f"

HTTP/1.1 304 Not Modified
ETag: "v7-8f14e45f"
Cache-Control: private, no-cache
```

`no-cache` plus a validator gives cheap revalidation. `no-store` gives none, so use it only when storing the body is unacceptable.

## 5. Vary and shared caches

`Vary` names the request headers that select the representation. If the server changes the body by `Accept-Language`, `Accept-Encoding` or a custom header, it must list that header; otherwise a shared cache can serve the wrong variant.

- `Vary: Accept-Encoding` is standard for compressed responses.
- `Vary: *` means the response cannot be reused; avoid it.
- A shared cache must not reuse a response to a request with `Authorization` unless the response explicitly permits it (`public`, `s-maxage` or `must-revalidate`); storage and reuse are separate rules. Prefer `private` for browser-only caching and `no-store` for sensitive responses, and check RFC 9111 section 3.5.
- Never reflect an unkeyed header into the body of a cacheable response: that is cache poisoning.
- Include tenant and locale in the URL or in a correctly declared `Vary`, not in a header the cache ignores.

## 6. Invalidation

- An unsafe method (`POST`, `PUT`, `PATCH`, `DELETE`) invalidates the effective request URI in a cache that stores it (RFC 9111 section 4.4). Do not assume every CDN implements this.
- Purge the CDN explicitly after a release when HTML references new assets.
- Use content-hashed filenames so a new deploy changes the URL instead of fighting the cache.
- Keep a short `max-age` on HTML entry points; keep a long one on hashed assets.
- Version API keys or response shapes when old clients can still call the endpoint.
- Invalidation is part of the deploy contract, not an afterthought.

## 7. Service worker boundary

- The Cache API is manual: nothing is cached unless code stores it, and nothing expires unless code deletes it.
- Name caches with a version (`static-v3`) and delete old caches in `activate`.
- Do not cache authenticated API responses unless the app has an explicit offline identity and storage policy.
- Do not let a service worker serve an old HTML shell that references deleted assets.
- Test the update path: deploy, reload twice, confirm the new version activates and old caches are gone.

## 8. Verification

```bash
curl -sI https://example.test/api/catalogue | grep -iE 'cache-control|etag|vary|age'
```

- Inspect the network panel for `200`, `304`, `from disk cache` and `from service worker`.
- Confirm that `Cache-Control`, `ETag`, `Vary` and `Age` match the intended policy.
- Switch user or tenant and confirm that no shared cache or persisted client cache serves the previous identity.
- Check that a mutation response or an explicit purge removes the stale view.
- Record hit ratio and latency before claiming a performance improvement.

## Checklist

- Every response class has an explicit freshness policy.
- Sensitive responses are `private` or `no-store`, and shared caches are not allowed to keep them.
- Validators exist where revalidation is expected.
- `Vary` covers every header that changes the representation.
- Deploy and mutation invalidation are defined.
- Service-worker caches are versioned, bounded and cleaned up.

## Sources

- MDN, *HTTP caching* (last modified 2026-08-14) and *Cache-Control* (2026-09-17), accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching and https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control
- MDN, *ETag* and *Vary*, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/ETag and https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Vary
- RFC 9111, *HTTP Caching*, June 2022, sections 3.5, 4.2, 4.4 and 5, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9111.html
- RFC 9110, *HTTP Semantics*, June 2022, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- RFC 5861, *HTTP Cache-Control Extensions for Stale Content*, May 2010, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc5861.html
