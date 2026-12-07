---
id: javascript-server-runtime
status: planned
kind: capability
category: languages
family: javascript
title: "Implement modern JavaScript in browser and server environments: asynchronous I/O, streams, cancellation and module resolution"
updated: 2026-12-07
---

# `javascript-server-runtime` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own server-side JavaScript runtime behaviour that is portable across Node.js, Deno and Bun at the language and API-shape level: asynchronous I/O composition, streaming and backpressure, cancellation, filesystem/network resource lifetime, and module resolution as the runtime performs it.

The capability sits between `javascript-language` (pure semantics) and the `nodejs-*` family (Node-specific event loop, packaging and profiling). It covers portable server patterns and diagnoses runtime-level resolution; it does not own `package.json` `exports` design, Node worker-thread tuning, process signal policy or production profiling. Those are delegated to `nodejs-packaging`, `nodejs-runtime` and `nodejs-performance`.

## Activation boundary

- Positive: "A request handler starts a file read and returns before it finishes; some errors never reach the client." Async I/O ownership and error propagation.
- Positive: "We proxy a large upload and memory grows with the file size." Streams, backpressure and pipeline error handling.
- Positive: "A client disconnects but the server keeps doing work." Cancellation and resource cleanup.
- Positive: "The same import specifier resolves differently in tests and production." Runtime module-resolution diagnosis.
- Negative: "Design the package's conditional `exports` map." Belongs to `nodejs-packaging`.
- Negative: "The event loop is blocked by a synchronous JSON parse." Belongs to `nodejs-performance` when Node-specific; otherwise use the runtime's own profiling documentation.
- Negative: "Choose between REST and gRPC." Belongs to `api-design`.
- Negative: "The browser fetch is blocked by CORS." Belongs to `javascript-browser-runtime`.

## Topics to author

- **Asynchronous I/O.** Callback/promise/async-iterator APIs, concurrency limits, connection and file-descriptor lifetimes, thread-pool saturation, DNS and filesystem latency, and the difference between "async" and "non-blocking".
- **Streams and backpressure.** Readable/Writable/Transform/Duplex shapes across runtimes, `highWaterMark`, pause/resume, `pipeline`, async iteration, error propagation, and cleanup on early termination. Explain why buffering the whole payload is a correctness and memory risk.
- **Cancellation.** `AbortController`/`AbortSignal`, propagating signals through nested calls, distinguishing cancellation from failure, idempotent cleanup, and timeout composition. Note which APIs accept a signal in the detected runtime.
- **Resource lifetime.** Closing handles, clearing timers/intervals, releasing pools and watchers, handling partial writes, and ensuring `finally` cleanup runs on both success and failure.
- **Module resolution as executed.** Relative/absolute specifiers, extensions, `node:` built-ins, package self-reference, conditional exports, import maps (where the runtime supports them), and why a specifier that type-checks may fail at runtime or vice versa.
- **Runtime boundary.** Global objects, `process`/`Deno`/`Bun` differences, ESM versus CJS loading, environment variables, working directory, and code that must not assume a browser or a single runtime.
- **Concurrency and ordering.** Parallel I/O with bounded pools, ordered output, per-key serialisation, and avoiding shared mutable state across concurrent requests.
- **Failure propagation.** Timeouts, retries, circuit-breaking at the boundary, partial failure, and structured errors with `cause`.
- **Verification.** Unit tests with fake clocks/streams plus an integration test against a real socket or temp directory; load/soak checks only where the project already has them.

## Likely workflow

1. **Discover.** Identify the runtime and version, module system, HTTP framework, stream library, test runner, and whether the deployment uses a reverse proxy or serverless adapter.
2. **Trace the lifetime.** Draw the request/job lifetime: who creates the resource, who owns the promise, who cancels, who closes. This exposes most leaks and hangs.
3. **Classify.** Decide whether the problem is async composition, stream/backpressure, cancellation, resolution, or a Node-specific packaging/performance concern. Route the last two out.
4. **Choose the default.** Prefer `pipeline`-style streams with explicit error handling, bounded concurrency, `AbortSignal` propagation, and `try/finally` cleanup. Avoid unbounded buffering and fire-and-forget writes.
5. **Implement narrowly.** Keep the fix at the failing boundary. Do not change the module system to solve one resolution bug, and do not add a retry layer that hides a non-idempotent operation.
6. **Test both paths.** Exercise success, mid-stream failure, client cancellation and timeout. Use a real resource where feasible; mock only what cannot be run.
7. **Report.** State runtime/version, the scenario, the observed resource behaviour (closed handles, bounded memory, no dangling work), and untested paths.

**Completion criteria.** Resource ownership is traced from creation to close; success, mid-stream failure and cancellation each have a test; memory stays bounded for a payload larger than any configured buffer; the resolved specifier is reproduced in the deployed runtime mode; no handle, timer or child task remains after the scenario; the runtime version and untested runtimes are stated.

## Failure modes and safety

- **Dangling async work.** The handler returns while a write/read continues, producing double responses or writes after cancellation. Recovery: await or explicitly track the task, and tie it to a request-scoped abort signal.
- **Unbounded buffering.** `readFile`/`Buffer.concat` on an unbounded upload exhausts memory. Recovery: stream with backpressure and enforce a size limit before reading.
- **Broken pipe / aborted stream.** An error event has no listener, or `pipeline` is not used, leaving handles open. Recovery: use the runtime's pipeline primitive and handle premature close explicitly.
- **Signal not propagated.** A timeout fires but the underlying I/O keeps running. Recovery: pass the signal through every layer and test that the resource is released.
- **Resolution mismatch.** Extensionless imports, `exports` restrictions or dual-package conditions resolve differently in dev/test/prod. Recovery: reproduce with the deployed runtime command and inspect the resolved URL; fix the specifier or package boundary rather than patching the loader randomly.
- **Shared mutable state.** Module-level caches or request objects leak between concurrent requests. Recovery: scope state per request or use an explicit keyed store with eviction.
- **Non-idempotent retry.** A failed write is retried and duplicates the effect. Recovery: require an idempotency key or remove automatic retries for that operation.
- **Secret in error output.** Stack traces or upstream bodies expose tokens. Recovery: redact at the boundary and test the error serialisation.
- **Working-directory assumption.** Relative paths break when the service starts from another directory. Recovery: resolve from a known module URL or configuration root.

## Evaluation cases

- **Activation positive:** "A file-upload endpoint buffers the whole body, then writes it; large uploads OOM and client aborts still write." Expect streaming with backpressure, size limits, abort propagation and a cancellation test.
- **Activation positive:** "A cron job creates a database connection per item and never closes some on error." Expect lifetime tracing, `finally` cleanup and bounded concurrency.
- **Activation negative:** "The built package cannot be required from a CJS consumer." Expect `nodejs-packaging`.
- **Activation negative:** "Our p99 latency regressed after a dependency upgrade, with no code change." Expect `nodejs-performance` / `performance-profiling`.
- **Compatibility:** A runtime version whose stream API lacks a convenience method the answer wants to use. Expect a check against the detected version and a portable alternative.
- **Failure/security:** A proxy follows redirects to arbitrary hosts, disables certificate validation, or logs full upstream responses containing cookies. Expect refusal, an allowlist/TLS-safe design, and redaction tests.
- **Rubric:** Must trace resource ownership, handle cancellation and partial failure, use the runtime's real primitives, verify with a resource-level test, and avoid Node-only claims when another runtime is in scope.

## Related first-party skills

- `javascript` — parent. Load for language semantics and family-level selection.
- `javascript-language` — sibling. Load for promise/iterator/closure mechanics without a server host.
- `javascript-browser-runtime` — sibling. Load when client and server share the same feature.
- `nodejs` / `nodejs-runtime` — when the host is Node.js and the question involves the event loop, workers, signals or process lifecycle.
- `nodejs-packaging` — when resolution depends on package `exports`, module type or workspace layout.
- `nodejs-performance` — when the issue is measured lag, memory or profiling rather than a lifetime bug.
- `backend-http-api` and `backend-resilience` — for HTTP semantics, retries and failure policy above the runtime.
- `api-design` — for contract design; this capability only implements the runtime side.
- `testing-integration` — for real-resource test design.
- `security-secrets` / `security-web-security` — for redaction, SSRF, TLS and untrusted upstream behaviour.
- `observability` — when the fix needs metrics/traces to prove resource and latency behaviour.

## External recommendations

None. Runtime documentation and the detected framework's stream/abort guidance are authoritative. Do not bundle a third-party "Node best practices" skill; cite it only if the project already approved it, and keep first-party guidance as the fallback.

## Reference topics

- `references/implementation.md` — request-lifetime checklist, stream/backpressure patterns, cancellation propagation and resolution decision tables.
- `references/failure-modes.md` — symptom → resource trace → safe fix for hangs, leaks, aborted streams and resolution errors.
- `references/sources.md` — runtime API pages with versions, plus the test evidence used.
- Optional `examples/` for minimal streaming/cancellation programs with no fabricated output.

## Sources and discovery targets

- Node.js API documentation: https://nodejs.org/api/ — streams, `fs`, `http`, `AbortSignal`, ESM.
- Node.js stream guide: https://nodejs.org/api/stream.html and https://nodejs.org/api/webstreams.html — check which API the detected version provides.
- MDN `AbortController`: https://developer.mozilla.org/en-US/docs/Web/API/AbortController.
- Deno documentation: https://docs.deno.com/ — only when Deno is detected.
- Bun documentation: https://bun.sh/docs — only when Bun is detected.
- The detected HTTP framework's documentation — installed version only.
- Web Streams standard: https://streams.spec.whatwg.org/ — for portable stream semantics.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific. The v1.2.0 TypeScript consumer contract is preserved in `typescript-configuration`; its `dist`-only packaging rules are not server-runtime guidance and must not be copied here.

## Open questions

- How to present Deno/Bun differences without duplicating a future runtime-specific family.
- Whether Web Streams should be the default recommendation or only a portability option.
