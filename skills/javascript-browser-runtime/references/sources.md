# Sources and browser compatibility evidence

## When to load this reference

Load when you need to check a browser API claim, record version/date evidence for a review, or decide whether a feature is safe to require in the project's declared matrix.

## Evidence standard

A browser compatibility claim needs:

1. the exact API or behavior;
2. the browser and version range;
3. the source and the date it was checked;
4. whether the project actually tested it.

A support table is evidence about availability, not proof that the behavior works in this application. Service workers, storage, bfcache and cross-origin isolation add configuration and context requirements that a version number does not capture.

## Primary standards

- **HTML Living Standard** — event loops, task/microtask ordering, rendering opportunities, workers, page lifecycle and storage APIs. https://html.spec.whatwg.org/multipage/webappapis.html (accessed 2026-12-07)
- **Fetch Standard** — request/response lifecycle, CORS integration, streams, abort behavior, `keepalive`. https://fetch.spec.whatwg.org/ (accessed 2026-12-07)
- **DOM Standard** — `AbortController`/`AbortSignal`, events and observer-adjacent primitives. https://dom.spec.whatwg.org/ (accessed 2026-12-07)
- **Storage Standard** — origin storage, quota and eviction concepts. https://storage.spec.whatwg.org/ (accessed 2026-12-07)
- **Streams Standard** — portable `ReadableStream`/`WritableStream` semantics and backpressure. https://streams.spec.whatwg.org/ (accessed 2026-12-07)
- **Service Workers** — worker lifecycle and fetch interception. https://w3c.github.io/ServiceWorker/ (accessed 2026-12-07)

## MDN pages checked

- *JavaScript execution model* (the old *Event loop* page redirects here), last modified 2026-11-02. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
- *Fetch API*, last modified 2026-06-08. https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
- *AbortSignal*, last modified 2026-09-01. https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal
- *Web Workers API*, last modified 2025-04-03. https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API
- *Storage API*, *IndexedDB API* and *CORS* (accessed 2026-12-07). https://developer.mozilla.org/en-US/docs/Web/API/Storage_API

## Browser-compat-data snapshot

Checked against `mdn/browser-compat-data` `main` at commit `8bb6ddcf654afac432e983fd77b8d13154efb023` (2026-12-07). These values are a snapshot; re-check if the project's matrix is older or newer.

| Feature | Chromium/Edge | Firefox | Safari |
|---|---|---|---|
| `AbortSignal.any()` | Chrome 116 | 124 | 17.4 |
| `AbortSignal.timeout()` | Chrome 124 (103–123 partial: reports `AbortError`) | 100 | 16 |
| `AbortSignal.throwIfAborted()` | Chrome 100 | 97 | 15.4 |
| `AbortSignal.reason` | Chrome 98 | 97 | 15.4 |
| `StorageManager.estimate()` | Chrome 61 | 57 | 17 |
| `StorageManager.persist()` | Chrome 55 | 57 | 15.2 |
| Long Tasks (`PerformanceLongTaskTiming`) | Chrome 58 | Not supported | Not supported |

Implications:

- Do not require `AbortSignal.any()` or `AbortSignal.timeout()` without a feature-detect and a tested fallback in older matrices.
- Do not branch on `error.name === 'TimeoutError'` alone; older `AbortSignal.timeout()` implementations reported `AbortError`.
- Long-task measurement is Chromium-only in this snapshot. Use a trace or user-facing timing elsewhere; do not present a long-task count as cross-browser evidence.
- `navigator.storage.persist()` is a request. Support for the method does not guarantee that storage will not be evicted.

## Feature-detection examples

```js
const hasAbortAny = typeof AbortSignal.any === 'function';
const hasAbortTimeout = typeof AbortSignal.timeout === 'function';
const hasStorageEstimate = typeof navigator.storage?.estimate === 'function';
const hasIdleCallback = typeof requestIdleCallback === 'function';
```

Detect the behavior you need, not the browser name:

- `AbortSignal.timeout` presence does not prove `TimeoutError` semantics; test the rejection name in the target browser.
- `new Worker(url, { type: 'module' })` may parse even when the built worker cannot load; test the built artifact.
- `indexedDB` presence does not prove that opening a database succeeds; handle `error`, `blocked` and `versionchange`.
- `navigator.storage.estimate` presence does not prove quota availability or persistence.

## Service worker and origin caveats

- Service workers require a secure context and are scoped by origin and path. A worker registered in development may not control the production scope.
- `CacheStorage` and `navigator.storage` are origin-scoped and may be partitioned by top-level site.
- Cross-origin isolation (`Cross-Origin-Opener-Policy` plus `Cross-Origin-Embedder-Policy`) is required for `SharedArrayBuffer` and some high-resolution timers; verify headers on the deployed response.
- CSP and Trusted Types are deployment policy. A working local page can fail in production because the policy differs.

## What this authoring revision verified

- The standards and MDN pages above were opened and their titles/dates recorded on 2026-12-07.
- Browser-compat-data was read at the commit above.
- No browser was executed, no performance trace was captured, and no benchmark number is claimed.
- The project's declared matrix, build pipeline and test browser versions remain authoritative. Record them in the review; do not infer them from this reference.

## Sources

- WHATWG standards linked above (Living Standards, accessed 2026-12-07).
- MDN pages linked above (dates as recorded).
- MDN browser-compat-data, commit `8bb6ddcf654afac432e983fd77b8d13154efb023` (2026-12-07): https://github.com/mdn/browser-compat-data
