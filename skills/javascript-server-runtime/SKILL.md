---
name: javascript-server-runtime
description: "Diagnose and fix server-side JavaScript runtime behavior across Node.js, Deno and Bun: asynchronous I/O ownership, streams and backpressure, cancellation and timeouts, filesystem/network resource lifetime, concurrency limits, and module resolution as the deployed runtime performs it. Use when a handler returns before its work finishes, memory grows with payload size, a disconnect keeps work alive, or an import resolves differently in test and production; not for package-design or runtime-specific profiling."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: javascript
  category: languages
  kind: capability
---

# JavaScript server runtime

## Purpose and activation

Produce a server-runtime change with a traced resource lifetime and a test that proves success, failure and cancellation. The capability covers portable server behavior across Node.js, Deno and Bun; it diagnoses runtime-level resolution but does not own package `exports` design, Node worker-thread tuning or production profiling.

Activate when:

- A handler starts a read/write and returns before it finishes, so errors never reach the client or a response is written twice.
- A proxy or upload buffers the whole payload and memory grows with file size.
- A client disconnects, a timeout fires, or a job is cancelled while the underlying work continues.
- A stream fails midway and leaves handles, sockets or partial output behind.
- The same import specifier resolves differently in tests, development and production.
- Concurrency is unbounded, output ordering is wrong, or shared state leaks between requests.
- You need to decide whether a problem belongs to async composition, streams, cancellation, resolution, or a runtime-specific performance concern.

## When not to use

- **Designing a package's conditional `exports`, `type` or workspace layout.** Use `nodejs-packaging`; this capability diagnoses the resolver, it does not redesign the package boundary.
- **Node-specific event-loop lag, worker threads, memory or profiling.** Use `nodejs-runtime` / `nodejs-performance` once the issue is measured and Node-specific.
- **HTTP contract, status codes or API envelopes.** Use `api-design` / `backend-http-api` (planned).
- **Retry, circuit-breaker or resilience policy above the runtime.** Use `backend-resilience` (planned).
- **Browser `fetch`, DOM, workers or CORS.** Use `javascript-browser-runtime`.
- **Pure promise/closure/iterator semantics with no server host.** Use `javascript-language`.
- **A measured latency regression with no code change.** Use the performance family before changing runtime code.
- **Production incident command.** Stabilise and roll back first; this skill supports the diagnosis afterwards.

## Project discovery

Establish these before changing code. Record observed facts and mark unknowns.

| Area | Evidence to collect |
|---|---|
| Runtime and version | `node --version`, `deno --version`, `bun --version`, `package.json` `engines`, CI image, container base, serverless adapter. |
| Module system | `package.json` `type`, `.mjs`/`.cjs` files, `tsconfig` `module`/`moduleResolution`, bundle output, test-runner aliases, package `exports`. |
| HTTP and streams | Framework version, Node streams versus Web Streams, `stream/promises`, `pipeline` options, proxy/body-size limits. |
| Resource topology | Connection pools, file handles, sockets, child processes, temp directories, caches and background tasks. |
| Cancellation | Incoming `AbortSignal`, proxy/client timeouts, retry policy, idempotency keys, cleanup on disconnect. |
| Deployment | Process model, reverse proxy, serverless limits, shutdown/drain behavior, filesystem writability. |
| Tests | Unit runner, integration harness, fake clocks/streams, fixtures, and whether tests use the deployed module mode. |
| Acceptance | The resource behavior that proves completion: bounded memory, no dangling work, correct resolution, tested cancellation. |

Read-only discovery commands; run only what the detected runtime provides:

```bash
node --version
node -p "require('./package.json').type + ' ' + JSON.stringify(require('./package.json').engines)"
node --input-type=module -e "console.log(typeof AbortSignal.any, typeof AbortSignal.timeout, typeof import.meta.resolve)"
node -e "console.log(Object.keys(require('node:stream/promises')))"
```

## Workflow

1. **Discover the runtime contract.** Identify the runtime/version, module system, HTTP framework, stream API, test runner and deployment adapter. Do not infer the deployed mode from the author's machine.
2. **Trace the lifetime.** Draw who creates the resource, who owns the promise, who cancels it, who closes it, and what happens on early termination. This exposes most hangs and leaks before any code changes.
3. **Classify the problem.** Separate async composition, stream/backpressure, cancellation, resource cleanup, module resolution and runtime-specific performance. Route packaging and measured profiling out.
4. **Choose the safe default.** Prefer `pipeline`-style streams with explicit errors, bounded concurrency, propagated `AbortSignal`, size limits before reading, and `try/finally` cleanup. Avoid unbounded buffering and fire-and-forget writes.
5. **Implement narrowly.** Keep the fix at the failing boundary. Do not change the module system to solve one resolution bug, and do not add retries to a non-idempotent operation.
6. **Handle partial failure.** Define what happens on malformed input, mid-stream error, client abort, timeout, disk-full and upstream disconnect. Cleanup must be idempotent and run on every path.
7. **Test both paths.** Exercise success, mid-stream failure, client cancellation and timeout against a real socket/temp directory where feasible. Mock only what cannot be run.
8. **Report.** State runtime/version, the scenario, observed resource behavior, commands run, and untested runtimes or paths.

### Decision points

| Observation | Likely cause | Next step |
|---|---|---|
| Handler returns early, errors vanish | Unowned promise or detached write | Await/track the task; tie it to a request signal |
| Memory grows with payload | Whole-body buffering | Stream with backpressure; enforce a size limit before reading |
| Timeout fires but work continues | Signal not propagated | Pass the signal through every layer; assert release |
| Stream error leaves a handle | No error listener or no `pipeline` | Use the runtime's pipeline; handle premature close |
| Works in tests, fails deployed | Resolution mode, condition or alias differs | Reproduce with the deployed command; inspect the resolved URL |
| Output order is wrong | Unbounded parallel writes | Bound concurrency; preserve per-key ordering |
| Works locally, fails in the service | Relative path depends on cwd | Resolve from a module URL or configured root |

## Correctness, security, performance and operations

**Correctness**

- "Async" does not mean non-blocking: a promise-returning filesystem or crypto call may still occupy a thread-pool slot, and a synchronous parse still blocks the event loop.
- Use `Promise.all` only for fail-fast, independent work. Use `allSettled` when every outcome must be observed, and never leave a rejected branch unhandled.
- Preserve the original error as `cause`; distinguish cancellation from failure and map both at the boundary without leaking internals.
- Verify partial writes and ordering. A stream that emits bytes is not a promise that the destination committed them.
- An async iterator must be closed on early exit; use `try/finally` or the runtime's pipeline rather than abandoning the iterator.

**Security**

- A server-side proxy must not follow redirects to arbitrary hosts. Allowlist upstreams, cap redirects, and re-check the destination after each hop (SSRF).
- Never disable TLS certificate verification or weaken hostname checks to make an upstream work. Fix trust configuration instead.
- Enforce request and response size limits before buffering; decompression and parsing can amplify a small payload into a large one.
- Do not log cookies, authorization headers, tokens, full upstream bodies or personal data. Redact at the boundary and test the error serialization.
- Resolve user-controlled paths against an allowed root and reject traversal; do not pass untrusted paths to filesystem or template APIs.
- Retries require idempotency. Remove automatic retries for non-idempotent writes, or require an idempotency key owned above the runtime.

**Performance**

- Bound concurrency and queue length. Unbounded `Promise.all`, retries or background tasks turn latency into an outage.
- Respect backpressure: do not read faster than the destination accepts. `highWaterMark` is a buffer threshold, not a license to buffer the whole payload.
- Prefer streaming for payloads larger than the configured buffer; enforce a maximum size before the first read when possible.
- Keep CPU-heavy parsing, compression and synchronous crypto off the request path, or route to a worker/performance skill.
- Measure memory and latency only with a baseline; a passing functional test is not a performance result.

**Maintainability**

- Keep portable code on standard shapes (Promises, `AbortSignal`, Web Streams) and isolate runtime-specific globals behind adapters.
- Make ownership explicit in function signatures: accept a `signal`, return or await the task, and expose a cleanup function where the runtime lacks one.
- Use one module system per graph and one error taxonomy per service. Interop belongs at a package boundary, tested from a real consumer.
- Prefer the detected runtime's documented primitive over a hand-rolled equivalent; record why a polyfill is needed.

**Operations**

- Define timeout budgets for connect, headers, body and total work; propagate cancellation instead of leaving orphaned work.
- On shutdown, stop accepting new work, drain or cancel in-flight requests, close the server and pools, and clear timers/watchers.
- Observe open handles, queue depth, memory, stream errors and cancellation rates. A global handler is a reporter, not a recovery strategy.
- Roll out changes with a rollback path; do not change module mode, stream library and retry policy in one deploy.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Dangling async work | Handler returns, then a second response or write occurs | Await or track the task; tie it to a request-scoped signal |
| Unbounded buffering | Memory tracks upload size | Stream with backpressure; enforce a size limit before reading |
| Broken pipe / aborted stream | Error event has no listener; handle stays open | Use `pipeline`; handle premature close; destroy both sides |
| Signal not propagated | Timeout logs but upstream work continues | Pass the signal through every layer; assert the resource is released |
| Resolution mismatch | Extensionless import or `exports` works in one mode only | Reproduce with the deployed command; inspect the resolved URL |
| Shared mutable state | One request sees another request's data | Scope state per request or use an explicit keyed store with eviction |
| Non-idempotent retry | Duplicate write or charge | Add an idempotency key or remove the retry |
| Secret in error output | Logs or responses contain tokens/cookies | Redact at the boundary; test serialization |
| Working-directory assumption | Relative path breaks in the service | Resolve from a module URL or configured root |
| Thread-pool starvation | Async calls queue behind slow filesystem/crypto | Bound work, separate pools/workers, or move off the hot path |

Report blocked work explicitly: the runtime that could not be exercised, the resource that could not be inspected, and the evidence that is missing. Do not present a Node-only result as proof for Deno or Bun (or the reverse).

## Verification and completion criteria

Use the project's runner (`node --test`, `deno test`, `bun test`, or the detected framework harness). A useful integration shape:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

test('pipeline rejects on a mid-stream source error and destroys the sink', async () => {
  let sent = false;
  const source = new Readable({
    read() {
      if (!sent) { sent = true; this.push('partial'); return; }
      this.destroy(new Error('expected failure'));
    },
  });
  const sink = new Writable({ write(_chunk, _encoding, callback) { callback(); } });
  await assert.rejects(pipeline(source, sink), /expected failure/);
  assert.equal(sink.destroyed, true);
  // If the contract forbids partial output, assert the cleanup policy here.
});
```

Also verify:

- The resolved specifier is reproduced in the deployed runtime mode, not only in the test runner:
  `node --input-type=module -e "console.log(import.meta.resolve('pkg'))"` and, for CJS, `node -p "require.resolve('pkg')"`.
- A payload larger than any configured buffer is streamed; the size limit rejects before full buffering.
- Client cancellation reaches the work: the signal aborts, the pipeline/destination is destroyed, and no write occurs after cancellation.
- Success, mid-stream failure and timeout each have an assertion; cleanup runs in `finally` and is safe to repeat.
- No handle, timer, child task or listener remains for the scenario after completion.

Completion criteria:

1. Resource ownership is traced from creation to close, including error and cancellation paths.
2. Success, mid-stream failure and client cancellation each have a test.
3. Memory is bounded for a payload larger than the configured buffer.
4. The resolved specifier is reproduced in the deployed runtime mode.
5. The runtime version and untested runtimes/paths are stated; no checkpoint is claimed without evidence.

## Related first-party skills

Load only what the task needs; this capability does not require the whole JavaScript family. If a named related skill is unavailable, use this skill's method and record the gap; do not invent its guidance.

- `javascript` — parent entry point for cross-runtime or module-level context; ready in this checkout.
- `javascript-language` — sibling for promise, iterator or closure mechanics without a server host; ready in this checkout. If unavailable, apply the language basics here and record the gap.
- `javascript-browser-runtime` — sibling for the client side of the same feature; ready alongside this skill.
- `nodejs` / `nodejs-runtime` — Node-specific event loop, workers, signals and process lifecycle once the host is known.
- `nodejs-packaging` — when resolution depends on `exports`, module type or workspace layout.
- `nodejs-performance` — when the issue is measured lag, memory or profiling rather than a lifetime bug.
- `backend-http-api` and `backend-resilience` (both planned) — HTTP semantics, retries, timeouts and failure policy above the runtime.
- `api-design` (planned) — contract design; this capability implements only the runtime side.
- `testing-integration` (planned) — real-resource test design when the harness needs more than the shape above.
- `security-secrets` / `security-web-security` (both planned) — redaction, SSRF, TLS and untrusted upstream behavior.
- `observability` (planned) — when the fix needs metrics or traces to prove resource and latency behavior.
- `software-engineering` — implementation, debugging and review discipline around the change.
- `typescript` — when the code is typed or public types change.

## External recommendations

None. Runtime documentation and the detected framework's stream/abort guidance are authoritative. Do not bundle a third-party "Node best practices" skill; if the project already approved one, treat it as conditional advice while this skill's lifetime, cancellation and safety rules remain the fallback.

## Sources

- Node.js v26.14.0 documentation, *Stream* and *Stream promises API* (checked 2026-12-07; `pipeline` supports `{ signal }`, `highWaterMark` and backpressure): https://nodejs.org/api/stream.html
- Node.js v26.14.0 documentation, *Modules: ECMAScript modules* (checked 2026-12-07; resolution algorithm, `import.meta.resolve`, mandatory extensions, `node:` imports): https://nodejs.org/api/esm.html
- Node.js v26.14.0 documentation, *Global objects* (checked 2026-12-07; `AbortController`, `AbortSignal`, `fetch`, timers): https://nodejs.org/api/globals.html
- Node.js v26.14.0 documentation, *Events* (checked 2026-12-07; `events.once` accepts a `signal`): https://nodejs.org/api/events.html
- WHATWG, *Streams Standard* (Living Standard, accessed 2026-12-07): https://streams.spec.whatwg.org/
- MDN, *AbortSignal* (last modified 2026-09-01): https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal
- Deno documentation, *Runtime* (accessed 2026-12-07; use only when Deno is detected): https://docs.deno.com/runtime/
- Bun documentation, v1.4.5 (accessed 2026-12-07; use only when Bun is detected): https://bun.sh/docs
- MDN browser-compat-data, `main` branch (accessed 2026-12-07): https://github.com/mdn/browser-compat-data. It records `AbortSignal.any` for Node.js 20.3 and `AbortSignal.timeout` for Node.js 17.3; confirm against the project's installed version.
- No Deno or Bun process was executed for this authoring revision. Verify the detected runtime and record what was actually run.

Version-dependent note: stream options, `AbortSignal` helpers and module-resolution behavior vary by runtime and major version. The installed documentation is authoritative; do not apply a Node-only claim to Deno or Bun.

## Reference map

- [Implementation patterns](references/implementation.md) — load when designing request lifetimes, streams/backpressure, cancellation, concurrency or resolution diagnostics.
- [Failure modes](references/failure-modes.md) — load when diagnosing a hang, leak, aborted stream or resolution error and you need symptom, trace and recovery.
- [Sources and runtime notes](references/sources.md) — load when checking a runtime API, version/date evidence or the limits of what was verified.
