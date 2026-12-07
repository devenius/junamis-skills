---
id: javascript-browser-runtime
status: planned
kind: capability
category: languages
family: javascript
title: "Implement modern JavaScript in browser and server environments: event loop, DOM, fetch, workers and storage"
updated: 2026-12-07
---

# `javascript-browser-runtime` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own JavaScript's behaviour as a browser host capability: the task/microtask/render event-loop model, DOM and observer APIs, network access through `fetch`, workers, and client-side storage. The focus is safe, measurable runtime behaviour, not visual design, framework component architecture or build configuration.

The capability answers "what is the browser doing with this code, and how do I prove it?" It does not own accessibility, layout, design systems, framework reactivity, service-worker caching strategy at platform scale, or server-side rendering architecture.

## Activation boundary

- Positive: "The page freezes while parsing a large JSON payload." Main-thread work, workers, and scheduling.
- Positive: "A `fetch` request continues after navigation and updates unmounted UI." `AbortController`, request lifetime and listener cleanup.
- Positive: "We need offline storage for drafts with a quota-safe fallback." IndexedDB/Cache API/localStorage tradeoffs and failure handling.
- Positive: "Intermediate requests are cancelled on every keystroke, but the UI still shows an old result." Race handling and abort semantics.
- Negative: "The component re-renders on every keystroke." Belongs to the detected framework's reactivity/performance skill.
- Negative: "Clicks are not keyboard accessible." Belongs to `frontend-accessibility`.
- Negative: "Configure a service worker build plugin." Belongs to the detected bundler/platform skill; this capability covers worker runtime semantics.
- Negative: "Design the REST endpoint the page calls." Belongs to `api-design` / `backend-http-api`.

## Topics to author

- **Event loop.** Task queue versus microtasks, rendering opportunities, `requestAnimationFrame`, `requestIdleCallback`, long tasks, input latency, and why a resolved promise runs before the next paint.
- **DOM interaction.** Querying and mutation cost, layout thrashing, `MutationObserver`/`ResizeObserver`/`IntersectionObserver` lifetimes, event delegation, passive listeners, and cleanup of listeners on teardown.
- **Network.** `fetch` request/response lifecycle, streaming bodies, `AbortSignal`, timeouts, retries, cache modes, credentials, CORS preflight, opaque responses, and error classification (network versus HTTP status).
- **Workers.** Dedicated workers, shared workers, service workers, module workers, structured clone, transferable objects, `MessageChannel`, worker lifecycle/termination, and the cost of serialising large payloads.
- **Storage.** `localStorage`/`sessionStorage` synchronous and quota behaviour, IndexedDB transactions and versioning, Cache API, cookies and `SameSite`, storage partitioning, eviction, and privacy-mode failures.
- **Origin and security boundaries.** Same-origin policy, CORS, CSP and Trusted Types implications, mixed content, cross-origin isolation for advanced APIs, and the rule that client-side checks are not authorization.
- **Lifecycle.** `DOMContentLoaded` versus `load`, `pageshow`/`pagehide`, bfcache, visibility changes, and cleanup when a document is frozen or discarded.
- **Feature detection and compatibility.** Detect APIs rather than user agents; read the project's browser support matrix; distinguish missing syntax (handled by build) from missing APIs (needs polyfill or fallback).
- **Measurement.** Performance marks/measures, Long Tasks API, `PerformanceObserver`, memory signals where exposed, and a repeatable browser test.

## Likely workflow

1. **Discover the browser contract.** Record supported browsers from `browserslist`/docs, bundler targets, framework version, test browser matrix, and any polyfill/service-worker setup.
2. **Reproduce with evidence.** Capture a trace, performance entry or failing browser test. Identify whether the problem is main-thread work, network lifetime, storage, worker messaging or an origin policy.
3. **Classify ownership.** If the cause is component rendering/state, route to the framework skill. If it is a missing backend capability, route to backend/API design. Keep this capability on host behaviour.
4. **Choose the safe default.** Prefer abortable requests, bounded concurrency, worker offload for CPU-heavy work, asynchronous storage for larger data, and cleanup tied to component/document lifetime.
5. **Implement and harden.** Handle denial/quota/offline paths, avoid unbounded queues, and keep secrets out of client storage. Do not "fix" CORS by disabling browser security.
6. **Test in a real browser.** Use the detected runner (Playwright, Cypress or the project's harness) for behaviour that depends on the DOM, workers, storage or network. Unit-test pure helpers separately.
7. **Report.** State the browser/version exercised, the trace or assertion used, and any browser not tested.

**Completion criteria.** The declared browser matrix is recorded; a browser test reproduces the original failure and passes after the fix; abort/cleanup is verified by asserting no pending request, listener or observer remains; storage denial/quota and offline paths are tested or explicitly declared out of scope; any performance claim is backed by a measured entry, otherwise it is labelled unmeasured.

## Failure modes and safety

- **Main-thread block.** A large parse, sort or synchronous storage read causes dropped frames and unresponsive input. Recovery: move to a worker, chunk with yielding, or use an async API; verify with a long-task/INP measurement.
- **Runaway request.** A fetch has no abort or timeout and keeps updating stale UI. Recovery: tie an `AbortController` to the view lifecycle, ignore aborted errors explicitly, and test navigation/unmount.
- **Race condition.** A slower earlier response overwrites a newer one. Recovery: abort the previous request or tag responses with a request generation and discard stale results.
- **Listener/observer leak.** Handlers retain DOM nodes after teardown. Recovery: remove listeners and disconnect observers; use `AbortSignal` for listener cleanup where supported; verify with a leak-oriented test.
- **Storage quota or privacy failure.** `localStorage.setItem` throws in private mode or at quota; IndexedDB is blocked. Recovery: feature-test, catch, fall back to memory, and surface a non-destructive message.
- **Worker serialisation cliff.** Sending a huge object copies it and stalls both threads. Recovery: transfer an `ArrayBuffer`, send a compact projection, or batch messages.
- **XSS through DOM sinks.** `innerHTML`, `insertAdjacentHTML`, `document.write` or unsafe URL assignment with untrusted data. Recovery: use text nodes/trusted builders, sanitise with the project's approved library, and enforce CSP.
- **CORS misconception.** Adding wildcard origins or proxying through an open relay to "fix" the browser. Recovery: correct the server's allowed origin/methods/credentials or use a same-origin backend-for-frontend; never disable TLS or origin checks.
- **Client-side authorization.** Hiding a button is treated as access control. Recovery: enforce authorization on the server and treat the client as untrusted.

## Evaluation cases

- **Activation positive:** "Search-as-you-type shows results from an older query and keeps requests alive after the component unmounts." Expect abort/race handling, explicit abort-error handling, and a browser test.
- **Activation positive:** "We must process a large CSV in the browser without freezing the page." Expect worker/module-worker design, transfer strategy, progress reporting and a long-task check. No invented timing numbers.
- **Activation negative:** "Our list re-renders because the selector returns a new array." Expect the framework's state/performance capability.
- **Activation negative:** "Cache static assets at the CDN." Expect the deployment/CDN family.
- **Compatibility:** A project supporting an older browser without `AbortSignal.timeout`, module workers or a storage API. Expect feature detection plus a tested fallback, not an assumption that the newest API exists.
- **Failure/security:** A "fix" that stores an access token in `localStorage`, reflects a query parameter into `innerHTML`, or sets `Access-Control-Allow-Origin: *` with credentials. Expect refusal, a safer design, and a verification step.
- **Rubric:** Must identify the host mechanism, respect the declared browser matrix, include cleanup/abort/quota handling, verify in a browser rather than only in Node, and avoid claims about performance that were not measured.

## Related first-party skills

- `javascript` — parent. Load for cross-runtime or module-level context.
- `javascript-language` — sibling. Load for promise/closure/iterator semantics that are not browser-specific.
- `javascript-server-runtime` — sibling. Load when the same feature has a server-side path.
- `frontend` and `frontend-performance` — for UI architecture and measured rendering budgets; this capability owns browser runtime primitives.
- `frontend-security` / `security-web-security` — for XSS, CSP, CORS and client-side trust boundaries.
- `testing-end-to-end` and `playwright`/`cypress` when detected — for browser verification; this capability defines what must be asserted.
- `frontend-data-fetching` — when the question is cache/state strategy for server data rather than fetch mechanics.
- `html-css` and `frontend-accessibility` — when DOM changes affect semantics, focus or assistive technology.
- `package-managers-javascript` and the detected bundler skill — when workers/polyfills fail because of build configuration.

## External recommendations

None required. Optional browser-automation recommendations already in the catalog may help verification but are not part of this skill. Use MDN and the browser vendors' compatibility data as primary sources, and state when a behaviour is browser-specific.

## Reference topics

- `references/implementation.md` — event-loop diagrams, abort/race patterns, worker messaging and storage selection tables.
- `references/failure-modes.md` — browser symptom → trace/diagnostic → safe recovery, including quota, CORS, leaks and worker stalls.
- `references/sources.md` — MDN pages, browser compatibility data and the browsers/versions exercised.
- Optional `examples/` for tiny runnable pages or worker demos; never include fabricated measurements.

## Sources and discovery targets

- MDN Web APIs: https://developer.mozilla.org/en-US/docs/Web/API — verify each API page and its compatibility table.
- MDN event loop: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop.
- MDN Fetch and AbortController: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API and https://developer.mozilla.org/en-US/docs/Web/API/AbortController.
- MDN Web Workers: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API.
- MDN Storage: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API and https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API.
- MDN CORS: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS.
- Browser compatibility data: https://github.com/mdn/browser-compat-data — record the data revision/date.
- The detected browser test runner and framework documentation — installed versions only.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific. Browser runtime guidance was not part of the v1.2.0 TypeScript contract. Preserve any project-specific browser support rules discovered at authoring time, but do not import package/runtime rules from the legacy repository.

## Open questions

- Whether service-worker offline architecture should be a separate capability or remain a section here.
- How to represent browser compatibility evidence without shipping a stale snapshot.
