---
name: javascript-browser-runtime
description: "Diagnose and fix browser-host JavaScript behavior: event-loop and main-thread work, DOM and observer lifetimes, fetch cancellation and races, workers, client storage, origin policy and page lifecycle. Use when browser code freezes, leaks, shows stale data, fails across origins, or must work across a declared browser matrix; not for visual design, accessibility policy, framework reactivity or backend API design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: javascript
  category: languages
  kind: capability
---

# JavaScript browser runtime

## Purpose and activation

Produce a browser-runtime change whose behavior is demonstrated in a real browser, not inferred from server-side JavaScript. The capability answers "what is the browser doing with this code, and what evidence proves the fix?" It owns the host mechanisms, not the UI design or the backend contract.

Activate when:

- The page stutters or freezes during parsing, sorting, rendering or a large synchronous storage read.
- A `fetch` continues after navigation, updates unmounted UI, or an older response overwrites a newer one.
- A listener or observer is suspected of retaining DOM nodes after teardown.
- Drafts or offline data need a quota-safe storage choice with a denial/eviction path.
- A worker, service worker or message channel must be designed, debugged or terminated safely.
- A cross-origin request, CORS preflight, CSP/Trusted Types policy or page-lifecycle event is the failure.
- A compatibility claim must be checked against the project's declared browser matrix.

## When not to use

- **Framework reactivity, state, hydration or component rendering.** Use the detected framework skill; this capability owns browser primitives, not component architecture.
- **Visual design, layout, focus, semantics or assistive-technology policy.** Use `html-css` and `frontend-accessibility` (both planned).
- **Bundler, polyfill or service-worker build configuration.** Use the detected bundler/platform skill. This capability covers worker runtime semantics, not the cache architecture.
- **Backend endpoint, API contract or CDN cache policy.** Use `api-design` / `backend-http-api` and the deployment skill.
- **A pure language defect** that reproduces in a plain module with no DOM or browser API. Use `javascript-language`.
- **Server-side streams, file I/O or module resolution.** Use `javascript-server-runtime`.
- **Security review of XSS, authorization or secret handling as the primary task.** Use `security` / `security-web-security` (planned); this capability supplies the browser mechanism and safe default.

## Project discovery

Establish these before changing code. Record observed facts and mark unknowns.

| Area | Evidence to collect |
|---|---|
| Browser matrix | `browserslist` config or support document, analytics, test-browser list, CI browser images. Record exact versions. |
| Build and delivery | Bundler target, transpiler, polyfill entry, module-worker support, service-worker registration and update path. |
| Framework and tests | Framework version, browser runner (`playwright`, `cypress`, project harness), unit-test environment, CI commands. |
| Origin and policy | Page origins, API origins, credentials mode, CORS headers, CSP, Trusted Types, COOP/COEP, mixed-content constraints. |
| Storage | Data size and sensitivity, retention, multi-tab access, offline need, expected quota, privacy-mode behavior. |
| Lifecycle | Navigation, bfcache, visibility, freeze/resume, service-worker updates, teardown and unsaved work. |
| Acceptance | The observable behavior, the browser/version where it must hold, and the evidence that will prove it. |

Read-only discovery commands; run only when the corresponding files/tools exist:

```bash
node -p "JSON.stringify(require('./package.json').browserslist, null, 2)"
rg -n '"browserslist"|playwright|cypress|web-test-runner' package.json .github 2>/dev/null
rg -n "new Worker|localStorage|indexedDB|fetch\(|new (Mutation|Resize|Intersection)Observer" src
```

## Workflow

1. **Classify the mechanism.** Decide whether the cause is main-thread scheduling, network lifetime, DOM/observer lifetime, storage, worker messaging, origin policy or page lifecycle. If it is component rendering/state, route to the framework skill and stop.
2. **Reproduce with evidence.** Capture a browser trace, `PerformanceObserver` entry, failing browser test, network log or storage exception. State the browser and version. Do not substitute a Node test for a browser behavior.
3. **Find the owner of the work.** Identify which task or event creates the work, which API owns the resource, and what cancels or closes it. Most "random" browser bugs are an unowned promise, listener or handle.
4. **Choose the safe default.** Prefer abortable requests, bounded concurrency, worker offload for CPU-heavy work, asynchronous storage for larger data, and cleanup tied to component/document lifetime.
5. **Implement narrowly.** Keep the fix at the failing host boundary. Do not combine a storage migration, a renderer rewrite and a CSP rollout in one change.
6. **Harden the edge paths.** Handle abort, timeout, quota/denial, offline, worker error, blocked IndexedDB upgrade and bfcache restore. Never "fix" CORS by disabling browser security or adding an open proxy.
7. **Verify in a real browser.** Use the project's runner. Assert the original failure, the fixed behavior, and the cleanup (no pending request, listener, observer, worker or timer).
8. **Report.** Name the browser/version exercised, the trace or assertion, untested browsers, and any performance claim that was not measured.

### Decision points

| Symptom | First check | Safe default |
|---|---|---|
| Jank or frozen input | Main-thread trace; long tasks | Move CPU work to a worker or yield in chunks |
| Stale search results | Request order and component lifetime | Abort the previous request or discard by generation |
| Growing memory | Retained nodes, listeners, observers, caches | Remove/disconnect on teardown; bound caches |
| Storage throws | Quota, private mode, blocked upgrade | Catch, estimate, fall back to memory, inform the user |
| Cross-origin failure | Console error and actual response headers | Correct server CORS or add a same-origin BFF |
| Worker stalls | Serialized payload size and message rate | Transfer buffers, send compact projections, batch |
| Back/forward breaks | `pagehide`/`pageshow`, `event.persisted` | Make teardown and restore bfcache-safe |

## Correctness, security, performance and operations

**Correctness and accessibility**

- `fetch` resolves on HTTP error status; check `response.ok` and the content type before parsing.
- Treat `AbortError` as expected control flow, not as a user-facing failure. `TimeoutError` is distinct where the signal API supports it.
- A DOM mutation that changes content, focus or live-region state can affect assistive technology. Preserve semantics and route accessibility policy to the accessibility skill.
- Feature-detect APIs instead of sniffing user agents. A missing syntax feature is usually a build concern; a missing API needs a polyfill or fallback.

**Security**

- Never store access tokens, passwords or other secrets in `localStorage`, `sessionStorage` or IndexedDB; any XSS can read them. Prefer `HttpOnly`, `Secure`, `SameSite` cookies and server enforcement.
- Treat `innerHTML`, `insertAdjacentHTML`, `document.write`, `srcdoc` and URL assignment as injection sinks. Use text nodes or the project's approved sanitizer; enforce CSP/Trusted Types as defense in depth.
- Client-side checks are not authorization. Enforce access control on the server.
- Fix CORS at the server with explicit origins, methods and headers. Never combine a wildcard origin with credentials, disable TLS checks or proxy through an open relay.
- Storage is origin-scoped and may be partitioned or evicted. Do not use it as the only copy of important data.

**Performance**

- Keep long tasks off the main thread. A worker is appropriate for CPU-bound parsing, sorting, compression or image work; DOM access is not available there.
- Batch DOM reads and writes to avoid layout thrashing. Use event delegation and passive listeners for scroll/touch where appropriate.
- The Long Tasks API is not available in every browser (MDN BCD records Chromium/Edge support only). Use a trace or a user-facing timing measure elsewhere, and label unmeasured claims.
- Do not quote bundle, parse or interaction numbers without a measured entry from the project's environment.

**Maintainability**

- Isolate host bindings behind small adapters; keep pure transformation logic testable outside the DOM.
- Use one cleanup convention per codebase (component teardown, `AbortController`, or an explicit disposer) rather than mixing ad hoc flags.
- Remove dead listeners, observers, workers and object URLs with the change; do not leave "just in case" global handlers.

**Operations**

- Report browser errors with route, release and browser version, but redact tokens, cookies, query strings and user data.
- Roll out risky browser changes behind a flag when the project supports it; define rollback before a service-worker or storage migration.
- Changing the browser support matrix is a product/operations decision, not an implementation detail.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Main-thread block | Dropped frames, unresponsive input | Move work to a worker, chunk with yielding, or use an async API; verify with a trace |
| Runaway request | Stale UI updates after navigation/unmount | Tie an `AbortController` to the view lifetime; ignore aborted errors explicitly |
| Race | Earlier response overwrites a newer one | Abort the previous request or compare a request generation before applying |
| Listener/observer leak | Memory grows; handlers run after teardown | Remove listeners, disconnect observers, terminate workers; assert teardown |
| Quota/privacy failure | `QuotaExceededError` or blocked IndexedDB | Feature-test, catch, fall back to memory, surface a non-destructive message |
| Worker serialization cliff | Both threads stall on a huge message | Transfer an `ArrayBuffer`, send a compact projection, or batch messages |
| DOM XSS | Untrusted text becomes markup or a URL | Use text nodes/sanitizer; add CSP/Trusted Types; test the sink |
| CORS misconception | Wildcard or proxy proposed as the fix | Correct the server policy or use a same-origin BFF; do not weaken TLS/origin checks |
| bfcache break | Back navigation reloads or loses state | Avoid `unload`; use `pagehide`/`pageshow` and make restore idempotent |

Report blocked work explicitly: which browser was unavailable, which path was not exercised, and what evidence is missing. Never claim a browser check passed when only Node ran.

## Verification and completion criteria

Use the project's browser runner; the following is a shape, not a substitute for the installed framework:

```js
test('search aborts the previous request and ignores stale results', async ({ page }) => {
  const failed = [];
  page.on('requestfailed', (request) => failed.push(request.url()));
  await page.goto('/search');
  await page.getByRole('searchbox').fill('first');
  await page.getByRole('searchbox').fill('second');
  await expect(page.getByTestId('results')).toContainText('second');
  await expect.poll(() => failed.some((url) => url.includes('q=first'))).toBe(true);
  // The assertion proves the first request was aborted, not merely that the UI looks right.
});
```

Completion criteria:

1. The declared browser matrix and the browser/version actually exercised are recorded.
2. A browser test reproduces the original failure and passes after the fix; a Node-only test is not sufficient.
3. Abort/cleanup is verified: no pending request, listener, observer, worker or timer remains for the scenario.
4. Quota/denial, offline and untested-browser paths are either tested or explicitly declared out of scope.
5. Every performance claim cites a measured entry or is labelled unmeasured; no fabricated numbers or pass records.

Also run the project's formatter, linter, type checker and relevant unit tests. Report a pre-existing failure with its baseline output instead of hiding it.

## Related first-party skills

Load only what the task needs; this capability does not require the whole JavaScript family. If a named related skill is unavailable, use this skill's method and record the gap; do not invent its guidance.

- `javascript` — parent entry point for cross-runtime or module-level context. Use it when the host is not yet identified; otherwise use this skill directly.
- `javascript-language` — sibling for promise, closure, iterator or scope semantics that are not browser-specific; ready in this checkout. If unavailable, apply the language basics here and record the gap.
- `javascript-server-runtime` — sibling for the server side of the same feature (streams, cancellation, resolution). Load when both sides must agree.
- `typescript` — when the browser code is typed or a change alters public types; do not duplicate compiler or type-modelling guidance here.
- `frontend-performance` (planned) — when the browser behavior is part of a measured rendering or interaction budget.
- `frontend-security` / `security-web-security` (both planned) — when XSS, CSP, CORS or client-side trust boundaries are central.
- `testing-end-to-end` (planned) and the detected `playwright`/`cypress` skill (planned) — for browser-test strategy; this capability defines what to assert.
- `frontend-data-fetching` (planned) — when the question is cache/state strategy for server data rather than fetch mechanics.
- `html-css` (planned) and `frontend-accessibility` (planned) — when DOM changes affect semantics, focus or assistive technology.
- `package-managers` (planned) and the detected bundler skill — when workers or polyfills fail because of build configuration.
- `software-engineering` — implementation, debugging and review discipline around the change.

## External recommendations

None. Browser behavior is defined by the HTML, DOM, Fetch and Storage standards plus the browser vendors' compatibility data; no external skill is required or bundled. If a project already uses an approved browser-automation recommendation, treat it as optional and keep this skill's evidence and safety rules authoritative.

## Sources

- WHATWG, *HTML Standard*, event loops, workers and storage (Living Standard, accessed 2026-12-07): https://html.spec.whatwg.org/multipage/webappapis.html
- WHATWG, *DOM Standard*, `AbortSignal` and events (Living Standard, accessed 2026-12-07): https://dom.spec.whatwg.org/
- WHATWG, *Fetch Standard* (Living Standard, accessed 2026-12-07): https://fetch.spec.whatwg.org/
- WHATWG, *Storage Standard* (Living Standard, accessed 2026-12-07): https://storage.spec.whatwg.org/
- MDN, *JavaScript execution model*, last modified 2026-11-02: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
- MDN, *Fetch API*, last modified 2026-06-08: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
- MDN, *AbortSignal*, last modified 2026-09-01: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal
- MDN, *Web Workers API*, last modified 2025-04-03: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API
- MDN, *Storage API*, *IndexedDB API* and *CORS* (accessed 2026-12-07): https://developer.mozilla.org/en-US/docs/Web/API/Storage_API
- MDN browser-compat-data, `main` branch (accessed 2026-12-07): https://github.com/mdn/browser-compat-data. It records `AbortSignal.any` as Chrome 116/Firefox 124/Safari 17.4, `AbortSignal.timeout` as Chrome 124/Firefox 100/Safari 16, and Long Tasks as Chromium/Edge only.
- No browser was executed for this authoring revision. Verify the project's matrix and record the actual versions exercised.

Version-dependent note: support and even rejection types differ by browser version (for example, older `AbortSignal.timeout` implementations aborted with `AbortError` rather than `TimeoutError`). Detect the API and its behavior in the target browser; do not copy a version claim without checking BCD or the vendor's current documentation.

## Reference map

- [Implementation patterns](references/implementation.md) — load when designing event-loop, fetch/abort, worker, observer or storage code.
- [Failure modes](references/failure-modes.md) — load when diagnosing a browser symptom and you need trace, cause, recovery and verification.
- [Sources and compatibility](references/sources.md) — load when checking a browser feature, version/date evidence or the limits of what was verified.
