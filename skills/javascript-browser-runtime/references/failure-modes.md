# Browser runtime failure modes

## When to load this reference

Load when a browser symptom is known but the mechanism is not: jank, stale data, leaks, storage failures, worker stalls, cross-origin errors or lifecycle regressions. Use it to choose the diagnostic before editing code.

## Diagnostic sequence

1. Reproduce in the declared browser, not only in a unit-test environment.
2. Record the browser/version, the route, the user action and the release under test.
3. Classify the evidence: main-thread trace, network log, storage exception, worker error, console policy error or lifecycle event.
4. Identify the owner of the resource: task, request, listener, observer, worker, transaction or document lifetime.
5. Fix the owner, add a regression assertion, and re-run the same scenario.

Do not begin with a rewrite. Most browser-runtime failures are a missing abort, cleanup, bound or response check.

## Symptom, cause and recovery

| Symptom | Evidence to capture | Likely cause | Recovery | Verification |
|---|---|---|---|---|
| Page freezes during parse/sort | Performance trace; long tasks where supported | CPU work on the main thread | Move to a worker or yield between chunks | Input remains responsive during the operation; worker/termination is tested |
| Scroll or animation stutters | Trace; layout/paint timings | Forced synchronous layout or heavy handler | Batch reads/writes; passive listeners; reduce work per frame | No repeated layout thrash in the trace |
| UI shows an older search result | Network order and request start times | Race between responses | Abort the previous request and use a generation check | Slow first request cannot overwrite the newer result |
| Request updates UI after navigation/unmount | Network log after teardown | No abort; listener still live | Tie `AbortController` to the view lifetime | No request completes for the disposed view |
| Memory grows across navigations | Heap snapshot; retained nodes | Listener/observer/worker/cache retention | Remove listeners, disconnect observers, terminate workers, bound caches | Repeated open/close does not grow retained objects without limit |
| `QuotaExceededError` or storage missing | Exception name; storage estimate | Quota, private mode, eviction | Catch, fall back to memory, inform the user | Denial/quota simulation follows the documented fallback |
| IndexedDB open hangs or upgrade fails | `blocked`/`error` events; open tabs | Old connection holds the version | Close old connections; handle `versionchange`; retry open | Upgrade succeeds with another tab open or reports a clear blocked state |
| Worker never replies | Worker `error`/`messageerror`; message size | Exception, serialization failure or huge clone | Handle errors; transfer buffers; send compact data | Failure is surfaced; large payload is transferred or bounded |
| Both threads stall on worker message | Trace on both threads; payload size | Structured-clone copy of a huge object | Transfer an `ArrayBuffer` or batch a projection | Message latency stays within the measured budget |
| CORS error despite a server change | Console error; actual response headers | Wrong origin/method/header; credentials wildcard | Fix server policy or use a same-origin BFF | Preflight and actual request succeed with the intended credentials |
| `Refused to load` / `Refused to execute` | CSP report or console violation | CSP, Trusted Types or mixed content | Adjust the policy at the source; do not add `unsafe-inline` casually | Violation is gone and the intended resource loads |
| Back button reloads or loses state | `pageshow`/`pagehide`, `event.persisted` | `unload` handler or non-restorable state | Use `pagehide`; make restore idempotent | Back/forward restores without reloading or duplicating work |

## Main-thread block

**Diagnose:** capture a trace around the interaction. If the long task is parsing, sorting, compression, image manipulation or a large synchronous storage read, the work is CPU or blocking I/O on the main thread.

**Recover:** move CPU-bound work to a dedicated worker. If the work must stay on the main thread, split it into chunks and yield; do not use a promise that never yields between chunks. Replace large synchronous storage reads with IndexedDB or another async API.

**Do not:** wrap the same synchronous loop in `Promise.resolve()` and call it async. It still blocks.

## Stale responses and runaway requests

**Diagnose:** compare request start/completion order with the rendered query. A slow earlier response that resolves last is a race. A request that completes after teardown is a lifetime bug.

**Recover:** keep one controller per logical operation; abort it when a newer operation starts or the owner is disposed. Keep a monotonically increasing generation as a backstop and discard results that do not match the current generation.

**Verify:** delay the first response in a test, trigger the second request, and assert the first is aborted or ignored. Then navigate away and assert no UI update occurs.

## Listener, observer and worker leaks

**Diagnose:** use a heap snapshot or repeat a mount/unmount cycle and inspect retained objects. Long-lived callbacks that close over DOM nodes, buffers or request contexts are the usual cause.

**Recover:** use one teardown path. Remove listeners with the same capture value (or abort a shared signal), disconnect observers, terminate workers, revoke object URLs, clear timers and bound caches.

**Verify:** run the teardown path repeatedly and assert no handler runs afterwards; where practical, assert the worker is terminated and the observer no longer receives entries.

## Storage quota, denial and eviction

**Diagnose:** catch the actual exception (`QuotaExceededError`, `SecurityError`, `InvalidStateError`) and inspect `navigator.storage.estimate()` where available. Private browsing, blocked third-party storage and eviction produce different failures.

**Recover:** feature-test before writing; catch the write; fall back to memory; keep the last known good copy; tell the user what will not persist. For IndexedDB, handle `blocked` and `versionchange`, and close old connections. Do not silently delete unrelated data.

**Verify:** simulate a throwing storage adapter and a blocked open; the UI remains usable and the fallback is visible.

## Worker serialization and lifecycle

**Diagnose:** inspect message size and frequency. Structured clone copies by default; a large object stalls both threads. An unhandled worker exception may only appear in the worker's own console.

**Recover:** transfer `ArrayBuffer`/`MessagePort` where ownership allows; send only the fields the worker needs; batch updates; handle `error` and `messageerror`; terminate the worker when the owner goes away. A worker pool must have a bounded queue and a defined shutdown.

**Verify:** send a payload larger than the normal message size and assert it is transferred or rejected according to the design; terminate during work and assert no callback updates the UI.

## DOM XSS and unsafe sinks

**Diagnose:** search for `innerHTML`, `insertAdjacentHTML`, `outerHTML`, `document.write`, `srcdoc`, `javascript:` URLs and sanitizer bypasses. Confirm whether untrusted data reaches the sink.

**Recover:** use `textContent`/`createElement` for text; route rich content through the project's approved sanitizer; enforce CSP/Trusted Types as defense in depth; validate URLs against an allowlist. Do not treat client-side filtering as authorization.

**Verify:** add a hostile-string test at the sink and confirm it remains text, not executable markup; check the CSP report path.

## CORS and origin misconceptions

**Diagnose:** read the browser console and the actual response headers. A preflight failure, a missing `Access-Control-Allow-Origin`, a disallowed header/method and a credentialed wildcard are different problems.

**Recover:** correct the server's explicit origin, methods, headers and credentials policy, or use a same-origin backend-for-frontend. Keep TLS and origin checks intact.

**Do not:** add `Access-Control-Allow-Origin: *` with credentials, disable certificate validation, or route traffic through an open proxy. These are security regressions, not fixes.

## bfcache and page lifecycle

**Diagnose:** test back/forward navigation. A `beforeunload`/`unload` listener, an open IndexedDB connection, a held lock or an unclosed socket can prevent bfcache or break restore.

**Recover:** remove `unload` handlers; use `pagehide` for best-effort cleanup and `pageshow` (`event.persisted`) for restore. Make initialization idempotent so a restored page does not duplicate listeners or requests.

**Verify:** navigate away and back; assert no duplicate handlers, no stale data and no forced reload.

## Reporting blocked work

State what could not be exercised: the browser/version, the device/network profile, the service-worker state or the storage mode. A test that ran only in Node or only in Chromium is not evidence for the whole declared matrix. Report the gap as `unverified`, not as a pass.

## Sources

- WHATWG, *HTML Standard* (Living Standard, accessed 2026-12-07): https://html.spec.whatwg.org/multipage/webappapis.html
- WHATWG, *Fetch Standard* (Living Standard, accessed 2026-12-07): https://fetch.spec.whatwg.org/
- WHATWG, *Storage Standard* (Living Standard, accessed 2026-12-07): https://storage.spec.whatwg.org/
- MDN, *AbortSignal* (last modified 2026-09-01): https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal
- MDN, *Web Workers API* (last modified 2025-04-03): https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API
- MDN browser-compat-data, `main` branch (accessed 2026-12-07): https://github.com/mdn/browser-compat-data
