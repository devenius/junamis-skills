---
name: nodejs-runtime
description: "Use when Node.js process behaviour is the problem: the event loop is blocked or starved, streams hang or leak, backpressure is ignored, CPU work needs worker threads, a child process must be isolated, or SIGTERM drops in-flight work. Covers async I/O, libuv, streams, workers, timers, process lifecycle, signals and handle leaks, with process-level verification."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nodejs
  category: languages
  kind: capability
---

# Node.js runtime

## Purpose and activation

Explain and fix what the Node.js runtime is doing: which loop phase runs a callback, why a stream stopped draining, which resource keeps the process alive, whether work belongs on the loop or in a worker, and how the process drains and exits. The outcome is a bounded, tested change to resource lifetime, not a guess about "async".

Activate for:

- A `pipeline` or `pipe` chain never finishes, throws late, or leaves descriptors open.
- Requests stall although CPU and downstream latency look normal, suggesting a blocked loop or exhausted libuv pool.
- Large files, hashing, parsing or image work must not block request handling.
- `SIGTERM` from a container or process manager drops in-flight requests, or the process never exits.
- `setTimeout(fn, 0)` ordering, `setImmediate`, `process.nextTick` or timer drift is surprising.
- Tests or a CLI hang after their work completes because a handle or worker is still referenced.
- CPU work must be parallelised, or a subprocess must be isolated from the main process.

## When not to use

- Module resolution, `exports`, ESM/CJS publishing: use `nodejs-packaging` if available, otherwise the `nodejs` family fallback.
- A measured heap, GC, CPU-profile or capacity question with no runtime hang: use `nodejs-performance` if available, or escalate with evidence.
- HTTP routing, middleware order or framework plugins: use the detected framework skill.
- Retry, timeout, circuit-breaker or idempotency policy above the runtime: use `backend-resilience` (planned).
- Durable job queues and delivery semantics: use the queue skill; this capability owns execution, not queue guarantees.
- Signal handling for a live incident with failing users: stabilise or roll back first with `reliability-incident-response`.
- A measured drain/latency budget under load, rather than a signal/process-lifecycle defect: use `nodejs-performance`; this skill owns the shutdown mechanism and process contract.

## Project discovery

Before changing runtime behaviour, establish:

| Area | Evidence |
|---|---|
| Runtime line | `node --version`, `process.versions` (`uv`, `modules`, `v8`), `process.release.lts`. Native addons depend on the ABI. |
| Module system | `package.json` `type`, file extensions, how the entrypoint is launched (`node`, loader, transpiler, test runner). |
| Process model | Single process, `cluster`, worker threads, child processes, queue workers; who owns the listening port. |
| Lifecycle | Startup command, readiness signal, signal handlers, platform termination grace period, forced-kill timeout. |
| Framework | Framework and version, server factory, `close`/shutdown hooks, keep-alive settings. |
| Resource inventory | Servers, sockets, database/cache clients, watchers, timers, streams, workers, message ports and their owners. |
| Existing diagnostics | `--trace-warnings`, active-resource inspection, loop-delay metric, logs around start and stop. |
| Acceptance | The hang, error or lost-work scenario reproduced; the expected exit code, close deadline and resource count. |

Minimum reproduction commands:

```bash
node --version
node --trace-warnings path/to/entry.js
node -p "process.getActiveResourcesInfo()"
node -p "JSON.stringify({lts:process.release.lts,uv:process.versions.uv,modules:process.versions.modules})"
```

`process.getActiveResourcesInfo()` was added in v17.3.0/v16.14.0 and became stable in v24.0.0/v22.16.0; on older lines use logging and handle counts instead of assuming it exists. Treat `process._getActiveHandles()` as internal and not part of the contract.

## Workflow

1. **Draw the lifecycle.** Startup → ready → per-request/job work → drain → exit. Mark the owner of every server, socket, timer, stream and worker. Unowned resources are the usual cause of hangs and leaks.
2. **Reproduce at the smallest scope.** One script or test that produces the hang, ordering error, leak or lost request. Record the command, Node version and observed resource state.
3. **Name the mechanism.** Loop phase/order, libuv pool saturation, backpressure, stream error propagation, worker lifecycle, timer reference, or shutdown sequencing. Do not change architecture before naming it.
4. **Choose the primitive.** Prefer `node:stream/promises` `pipeline`, `AbortSignal`, `AsyncLocalStorage`, `node:worker_threads` or a bounded child process over hand-built coordination. Use `cluster` only when the deployment cannot scale processes itself.
5. **Bound the work.** Cap concurrency, queue depth, stream `highWaterMark`, request body size and worker count. Backpressure is a memory-safety mechanism, not an optimisation.
6. **Make teardown idempotent.** Stop accepting, abort or drain in-flight work, close resources, await `finished`/`close`, enforce one deadline and define the exit code. Guard against a second signal.
7. **Test the failure path.** Inject a stream error, kill a worker, exhaust a bounded queue, send `SIGTERM` mid-request and assert cleanup plus exit code at process level.
8. **Report.** State the Node line, the mechanism, the resource that now closes, the bounds and deadline, and any platform behaviour not exercised.

### Decision points

- **Stream or worker?** I/O-bound work belongs on the loop with streaming and backpressure. CPU-bound work belongs in a worker; moving I/O into a worker adds serialisation cost.
- **Worker or child process?** `worker_threads` shares the process and memory space, uses structured clone and `SharedArrayBuffer`, and is cheaper to start. `child_process` gives crash and dependency isolation, arbitrary executables and a separate ABI, at higher cost and weaker shared-memory ergonomics.
- **Worker per task or pool?** Per-request workers spend more time starting than working. Use a small pool with a bounded queue, and terminate on shutdown.
- **`cluster` or replicas?** Container/platform replicas are simpler and isolate memory. `cluster` is for a host that must share one port without an orchestrator; shared in-process state is then a bug.
- **`process.exit()` or natural exit?** `process.exit()` can truncate pending writes. Prefer setting `process.exitCode`, closing resources and letting the loop empty; force exit only after a deadline.
- **`pipe` or `pipeline`?** Use `pipeline` for error propagation, cleanup and completion. `pipe` does not forward destination errors to the source and is easy to leave half-open.

## Correctness, security, performance and operations

**Event loop and async I/O**

- Phases are timers, pending callbacks, idle/prepare (internal), poll, check (`setImmediate`), close callbacks; `process.nextTick` and promise microtasks run between operations. Since libuv 1.45.0 (Node.js 20), timers run after the poll phase in each iteration, with one timer run before entering the loop; ordering advice from older lines may not hold.
- `setTimeout(fn, 0)` is a threshold, not "now"; OS scheduling and a busy poll phase delay it. Use `setImmediate` when the requirement is "after the current poll phase", and `queueMicrotask`/`nextTick` only for short deferrals.
- Recursive `process.nextTick` starves I/O and timers. Do not use it to loop over large work.
- The libuv pool defaults to 4 threads and serves filesystem, DNS lookup, crypto and zlib work. A slow filesystem or many concurrent `pbkdf2` calls can delay unrelated requests; bound concurrency and consider `UV_THREADPOOL_SIZE` only with evidence.
- Propagate `AbortSignal` from request or job scope through fetches, database calls, timers and streams. Cancel on client disconnect and on shutdown.
- Use `AsyncLocalStorage` for request or job context (request ID, tenant, trace) instead of threading a context object through every call. Do not use it to hide required parameters or to store shared mutable state.

**Streams**

- Respect `writable.write()` returning `false` and wait for `'drain'`, or let `pipeline` do it. Ignoring it buffers without limit and can be remotely exploitable on a slow socket.
- Use `stream/promises` `pipeline(source, ...transforms, destination, { signal })`. It destroys every stream on error and settles once cleanup is complete.
- Use `finished(stream)` when you need completion without piping; set `cleanup: true` if listeners must not remain attached.
- Handle `'error'` and premature close. A transform that throws must destroy the stream; do not leave the HTTP response open.
- `highWaterMark` is a threshold, not a strict memory cap. Object mode counts objects. Set explicit limits for user-controlled payloads.
- Prefer async iteration (`for await (const chunk of readable)`) or `Readable.from()` for generators; do not mix `on('data')`, `read()`, `pipe()` and async iterators on one stream.

**Workers and processes**

- Create workers with `new Worker(new URL('./worker.js', import.meta.url), { workerData })`; verify `isMainThread` in shared files. Handle `'message'`, `'messageerror'`, `'error'` and `'exit'`.
- Messages use the HTML structured clone algorithm. Functions, class prototypes and some host objects do not survive. Transfer `ArrayBuffer`s with `transferList`; use `SharedArrayBuffer` only with a documented synchronisation design.
- `worker.terminate()` is asynchronous and abrupt. Await exit, and still clean up in the worker's `finally` where possible.
- Set `resourceLimits` and a pool size derived from CPU count and measured memory; do not create one worker per request.
- Use `execFile`/`spawn` with an argument array and `shell: false` for untrusted arguments. `exec` runs a shell and is a command-injection hazard. Bound `maxBuffer`, pass a timeout/`AbortSignal`, and handle non-zero exit and stderr.

**Lifecycle and signals**

- Install one idempotent handler for `SIGTERM` and `SIGINT`: set a shutting-down flag, stop accepting, close idle connections, wait for in-flight work, close dependencies, then exit `0`; force a non-zero exit after the deadline.
- `process.on('exit')` runs synchronously only; asynchronous cleanup will not complete. `beforeExit` can schedule work but is not emitted on `process.exit()` or an uncaught exception.
- Treat `uncaughtException` as fatal by default: log, stop accepting, drain briefly, exit non-zero and let the supervisor restart. Continuing after an unknown-state exception risks corrupt writes. Define and test an `unhandledRejection` policy instead of leaving it to the runtime default.
- `server.close()` stops new connections. `closeIdleConnections()` and `closeAllConnections()` are available from v18.2.0; since v19 `server.close()` also reaps idle keep-alive connections. Check the target line before relying on that.
- Clear every interval and timeout you create, or mark a deliberate keep-alive timer with `unref()`. Verify with a process-level test that the event loop empties.

**Observability and security**

- Log startup with the Node version, PID and configuration source; log the signal received, drain start, in-flight count and final exit code.
- Expose event-loop delay and active resource counts where the platform can read them. `monitorEventLoopDelay` (v11.10.0+) gives a histogram; alert on a threshold agreed with the owner, not an invented number.
- Never expose the inspector on a public interface. Do not deserialise untrusted worker/child messages into privileged code, and do not pass secrets through `workerData` if a worker handles untrusted input.
- Run as non-root and treat paths and shell arguments from requests as hostile.

**Maintainability and cost**

- Keep stream, worker-pool and shutdown helpers in one tested module per concern. Copies of a drain or pool implementation drift and hide resource leaks.
- Treat worker startup, structured-clone serialisation, context propagation and pool size as real costs. Measure them before adding parallelism; route capacity and heap questions to `nodejs-performance`.
- Record the target Node line and any version-gated fallback next to the code. Remove compatibility branches when the minimum supported line makes them dead.

## Failure modes and recovery

- **Blocked loop.** `readFileSync`, sync crypto, a large `JSON.parse` or a CPU loop stalls every connection. Reproduce with loop-delay measurement, switch to async/streaming or a worker, then re-measure.
- **Ignored backpressure.** Writes continue after `write()` returns `false`, so memory grows. Stop, wait for `'drain'` or replace the chain with `pipeline`, then add a payload limit.
- **Unhandled stream error.** The response never ends and descriptors accumulate. Add `pipeline` and an error path; assert `destroyed` and `close` in a test with an injected error.
- **Premature-close leak.** A client disconnects mid-upload and the reader keeps buffering. Attach abort to the request/response close event and destroy the chain.
- **Worker leak or silent crash.** Workers are created per request, never terminated, or `'error'`/`'exit'` are unobserved. Pool, bound, log and terminate; fail the job when the worker exits non-zero.
- **Structured-clone surprise.** A function, symbol or class instance disappears or throws. Send plain data; move behaviour into the worker module.
- **Timer or handle leak.** A server, interval, watcher or message port keeps the process alive. Close or `unref()` deliberately, then assert `getActiveResourcesInfo()` no longer lists it.
- **Signal storm.** Two `SIGTERM`s start overlapping shutdowns or force an early exit. Guard with a flag; the second signal may only shorten the deadline.
- **`process.exit()` too early.** Logs, metrics and file writes are truncated. Prefer `exitCode` and graceful close; reserve forced exit for the deadline.
- **Cluster port/state confusion.** Multiple workers bind unexpectedly or share in-memory state. Let the platform own the port or use `cluster` deliberately; keep state external.
- **Inspector or shell exposure.** Debug ports and interpolated commands allow code execution. Remove or bind locally, switch to `execFile`, and verify the deployed process.

When you cannot reproduce, say which signal, error or timing path was not exercised and keep the diagnosis conditional. Report an unverified platform behaviour rather than asserting it.

## Verification and completion criteria

Use `node:test` and a real child process for lifecycle claims.

```bash
node --version
node --test
node --trace-warnings path/to/entry.js
node -e "console.log(process.getActiveResourcesInfo())"
```

- **Stream failure:** a test feeds a transform that throws and asserts the pipeline rejects, every stream is destroyed and no descriptor remains.
- **Worker:** a test starts a worker, sends a message, asserts the reply and that `'exit'` arrives after `terminate()`; a failing worker must reject the job.
- **Shutdown:** spawn the service, send a request, deliver `SIGTERM`, assert the request completes or fails within the deadline, the port closes, dependencies close and the exit code is the defined one.
- **Handle leak:** after the scenario, assert the event loop empties without a forced exit; run the test with a timeout so a leak fails rather than hangs CI.
- **Loop health:** record `monitorEventLoopDelay` percentiles before and after a blocking fix under the same load; report the method, not only a number.

Complete when:

- the resource lifetime is traced and each resource has an owner;
- a reproduction exists and the mechanism is named;
- concurrency, buffers, worker count and shutdown deadline are bounded;
- a process-level test covers the error, worker or signal path;
- active handles close, the exit code is correct and the Node version is stated;
- any untested platform path is listed as an assumption.

Do not claim a test passed unless it ran on the stated line.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance. This capability is independently usable: `nodejs` is optional context, not a prerequisite.

- `nodejs` — parent family. Load when the runtime line, module system or child selection is unresolved.
- `nodejs-packaging` — load when the failure is resolution, `exports` or ESM/CJS, not runtime scheduling. Delivered in the same batch; use the family fallback if it is unavailable.
- `nodejs-performance` — load when a heap profile, CPU profile, load test or capacity measurement is required. Delivered in the same batch; use the family fallback if it is unavailable.
- `javascript` / `javascript-language`: promise, iterator, closure and error-propagation semantics.
- `javascript-server-runtime`: portable server I/O and cancellation patterns across runtimes.
- `backend-resilience` (planned): timeout, retry and circuit-breaker policy above the runtime.
- `backend-background-work` (planned) / queue skills: durable job semantics; this capability owns execution only.
- `observability` (planned): metrics, traces and dashboards for lag, memory, handles and shutdown state.
- `testing-integration` (planned): real socket, file and process test design.
- `security-secrets` (planned) / `security-web-security` (planned): command injection, deserialisation and inspector exposure.
- `docker` (planned) / `kubernetes` (planned) / `devops-deployment`: termination grace periods and probe semantics.

## External recommendations

None. Node.js API documentation is authoritative. If a project has approved Node.js runtime guidance, treat it as conditional and keep this capability's reproduction and process-level verification as the fallback.

## Sources

- Node.js, *The Node.js event loop, timers, and `process.nextTick()`* (checked 2026-12-07; phase order, libuv 1.45.0 / Node.js 20 timer change): https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick
- Node.js, *Stream* (v26.14.0; `stream/promises` `pipeline` and `finished`, backpressure, `highWaterMark`, object mode): https://nodejs.org/api/stream.html
- Node.js, *Worker threads* (v26.14.0; stable since v12.11, structured clone, `terminate`, `resourceLimits`): https://nodejs.org/api/worker_threads.html
- Node.js, *Child processes* (v26.14.0; `exec` vs `execFile`/`spawn`, shell behaviour, `maxBuffer`): https://nodejs.org/api/child_process.html
- Node.js, *Cluster* (v26.14.0; round-robin default except Windows, shared server handle): https://nodejs.org/api/cluster.html
- Node.js, *Process* (v26.14.0; signals, `beforeExit`, `exit`, `uncaughtException`, `getActiveResourcesInfo`): https://nodejs.org/api/process.html
- Node.js, *HTTP* (v26.14.0; `server.close`, `closeIdleConnections`, `closeAllConnections` from v18.2.0): https://nodejs.org/api/http.html
- Node.js, *Asynchronous context tracking* (v26.14.0; `AsyncLocalStorage` stable since v16.4): https://nodejs.org/api/async_context.html
- Node.js, *Performance hooks* (v26.14.0; `monitorEventLoopDelay` from v11.10.0): https://nodejs.org/api/perf_hooks.html
- Node.js, *Timers* and *Errors* API (v26.14.0; timer reference behaviour and error codes): https://nodejs.org/api/timers.html and https://nodejs.org/api/errors.html
- Node.js, *Releases* (checked 2026-12-07; support status of the target line): https://nodejs.org/en/about/previous-releases

Version-dependent note: signal and stream semantics, stable/experimental status and available helpers differ by line. Verify the target line before using a version-gated API.

## Reference map

- [Event loop, async I/O and streams](references/event-loop-and-streams.md) — load for ordering bugs, libuv contention, backpressure, pipeline cleanup, abort propagation and stream tests.
- [Workers, processes and lifecycle](references/workers-and-lifecycle.md) — load for worker pools, structured clone, child-process isolation, shutdown sequencing, signal tests and handle leaks.
- [Sources and version notes](references/sources.md) — load when citing behavior, checking a version-gated API or recording what was verified.
