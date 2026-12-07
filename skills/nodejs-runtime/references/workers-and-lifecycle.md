# Workers, processes and lifecycle

## When to load this reference

Load when CPU work must move off the main loop, a subprocess or worker pool is being designed, or the process must drain and exit on signals. Load the event-loop/streams reference when the problem is ordering, backpressure or stream cleanup.

## Choosing the isolation boundary

| Need | Use | Notes |
|---|---|---|
| CPU-bound JavaScript that must not block requests | `worker_threads` | Same process, structured-clone messages, optional transferables and `SharedArrayBuffer` |
| Crash isolation, arbitrary executable, separate dependency tree | `child_process.spawn`/`execFile` | Higher startup and IPC cost; no shared memory |
| Run multiple Node.js processes behind one port without an orchestrator | `cluster` | Forks via `child_process.fork`; round-robin by default except Windows |
| Scale across machines or containers | Platform replicas | Preferred when the orchestrator already restarts and load-balances |
| Background jobs with delivery guarantees | A queue system | This capability owns execution, not queue semantics |

Do not use `cluster` to compensate for a blocked loop: every worker still has one thread and the same synchronous bug.

## Worker threads

```js
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

if (isMainThread) {
  const worker = new Worker(new URL('./hash-worker.js', import.meta.url), {
    workerData: { algorithm: 'sha256' },
    resourceLimits: { maxOldGenerationSizeMb: 128 }
  });

  worker.on('message', (result) => console.log(result));
  worker.on('messageerror', (err) => console.error('clone failed', err));
  worker.on('error', (err) => console.error('worker failed', err));
  worker.on('exit', (code) => console.log('worker exit', code));
} else {
  parentPort.on('message', ({ id, buffer }) => {
    parentPort.postMessage({ id, digest: hash(workerData.algorithm, buffer) });
  });
}
```

Rules:

- Messages use the HTML structured clone algorithm. Functions, symbols, prototypes, class instances and some host objects do not survive. Send plain data and keep behaviour in the worker module.
- Use `transferList` for large `ArrayBuffer`s you no longer need in the sender. Transfer detaches the buffer; do not read it afterwards.
- `SharedArrayBuffer` is shared memory. Access requires a synchronisation design (`Atomics`); races are your responsibility.
- Pass `workerData` once at startup. Use messages for ongoing work.
- Bound worker count and queue depth. A worker per request spends more time starting than working.
- Handle `'error'`, `'messageerror'` and `'exit'`. A non-zero exit must fail the current job and trigger replacement or backoff, not a silent hang.
- `worker.terminate()` is asynchronous and abrupt. Await `'exit'`; use a timeout and cleanup in the worker where possible.
- `resourceLimits` protects the process from a runaway worker, but it is not a per-job CPU timeout. Enforce timeouts in the parent.

### Pool invariants

A safe pool has:

1. a fixed maximum number of workers, chosen from CPU count and measured memory;
2. a bounded queue with a reject/shed policy when full;
3. exactly one in-flight job per worker, with a request ID;
4. a per-job timeout that terminates and replaces the worker;
5. error and exit handlers that reject the active job;
6. `close()` that stops accepting, drains or aborts queued jobs, terminates workers and awaits exits.

Without all six, a worker failure either loses a job silently or leaks a worker.

## Child processes

```js
import { execFile } from 'node:child_process';

execFile('convert', [inputPath, outputPath], {
  timeout: 30_000,
  maxBuffer: 1024 * 1024,
  windowsHide: true
}, (error, stdout, stderr) => {
  if (error) return reportFailure({ code: error.code, stderr });
  reportSuccess(stdout);
});
```

- `exec()` invokes a shell. Never pass request data through it. Use `execFile` or `spawn` with an argument array and no shell.
- On Windows, `.bat`/`.cmd` files cannot run through `execFile` without a shell; handle that as a platform-specific exception with fixed commands only.
- Bound output with `maxBuffer`, bound time with `timeout` or `AbortSignal`, and handle non-zero exit plus stderr.
- A child inherits environment and file descriptors according to options. Pass only the environment it needs.
- `fork()` is for Node.js modules and gives an IPC channel; `spawn()` is for general executables.

## Graceful shutdown

```js
import http from 'node:http';
import { once } from 'node:events';

const server = http.createServer(handler);
let closing = false;

async function shutdown(signal) {
  if (closing) return;
  closing = true;
  console.log({ event: 'shutdown.start', signal });

  const force = setTimeout(() => {
    console.error({ event: 'shutdown.deadline' });
    process.exit(1);
  }, 10_000);
  force.unref();

  const closed = server.listening ? once(server, 'close') : Promise.resolve();
  if (server.listening) {
    server.close();
    if (typeof server.closeIdleConnections === 'function') {
      server.closeIdleConnections();
    }
  }

  await Promise.race([closed, new Promise((r) => setTimeout(r, 8_000).unref())]);
  await Promise.allSettled([closeDatabase(), closeQueue()]);
  clearTimeout(force);
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
```

Notes:

- Set the deadline below the platform's termination grace period, leaving margin for process exit.
- `server.close()` stops new connections; `closeIdleConnections()`/`closeAllConnections()` exist from v18.2.0 and `server.close()` reaps idle keep-alive connections from v19. Check the target line.
- A second signal must not start a second shutdown. It may shorten the deadline if the operator insists, but it must not corrupt state.
- Closing dependency clients can hang. Put each close behind its own timeout or accept an overall deadline.
- `process.exit(0)` after cleanup can still truncate async logging to a pipe. Prefer setting `process.exitCode` and letting the loop empty when the platform tolerates it; use forced exit only for the deadline.
- `process.on('exit')` is synchronous only. Do not put awaited cleanup there.
- `beforeExit` is not emitted on explicit `process.exit()` or an uncaught exception.

## Failure policy

| Event | Policy |
|---|---|
| `SIGTERM` | Stop accepting, drain, close, exit 0 or non-zero on deadline |
| `SIGINT` | Same handler; useful for local runs |
| Uncaught exception | Log, stop accepting, drain briefly, exit non-zero; supervisor restarts |
| Unhandled rejection | Same as fatal by default, or an explicitly tested policy; never leave it undefined |
| Worker error/exit | Reject the active job, replace or stop the pool, alert |
| Child non-zero exit | Return a typed failure; do not retry blindly |
| Startup dependency failure | Exit non-zero before readiness; do not serve partial traffic |

Continuing after an unknown-state exception is unsafe: in-memory invariants may be broken and writes may be partial.

## Diagnosing a stuck process

```bash
node --version
node --trace-warnings path/to/entry.js
node -e "setTimeout(() => console.log(process.getActiveResourcesInfo()), 1000)"
```

- `getActiveResourcesInfo()` returns resource types, not stacks. Correlate with logs around creation and close.
- Look for servers, intervals, watchers, sockets and message ports that were never closed.
- A process that stays alive after tests usually has a referenced handle. `unref()` is appropriate only for a deliberate keep-alive that must not block exit.
- A process that exits before work completes has the opposite problem: an un-awaited promise, an unreferenced timer, or an early `process.exit()`.
- `process.exitCode` versus `process.exit()`: the former lets pending I/O finish; the latter does not.

## Process-level test

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

test('SIGTERM drains and exits 0', async () => {
  const child = spawn(process.execPath, ['fixtures/server.mjs'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: '0' }
  });
  const [chunk] = await once(child.stdout, 'data');
  assert.match(String(chunk), /listening/);

  child.kill('SIGTERM');
  const [code, signal] = await once(child, 'exit');
  assert.equal(signal, null);
  assert.equal(code, 0);
});
```

Add a timeout so a leak fails instead of hanging CI. For a stronger test, send a request, deliver `SIGTERM` mid-request, assert the response completes or fails within the deadline, then check the port is closed and the dependency client is closed.

## Security notes

- Bind the inspector to localhost or disable it. `--inspect=0.0.0.0` in a container can expose code execution.
- Do not deserialise untrusted worker/child messages into privileged code; validate shape and size first.
- Do not pass secrets in `workerData` to a worker that processes untrusted input.
- Treat child-process arguments and environment as a trust boundary. Fixed commands, argument arrays, no shell.
- Run as non-root; do not grant the worker or child more filesystem access than the job needs.

## Sources

- Node.js, *Worker threads* (v26.14.0; `Worker`, messaging, `resourceLimits`, `terminate`): https://nodejs.org/api/worker_threads.html
- Node.js, *Child processes* and *Cluster* (v26.14.0; shell behaviour, `maxBuffer`, fork and distribution): https://nodejs.org/api/child_process.html and https://nodejs.org/api/cluster.html
- Node.js, *Process* and *HTTP* (v26.14.0; signals, exit events, `server.close`, `getActiveResourcesInfo`): https://nodejs.org/api/process.html and https://nodejs.org/api/http.html
- Checked 2026-12-07; latest LTS at that date was Node 26.14.0.
