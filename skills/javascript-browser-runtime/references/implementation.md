# Browser runtime implementation patterns

## When to load this reference

Load when you are designing or reviewing browser code and need the concrete event-loop, fetch, worker, observer, storage or lifecycle pattern behind the main skill's workflow.

## Event loop and scheduling

The HTML event loop runs one task at a time. After each task, the browser drains the microtask queue before running the next task. Rendering is a separate opportunity between tasks and is not guaranteed after every task; a busy task queue can delay paint and input indefinitely.

- **Task sources:** script evaluation, timers, DOM events, network callbacks, message events.
- **Microtasks:** promise reactions, `queueMicrotask()`, `MutationObserver` callbacks. A microtask that schedules another microtask can starve rendering.
- **Animation:** `requestAnimationFrame()` callbacks run before the next paint when the document is visible. They are not a general-purpose timer.
- **Idle work:** `requestIdleCallback()` is not available in every browser. Feature-detect it and keep the work optional.

```js
queueMicrotask(() => {
  // Runs before the next task, after the current stack unwinds.
});

setTimeout(() => {
  // Runs in a later task; other tasks may run first.
}, 0);

requestAnimationFrame(() => {
  // Runs before the next paint when the page is visible.
});
```

Do not use `setTimeout(..., 0)` as a sequencing guarantee between unrelated task sources. If order matters, model it explicitly with a promise chain, a state machine or a queue.

For CPU-heavy work, keep each task short. Either move the work to a worker or split it into chunks that yield to the event loop. A yield helper can use `scheduler.yield()` where available, `setTimeout` otherwise:

```js
async function yieldToInput() {
  if (globalThis.scheduler?.yield) return scheduler.yield();
  await new Promise((resolve) => setTimeout(resolve, 0));
}
```

Long Tasks observation is not portable: MDN browser-compat-data records the Long Tasks API for Chromium/Edge only. Use a browser trace or a user-facing timing measure in other browsers, and state which method was used.

## Fetch lifetime, abort and races

`fetch()` rejects on network failure and abort, but it resolves on HTTP error statuses. Always check `response.ok` and validate the content type before parsing.

Tie an `AbortController` to the operation's real lifetime: a component, a route, a user action or the document. Abort on teardown, not only on the next keystroke.

```js
async function loadJson(url, { signal }) {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return response.json();
}

const controller = new AbortController();
try {
  const data = await loadJson('/api/items', { signal: controller.signal });
  render(data);
} catch (error) {
  if (error.name === 'AbortError') return; // Expected teardown path.
  if (error.name === 'TimeoutError') return showTimeout();
  throw error;
} finally {
  // Remove listeners or release UI state here.
}
```

For timeout composition, use `AbortSignal.timeout()` and `AbortSignal.any()` only after feature detection. If either is missing, create a timeout with `setTimeout` and abort a controller, and clear the timer in `finally`.

```js
function withTimeout(parent, ms) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new DOMException('Timeout', 'TimeoutError')),
    ms,
  );
  const forward = () => controller.abort(parent.reason);
  if (parent.aborted) forward();
  else parent.addEventListener('abort', forward, { once: true });
  return {
    signal: controller.signal,
    dispose() {
      clearTimeout(timer);
      parent.removeEventListener('abort', forward);
    },
  };
}

const timeout = withTimeout(controller.signal, 5_000);
try {
  const data = await loadJson('/api/items', { signal: timeout.signal });
  render(data);
} finally {
  timeout.dispose();
}
```

A race is not fixed by "latest response wins" alone. Abort the previous request where possible, and keep a generation check as a backstop for responses that already completed.

```js
let generation = 0;

async function search(query) {
  const current = ++generation;
  const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
  if (current !== generation) return; // A newer search started.
  render(await response.json());
}
```

Classify errors explicitly:

- **Abort:** expected cancellation; do not show a generic error.
- **Timeout:** distinct where the signal implementation reports `TimeoutError`; older implementations may report `AbortError`.
- **HTTP status:** an application/server failure; read a bounded error body if the API defines one.
- **Network/CORS:** the request did not produce a usable response; the console usually distinguishes CORS from offline/DNS.
- **Opaque response:** `mode: 'no-cors'` produces an opaque response with no readable status or body. Do not build logic that needs either.

For streaming, read the body incrementally and abort the reader when the view goes away:

```js
const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
try {
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    append(value);
  }
} finally {
  reader.releaseLock();
}
```

`keepalive` and `fetchLater()` have browser-enforced quotas and are not a substitute for server-side durability. A normal fetch can be aborted by navigation; use the platform's documented deferred/beacon mechanism for small, best-effort telemetry and make the server idempotent.

## Workers and message passing

Choose the worker type by lifetime and scope:

| Type | Use when | Key constraints |
|---|---|---|
| Dedicated worker | One page needs CPU-heavy work off the main thread. | No DOM; terminated with the owning document unless explicitly kept. |
| Shared worker | Multiple same-origin documents need one shared context. | Port-based messaging; cross-document lifecycle. |
| Service worker | Network proxying, offline behavior, background events. | Event-driven, can be terminated between events; no DOM. |

A module worker is created with a type option:

```js
const worker = new Worker(new URL('./search-worker.js', import.meta.url), {
  type: 'module',
});
```

Module-worker support and bundler handling vary. Verify in the declared browser matrix and test the built artifact, not only the development server.

Data is structured-cloned by default, which copies it. Transfer large binary buffers instead:

```js
worker.postMessage({ id, buffer }, [buffer]); // buffer is detached in the sender.
```

Send compact projections rather than whole DOM-like objects, batch high-frequency messages, and bound the queue. Handle worker failure:

```js
worker.addEventListener('error', (event) => {
  reportWorkerFailure(event.message);
  worker.terminate();
});
worker.addEventListener('messageerror', () => reportSerializationFailure());
```

`SharedArrayBuffer` requires cross-origin isolation (COOP/COEP) and careful synchronization with `Atomics`; do not introduce it for ordinary message passing. Service-worker caching strategy, versioning and update UX belong to the platform/deployment skill; this capability covers the runtime semantics and cleanup.

## DOM, listeners and observers

- Delegate events at a stable ancestor instead of attaching one listener per item.
- Use `{ passive: true }` for scroll/touch handlers that do not call `preventDefault()`.
- Prefer `AbortSignal` in `addEventListener` options where supported; otherwise remove with the same capture value.

```js
const controller = new AbortController();
window.addEventListener('resize', onResize, { signal: controller.signal });
// Teardown:
controller.abort();
```

Observers must be disconnected when their target or owner goes away:

```js
const observer = new IntersectionObserver(onIntersect, { rootMargin: '200px' });
observer.observe(sentinel);
// Teardown:
observer.disconnect();
```

`MutationObserver` callbacks are microtasks; batch DOM work instead of mutating inside the callback repeatedly. `ResizeObserver` callbacks run around layout; avoid changing the observed size in a way that creates a loop. A "loop completed with undelivered notifications" warning is a signal to defer the mutation, not to ignore it.

Batch reads and writes to avoid layout thrashing:

```js
const heights = items.map((item) => item.getBoundingClientRect().height); // reads
items.forEach((item, index) => {
  item.style.height = `${heights[index]}px`; // writes after reads
});
```

## Client storage selection

| API | Model | Strengths | Limits and failure paths |
|---|---|---|---|
| `localStorage` | Synchronous string map | Simple preferences, tiny drafts | Blocks the main thread; quota error; readable by XSS; no structured data. |
| `sessionStorage` | Synchronous, per-tab | Short-lived per-tab state | Same blocking/XSS limits; not shared across tabs. |
| IndexedDB | Asynchronous, transactional, structured clone | Larger structured data, indexes, multi-tab | Upgrade blocking, quota/eviction, blocked/denied in privacy modes. |
| Cache API | Asynchronous Request/Response store | Offline assets and responses | Versioning/cleanup required; not a general database. |
| Cookies | Sent with HTTP requests | Server-visible session state | Size/count limits; CSRF and `SameSite` concerns; `HttpOnly` hides from JS. |

Rules:

- Test storage availability and quota handling; `localStorage.setItem` can throw and IndexedDB `open()` can be blocked.
- On quota failure, fall back to in-memory state and tell the user what will not persist. Do not delete unrelated user data silently.
- Version IndexedDB schemas with `onupgradeneeded`; handle `blocked` when another tab holds an old connection, and close old connections on `versionchange`.
- `navigator.storage.estimate()` and `persist()` are useful where available, but persistence is a request, not a guarantee. Eviction and private-mode behavior still apply.
- Store secrets only in server-managed `HttpOnly`, `Secure`, `SameSite` cookies. Client storage is not a secret store.
- Storage can be partitioned by top-level site and cleared by the user; never make it the only copy of important data.

## Page lifecycle

- `DOMContentLoaded` fires after HTML parsing and deferred scripts; `load` waits for subresources. Neither is a teardown event.
- `pagehide` fires when the document is being unloaded or entering bfcache; `pageshow` fires on initial load and bfcache restore. Check `event.persisted`.
- `visibilitychange` distinguishes background/foreground; use it to pause polling or animations, not to assume the page is gone.
- Avoid `unload`: it can prevent bfcache and is unreliable on mobile. Put best-effort cleanup in `pagehide` and make restore idempotent in `pageshow`.
- On freeze/resume, release or reacquire resources deliberately; do not assume timers or network requests survived.

```js
window.addEventListener('pagehide', () => {
  controller.abort();
  observer.disconnect();
});

window.addEventListener('pageshow', (event) => {
  if (event.persisted) resumeFromCache();
});
```

## Measurement and evidence

Use `performance.mark()`/`performance.measure()` around the operation and read entries with `PerformanceObserver` or `performance.getEntriesByName()`. For main-thread contention:

- Chromium/Edge: a Long Tasks `PerformanceObserver` can report entries over the implementation's threshold.
- Other browsers: use the browser's performance trace or a user-facing timing measure; do not claim a long-task count you did not observe.

```js
performance.mark('search:start');
await search(query);
performance.mark('search:end');
performance.measure('search', 'search:start', 'search:end');
```

Performance claims in a report need the browser/version, the measured entry, the environment and the sample size. A single local run is an observation, not a benchmark.

## Sources

- WHATWG, *HTML Standard* (Living Standard, accessed 2026-12-07): https://html.spec.whatwg.org/multipage/webappapis.html
- WHATWG, *Fetch Standard* (Living Standard, accessed 2026-12-07): https://fetch.spec.whatwg.org/
- WHATWG, *DOM Standard* (Living Standard, accessed 2026-12-07): https://dom.spec.whatwg.org/
- WHATWG, *Storage Standard* (Living Standard, accessed 2026-12-07): https://storage.spec.whatwg.org/
- MDN, *JavaScript execution model* (last modified 2026-11-02): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
- MDN, *AbortSignal* (last modified 2026-09-01): https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal
- MDN browser-compat-data, `main` branch (accessed 2026-12-07): https://github.com/mdn/browser-compat-data
