# Node.js runtime and packaging contract

## When to load this reference

Load for the shared rules that a Node.js change must preserve across runtime, packaging and performance work: module boundaries, async I/O, lifecycle, security, observability and the evidence a deployment needs. Load a child reference for the detailed procedure.

## Runtime facts to design around

- JavaScript runs on one main thread per process. The event loop schedules timers, I/O callbacks, `setImmediate`, close callbacks, `process.nextTick` and promise microtasks. A synchronous call blocks all of them.
- libuv provides the pool used by filesystem, DNS lookup, crypto and zlib work. Its default size is 4; contention appears as latency in operations that look unrelated.
- Streams move data incrementally and signal capacity through `write()` returning `false` and the `'drain'` event. Backpressure bounds memory; ignoring it converts load into an out-of-memory kill.
- `worker_threads` provides threads inside one process with structured-clone messaging. `child_process` provides separate processes with crash and dependency isolation. `cluster` forks Node processes that can share a listening port.
- `SIGTERM` is a request to stop, not a guarantee of time. The platform's grace period is part of the design; a drain deadline longer than it causes a hard kill.
- `process.exit()` terminates promptly and may truncate pending asynchronous work. `process.exitCode` plus a drained loop is the safer default.

Version-dependent: verify APIs, defaults and support status on the target line. See the [sources](sources.md) page.

## Module-system contract

| Decision | Safe default | Consequence to test |
|---|---|---|
| New package or service | ESM with `"type": "module"`, `node:` built-in imports | Consumer `require` support is not automatic |
| Existing CommonJS code | Stay CommonJS until a planned migration | ESM-only dependency cannot be `require`d on older lines |
| Library used by both loaders | One implementation plus a tested dual entry, or remain ESM-only and document it | Dual-package hazard: two instances, broken `instanceof`, divergent state |
| Subpath API | Explicit `exports` map with types and runtime conditions | Adding `exports` can break consumers who deep-import |
| Internal alias | `imports` with `#` prefix | Aliases are package-private; do not expose them as public API |
| TypeScript source | Compile to the runtime format; declarations match the runtime entry | `NodeNext` resolution and declaration paths must match `exports` |

Rules:

- Use `node:` prefixes for built-ins. They are unambiguous and work in both loaders on supported lines.
- Do not mix `require` and `import` of the same package in one boundary without checking whether two instances result.
- `__dirname`/`__filename` do not exist in ESM. Use `import.meta.dirname`/`import.meta.filename` only on lines that provide them, or derive from `import.meta.url`.
- `require` of an ESM module is only valid where the target line supports it and the module has no top-level await. Test it; do not assume it.
- A package's public surface is `exports`, not the file tree. Treat every new subpath as a compatibility commitment.
- Pin the package manager and lockfile used by CI. Workspace hoisting can change which copy is loaded.

## Async and resource contract

- Prefer promise APIs and `node:timers/promises` over callback wrappers where the project already uses promises.
- Bound concurrency at every boundary: incoming requests, outbound calls, queue consumers, file operations and worker jobs. A limit without a queue policy is incomplete; define reject, delay or shed.
- Propagate cancellation. Accept an `AbortSignal`, pass it to fetch/database/stream/timer calls, and abort on client disconnect and shutdown.
- Use `AsyncLocalStorage` for request/job context (request ID, tenant, trace) instead of threading a context object through every function. Do not use it to hide required parameters or to store mutable shared state.
- Close resources in `finally` or an equivalent scope guard. Ownership must be explicit for servers, sockets, database clients, watchers, timers, streams and workers.
- Use `pipeline` for stream chains. A manual `pipe` chain needs explicit error forwarding and destroy-on-failure, which is easy to get wrong.

## Process lifecycle contract

Every long-running process should define:

1. **Startup.** Parse configuration, connect dependencies, start listening only when ready to serve.
2. **Readiness.** Report ready after dependencies required for traffic are usable. Distinguish readiness from liveness; a dependency outage may make the process unready without making it dead.
3. **Drain.** On `SIGTERM`/`SIGINT`, set a flag, stop accepting new work, allow in-flight work to finish within a deadline, close clients and stop the server.
4. **Exit.** Exit `0` for a clean drain and non-zero for a fatal error or missed deadline. Log the reason and the in-flight count.
5. **Failure.** On `uncaughtException`, stop accepting, drain briefly, exit non-zero. On unhandled rejection, apply the same policy or an explicitly tested alternative; do not leave it undefined.

Skeleton:

```js
import { once } from 'node:events';

let stopping = false;
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  const closed = server.listening ? once(server, 'close') : Promise.resolve();
  server.close();
  await Promise.race([closed, new Promise((r) => setTimeout(r, 8_000).unref())]);
  await Promise.allSettled([closeDatabase(), closeQueue()]);
  clearTimeout(force);
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
```

Adapt the deadline to the platform's grace period, close idle keep-alive connections on older lines, and test with a real signal. Closing dependencies before the server has drained can break in-flight work; stop accepting first, wait for the drain window, then close clients. A shutdown function that calls `process.exit()` first is not a drain.

## Security baseline

- Run as a non-root user with a read-only filesystem where possible.
- Never build a shell command from request data. Use `execFile`/`spawn` with an argument array; `exec` invokes a shell.
- Confine user-controlled paths to an allowed root after resolving them; reject traversal and symlink escapes.
- Keep the inspector off public interfaces. Gate debug flags by environment and verify the built image.
- Do not disable TLS verification, loosen CORS or skip authorization to solve a runtime problem.
- Treat `workerData`, IPC messages and queue payloads as untrusted when their source is untrusted. Validate shape and size before acting.
- Keep secrets out of logs, crash reports, heap dumps and error responses. Use the platform's secret store, not a committed file.
- Record dependency provenance and review lockfile changes; a new dependency is part of the runtime surface.

## Observability handoff

The process should emit enough for a platform to detect unhealthiness without guessing:

| Signal | Why |
|---|---|
| Startup log with version, PID and config source | Proves which artifact and line are running |
| Readiness state and reason | Separates "starting", "dependency unavailable" and "serving" |
| Event-loop delay histogram | Detects a blocked or overloaded loop |
| CPU, RSS, heap and active handles | Distinguishes leak, pressure and normal growth |
| In-flight requests/jobs and queue depth | Shows drain progress and saturation |
| Shutdown start, deadline, completion and exit code | Makes termination debuggable |
| Error rate and latency percentiles at the service edge | Connects runtime behaviour to user impact |

Alert thresholds are owner decisions. Do not invent a lag or memory threshold; propose a measurement and ask for the target.

## Verification levels

| Level | Use for | Example |
|---|---|---|
| Unit | Pure parsing, mapping, invariant logic | `node --test` on a module with no I/O |
| Integration | Real socket, file, stream, database or worker | Start a server on an ephemeral port or use a temporary directory |
| Process | Signals, exit codes, startup failure, leaked handles | Spawn the entrypoint, send `SIGTERM`, assert exit and closed port |
| Packaged artifact | Published package, container image, production build | Install the tarball or run the image and repeat the smoke test |
| Load/profile | Quantitative claim or capacity decision | Same command, data and machine before/after; report percentiles |

A runtime fix is not verified by a unit test alone. A packaging fix is not verified from the source tree. A performance claim is not verified without a baseline.

## Common cross-cutting mistakes

- Testing only on the developer's Node line.
- Adding a dependency to avoid a small standard-library call, then not reviewing its resolution or license.
- Treating a planned skill as available and inventing its detailed procedure.
- Reporting "fixed" after a code change without reproducing the original failure.
- Designing shutdown without knowing the platform's termination grace period.
- Mixing module systems in one package and assuming the test runner represents consumers.
- Optimising a benchmark while the user-facing path still errors.

## Sources

- Node.js, *Stream* and *HTTP* (v26.14.0; backpressure, `pipeline`, `server.close`): https://nodejs.org/api/stream.html and https://nodejs.org/api/http.html
- Node.js, *Process* and *Timers* (v26.14.0; signals, exit events, timer reference): https://nodejs.org/api/process.html and https://nodejs.org/api/timers.html
- Node.js, *Modules: Packages* (v26.14.0; `type`, `exports`, conditional resolution): https://nodejs.org/api/packages.html
- Checked 2026-12-07; latest LTS at that date was Node 26.14.0.
