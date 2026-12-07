# Sources and version notes

## When to load this reference

Load when checking a runtime API against the target Node.js line, citing phase order or stream semantics, or recording what a process-level test actually proved.

## Sources consulted

| Source | Version / date | Relevant content |
|---|---|---|
| Node.js, *Releases* | Checked 2026-12-07; latest LTS 26.14.0 | Support status of 26, 24, 22, 20 and 25 |
| Node.js, *The Node.js event loop, timers, and `process.nextTick()`* | Checked 2026-12-07 | Phases, timers, `setImmediate`, `nextTick`, libuv 1.45.0 / Node.js 20 change |
| Node.js, *Stream* | v26.14.0 | `pipeline`, `finished`, `highWaterMark`, backpressure, object mode, errors |
| Node.js, *Web Streams* | v26.14.0 | Node/WHATWG conversion |
| Node.js, *Worker threads* | v26.14.0 | `Worker`, `MessagePort`, structured clone, `terminate`, `resourceLimits` |
| Node.js, *Child processes* | v26.14.0 | `exec`, `execFile`, `spawn`, `fork`, shell behaviour, `maxBuffer` |
| Node.js, *Cluster* | v26.14.0 | Distribution modes, fork mechanism, shared handle |
| Node.js, *Process* | v26.14.0 | Signals, `exit`, `beforeExit`, `uncaughtException`, `unhandledRejection`, active resources |
| Node.js, *HTTP* | v26.14.0 | `server.close`, `closeIdleConnections`, `closeAllConnections` (v18.2.0) |
| Node.js, *Async context tracking* | v26.14.0 | `AsyncLocalStorage` (stable v16.4.0) |
| Node.js, *Performance hooks* | v26.14.0 | `monitorEventLoopDelay` (v11.10.0), event-loop utilization |
| Node.js, *Timers* | v26.14.0 | Timer objects, `unref`, `setImmediate` |
| Node.js, *Errors* | v26.14.0 | Stream and child-process error codes |
| Node.js, *Diagnostics: poor performance* and *memory* | Checked 2026-12-07 | Escalation to profiling and heap analysis |
| Node.js, *Security best practices* | Checked 2026-12-07 | Inspector, shell, process hardening |

Docs root: https://nodejs.org/api/. Release schedule: https://nodejs.org/en/about/previous-releases.

## Verified at the checked date

- Event-loop phases as listed: timers, pending callbacks, poll, check, close callbacks, with `nextTick` and microtasks between operations.
- From libuv 1.45.0 (Node.js 20), timers run after poll in each iteration, with one timer pass before entering the loop.
- `stream/promises` `pipeline` and `finished` were added in v15.0.0. `pipeline` accepts an options object with `signal` and `end`.
- `writable.write()` returns `false` at or above `highWaterMark`; `'drain'` signals resumption; `highWaterMark` is a threshold, not a strict memory cap.
- A `Transform` is paused until piped or read; `pipeline` destroys the chain on error.
- `worker_threads` is stable since v12.11.0 (no longer behind `--experimental-worker` from v11.7.0).
- Worker messages use the HTML structured clone algorithm; `transferList` transfers `ArrayBuffer`s.
- `cluster` forks workers with `child_process.fork()` and uses round-robin by default except on Windows.
- `process.getActiveResourcesInfo()` was added in v17.3.0/v16.14.0 and became stable in v24.0.0/v22.16.0.
- `server.closeIdleConnections()` and `closeAllConnections()` were added in v18.2.0; `server.close()` reaps idle keep-alive connections from v19.
- `monitorEventLoopDelay` was added in v11.10.0; `AsyncLocalStorage` became stable in v16.4.0.
- `child_process.exec()` runs a shell; `execFile()` does not by default.

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| `import.meta.dirname` / `import.meta.filename` | Newer than `import.meta.url`; check the target line |
| `import.meta.main` | Marked early development at the checked date |
| `server.close()` reaps idle keep-alive connections | Only from v19; otherwise call `closeIdleConnections()` |
| `pipeline` accepts web streams | Added in v19.7.0/v18.16.0 |
| `finished(..., { cleanup: true })` | Added in v19.1.0/v18.13.0 |
| `AsyncLocalStorage` options | `defaultValue`/`name` are v24.0.0+; check the line |
| `process.getActiveResourcesInfo()` | Not available before v16.14.0/v17.3.0 |
| `worker.terminate()` return/promise semantics | Stable, but await `'exit'` instead of assuming prompt termination |
| `AbortSignal` in streams, timers, child processes | Supported on current LTS lines; verify the exact API history |

## What does not count as evidence

- A search-result snippet or a blog post describing another Node.js line.
- This document, or the skill body, as proof that the target environment behaves a certain way.
- A unit test that never exercises the signal, stream or worker path.
- A loop-delay or memory number without resolution, load, environment and run count.
- The local Node version when the deployment uses a different image.
- Example snippets in this skill: they are illustrative and were not run as a project test. Adapt and verify them on the target line.

## Test-evidence template

```text
Scenario: <stream error | worker crash | SIGTERM mid-request | handle leak>
Node line: <node --version; process.versions.uv/modules>
Command: <exact test command>
Observed: <exit code, error, closed resources, loop emptied>
Duration/deadline: <observed, configured>
Environment: <OS, container, platform, load>
Status: passed | failed | blocked
Not exercised: <platform path or guarantee>
```

## Maintenance

Re-check the release schedule and the exact API page before a support or upgrade claim. Update this page only with sources actually opened, and keep the checked date. If a claim depends on a line other than v26.14.0, open that line's documentation rather than extrapolating.
