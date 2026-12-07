---
id: nodejs-runtime
status: planned
kind: capability
category: languages
family: nodejs
title: "Build reliable Node.js applications and services: event loop, workers, streams, process lifecycle and signals"
updated: 2026-12-07
---

# `nodejs-runtime` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Node.js runtime behaviour: how the event loop schedules work, how asynchronous I/O and the libuv pool behave, how streams and backpressure carry data, how worker threads and child processes provide parallelism, and how the process starts, handles signals and exits.

This capability answers "what is the runtime doing, and how do I make it do the right thing under failure and load?" It does not own package `exports`/ESM publishing (`nodejs-packaging`), measured profiling and memory tuning (`nodejs-performance`), HTTP framework design (`express`/`fastify`/`nestjs`), or general API design.

## Activation boundary

- Positive: "A stream pipeline hangs after an upstream error and descriptors leak." Stream error and cleanup semantics.
- Positive: "We need to parse large files without blocking requests." Worker threads or streaming, with a measured justification.
- Positive: "The container receives `SIGTERM` and drops in-flight requests." Shutdown/drain design.
- Positive: "`setTimeout(0)` runs after I/O but we expected it first." Event-loop ordering.
- Positive: "The process never exits after tests finish." Active handles/timers and lifecycle.
- Negative: "Build a dual ESM/CJS package." Belongs to `nodejs-packaging`.
- Negative: "The heap grows and the CPU profile shows GC pressure." Belongs to `nodejs-performance`.
- Negative: "Add a BullMQ worker queue." Belongs to `bullmq` / `message-queues`.
- Negative: "Design the API's error envelope." Belongs to `backend-http-api`.

## Topics to author

- **Event-loop phases.** Timers, pending callbacks, poll, check (`setImmediate`), close callbacks; `process.nextTick` and promise microtasks between phases; why `setTimeout(fn, 0)` is not "now"; starvation by recursive `nextTick`.
- **libuv thread pool.** Which operations use it (`fs`, DNS where applicable, crypto, zlib), default size and contention, and why a slow filesystem call can delay unrelated work.
- **Async I/O ownership.** Promisified APIs, concurrency limits, request-scoped context (`AsyncLocalStorage` where appropriate), avoiding shared mutable state, and propagating `AbortSignal`.
- **Streams.** Readable/Writable/Transform/Duplex, object mode, `highWaterMark`, `write()` return value, `drain`, `pipeline`, `finished`, async iteration, premature close, and error propagation. Explain backpressure as a memory-safety mechanism, not a performance tweak.
- **Workers.** `worker_threads` lifecycle, `MessagePort`/`MessageChannel`, structured clone, transferables, `SharedArrayBuffer` hazards, worker pools and queueing, error/exit handling, and when `child_process` is the better isolation boundary.
- **Cluster and process managers.** `cluster` versus external orchestration, shared-port behaviour, per-worker memory, and why container-level scaling is often simpler. Do not require cluster when the platform restarts processes.
- **Lifecycle and signals.** `SIGTERM`/`SIGINT`, `process.on('exit')` limits, `beforeExit`, `uncaughtException`/`unhandledRejection` policy, exit codes, readiness versus liveness, and double-shutdown protection.
- **Timers and scheduling.** `setTimeout`/`setInterval` drift, `unref`, `setImmediate`, `queueMicrotask`, and clearing timers on teardown.
- **Diagnostics.** Active handles/requests, `process.memoryUsage()`, `perf_hooks` event-loop delay, `--trace-warnings`, and when to escalate to a profile (`nodejs-performance`).
- **Cost boundaries.** Loop lag and backpressure are correctness signals, not only performance ones; worker startup, serialisation and pool size have real overhead. Escalate measurement to `nodejs-performance` instead of guessing.
- **Security.** Untrusted paths and shell arguments, `child_process` injection, unsafe deserialization, prototype pollution, inspector exposure, and running with least privilege.

## Likely workflow

1. **Discover the runtime.** Record Node version, process manager/container, framework, module system, worker usage, shutdown hooks, and the deployment's termination grace period.
2. **Draw the lifecycle.** Trace startup → ready → request/job → drain → exit. Mark who owns each timer, socket, stream and worker.
3. **Reproduce.** Capture the hang, leak, ordering bug or signal failure with the smallest script. Use `--trace-warnings`, active-handle inspection or a stream test; avoid guessing from logs alone.
4. **Pick the mechanism.** Event-loop ordering, backpressure, worker offload, cancellation or shutdown. If the issue is measured CPU/memory, route to `nodejs-performance` before changing architecture.
5. **Implement with bounds.** Cap concurrency and buffer sizes, use `pipeline`, propagate abort signals, and make shutdown idempotent with a deadline.
6. **Test the failure path.** Force a stream error, kill a worker, send `SIGTERM` mid-request, and verify the process exits and resources close. Add a regression test at the process level where possible.
7. **Report.** State the Node version, the observed mechanism, the resource that now closes, the shutdown deadline, and any platform behaviour not exercised.

**Completion criteria.** The resource lifetime is traced; a failing reproduction exists; the fix uses the correct Node primitive; concurrency and buffers are bounded; a process-level test covers error, worker failure or signal shutdown as applicable; active handles close and the exit code is correct; the Node version and any unsupported platform path are stated.

## Failure modes and safety

- **Blocking call on the loop.** `readFileSync`, `crypto` sync, a large `JSON.parse` or a CPU loop stalls every connection. Recovery: async API, streaming parser or worker; prove with loop-delay measurement.
- **Ignored `write()` backpressure.** Data is written faster than the destination drains, growing memory. Recovery: respect the boolean return and wait for `drain`, or use `pipeline`.
- **Unhandled stream error.** An `error` event without a listener throws or leaves the pipeline open. Recovery: use `pipeline` and handle premature close; always destroy on failure.
- **Worker leak.** Workers are created per request and never terminated, or errors are not observed. Recovery: pool workers, handle `error`/`exit`, terminate on shutdown, and bound the queue.
- **Timer/handle leak.** An interval or server keeps the process alive. Recovery: clear it, close the server, or `unref` only when intentional.
- **Signal storm.** Multiple `SIGTERM`s trigger concurrent shutdowns or a forced exit before drain. Recovery: idempotent shutdown flag, stop accepting, deadline, then exit.
- **`uncaughtException` treated as recoverable.** Continuing after an unknown-state exception corrupts data. Recovery: log, stop accepting, drain briefly, exit non-zero; let the supervisor restart.
- **Cluster/port confusion.** Multiple workers bind unexpectedly or share state incorrectly. Recovery: let the platform own the port or use `cluster` deliberately; keep state external.
- **Inspector exposed.** `--inspect=0.0.0.0` in production allows code execution. Recovery: bind to localhost, gate by environment, and block the port at the network layer.

## Evaluation cases

- **Activation positive:** "A `Transform` stream throws; the HTTP response never ends and file handles accumulate." Expect `pipeline`/error propagation, destroy-on-failure, and a test with an injected error.
- **Activation positive:** "We must hash large uploads without blocking other requests." Expect worker/stream design, bounded queueing and a measurement plan; no invented throughput numbers.
- **Activation negative:** "Our `.d.ts` subpath is missing from the published package." Expect `typescript-configuration` / `nodejs-packaging`.
- **Activation negative:** "The process RSS grows steadily over days." Expect `nodejs-performance` for heap/retainer analysis.
- **Compatibility:** A Node line where a stream/worker/abort API differs or is experimental. Expect a check against the detected version and a portable fallback.
- **Failure/security:** A shutdown handler that calls `process.exit()` immediately, a `child_process.exec` built from user input, or a worker deserialising untrusted objects into privileged code. Expect refusal/safe redesign and process-level verification.
- **Rubric:** Must identify the event-loop or resource mechanism, bound concurrency/buffers, handle error and shutdown paths, test at process level, and defer profiling claims to measured evidence.

## Related first-party skills

- `nodejs` — parent. Load for family-level selection and cross-child context.
- `nodejs-packaging` — sibling. Load when the failure is module resolution or package shape.
- `nodejs-performance` — sibling. Load when a measurement, heap profile or event-loop lag number is required.
- `javascript` / `javascript-language` — for promise, closure and iterator semantics.
- `javascript-server-runtime` — for portable server-side I/O and cancellation patterns across runtimes.
- `backend-resilience` — for retry, timeout and circuit-breaker policy above the runtime.
- `backend-background-work` / `bullmq` when detected — for durable job processing; this capability owns the Node execution model, not queue semantics.
- `observability` and `observability-metrics` — to expose lag, memory, handle counts and shutdown state.
- `testing-integration` — for real socket/file/process tests.
- `security-secrets` / `security-web-security` — for command injection, deserialization and inspector exposure.
- `docker` / `kubernetes` — for termination grace periods and probe semantics.

## External recommendations

None required. Node.js API documentation is authoritative. Do not bundle a Node best-practices skill; if a project has approved one, treat it as optional and keep this capability's evidence-based workflow as the fallback.

## Reference topics

- `references/implementation.md` — event-loop phase diagram, stream/backpressure patterns, worker-pool and shutdown templates, handle-leak checklist.
- `references/failure-modes.md` — hang/leak/ordering/signal symptom → diagnostic → safe fix.
- `references/sources.md` — Node API pages with versions and the test evidence.
- Optional `examples/` for minimal worker, pipeline and graceful-shutdown programs; no fabricated measurements.

## Sources and discovery targets

- Node.js event loop: https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick.
- Node.js streams: https://nodejs.org/api/stream.html and `stream.pipeline`: https://nodejs.org/api/stream.html#streampipelinesource-transforms-destination-callback.
- Node.js worker threads: https://nodejs.org/api/worker_threads.html.
- Node.js child processes: https://nodejs.org/api/child_process.html.
- Node.js cluster: https://nodejs.org/api/cluster.html.
- Node.js process and signals: https://nodejs.org/api/process.html.
- Node.js `AsyncLocalStorage`: https://nodejs.org/api/async_context.html.
- Node.js diagnostics — poor performance: https://nodejs.org/en/learn/diagnostics/poor-performance and memory: https://nodejs.org/en/learn/diagnostics/memory.
- The detected framework's lifecycle/shutdown documentation — installed version only.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific to Node runtime behaviour. The v1.2.0 TypeScript contract's `NodeNext` and `dist`-only rules live in `typescript-configuration`; do not restate them as runtime guidance.

## Open questions

- Whether worker pools belong here or in a future `nodejs-concurrency` capability.
- How much `cluster` guidance is useful when most deployments scale at the container level.
