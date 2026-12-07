# Sources and verification log

## When to load this reference

Load when citing Node.js behaviour, checking whether an API exists on the target line, or recording what was actually verified. Do not treat this page as a substitute for the project's runtime check.

## Primary sources consulted

| Source | Version / date | Used for |
|---|---|---|
| Node.js, *Releases* | Checked 2026-12-07; latest LTS 26.14.0 | Support status: 26, 24, 22 LTS; 20 and 25 EOL; 27 alpha |
| Node.js API documentation | v26.14.0, checked 2026-12-07 | API signatures, history blocks, stability markers |
| *The Node.js event loop, timers, and `process.nextTick()`* | Checked 2026-12-07 | Phases, microtasks, libuv 1.45.0 / Node.js 20 timer ordering |
| *Stream* | v26.14.0 | `pipeline`, `finished`, `highWaterMark`, backpressure, object mode |
| *Web Streams* | v26.14.0 | Conversion and interoperability, not the primary stream API |
| *Worker threads* | v26.14.0 | Stable since v12.11; worker lifecycle, messaging, `resourceLimits` |
| *Child processes* | v26.14.0 | `exec` vs `execFile`/`spawn`, shell, `maxBuffer` |
| *Cluster* | v26.14.0 | Round-robin default except Windows; shared server handle |
| *Process* | v26.14.0 | Signals, `beforeExit`, `exit`, `uncaughtException`, `getActiveResourcesInfo` |
| *HTTP* | v26.14.0 | `server.close`, `closeIdleConnections`, `closeAllConnections` (v18.2.0) |
| *Asynchronous context tracking* | v26.14.0 | `AsyncLocalStorage`, stable since v16.4.0 |
| *Performance hooks* | v26.14.0 | `monitorEventLoopDelay` (v11.10.0), event-loop utilization |
| *Timers* | v26.14.0 | Timer reference behaviour, `unref`, `setImmediate` |
| *Errors* | v26.14.0 | Error codes and classes referenced by runtime failures |
| *Modules: Packages* | v26.14.0 | `type`, `exports`, `imports`, conditional exports |
| *Modules: ECMAScript modules* | v26.14.0 | ESM detection, `import.meta`, `createRequire`, top-level await |
| *Diagnostics: poor performance* | Checked 2026-12-07 | Profiling entry points; escalated to the performance child |
| *Diagnostics: memory* | Checked 2026-12-07 | Memory investigation entry points |
| *Security best practices* | Checked 2026-12-07 | Process hardening, shell and deserialisation risks |

URLs are listed in each `SKILL.md` source section. The docs root is https://nodejs.org/api/ and the release schedule is https://nodejs.org/en/about/previous-releases.

## Facts verified at the checked date

- Latest LTS was Node 26.14.0. LTS lines were 26 (Lithium), 24 (Krypton) and 22 (Jod). Node 20 (Iron) and 25 were end-of-life.
- The event-loop guide states that starting with libuv 1.45.0 (Node.js 20), timers run after the poll phase in each iteration, with one timer run before entering the loop for compatibility.
- `stream/promises` exposes `pipeline` and `finished` (added v15.0.0); `pipeline` supports an `AbortSignal`, async generators and an `end` option.
- `writable.write()` returns `false` when the buffer is at or above `highWaterMark`; `'drain'` signals when to resume. `highWaterMark` is a threshold, not a strict limit.
- `worker_threads` is stable (experimental flag removed v11.7.0, stable v12.11.0). Messages use the HTML structured clone algorithm.
- `cluster` uses round-robin distribution by default on all platforms except Windows; workers are forked via `child_process.fork()`.
- `process.getActiveResourcesInfo()` was added in v17.3.0/v16.14.0 and became stable in v24.0.0/v22.16.0.
- `server.closeIdleConnections()` and `closeAllConnections()` were added in v18.2.0; from v19, `server.close()` also reaps idle keep-alive connections.
- `AsyncLocalStorage` became stable in v16.4.0; `monitorEventLoopDelay` was added in v11.10.0.
- `child_process.exec()` spawns a shell, while `execFile()` does not by default and is the safer choice for untrusted arguments.

## Facts not verified here

These require project or platform evidence and must not be asserted:

- The framework version's lifecycle hooks and supported Node.js range.
- The production platform's termination grace period, restart policy and probe semantics.
- Native addon prebuild availability for a specific ABI.
- Any project latency, throughput, memory, CPU or capacity number.
- Whether a given deployment actually runs the image or runtime version in its manifest.
- Behaviour of a Node.js line other than the one whose docs were opened.

## Version-note format

When a recommendation depends on a version, record it as:

```text
Claim: <API or behaviour>
Target line: <node --version output>
Source: <page URL> (checked <date>, history says <version>)
Project check: <command and observed output>
Status: verified | unverified | not applicable
```

A claim without a target line and a project check is background, not evidence.

## Citation rules

- Cite the API page for the line in use, not a search result or a blog.
- Quote the `History` block when the answer depends on when an API appeared or became stable.
- Prefer a one-line runtime check over a compatibility table when the question is "does this exist here?".
- Never cite a benchmark, throughput figure or memory limit that this repository did not measure.
- When a source is unavailable, say so and keep the recommendation conditional.

## Maintenance

Release status and API stability change. Re-check the release schedule and the specific API page before a support, upgrade or security claim. Update this log only with sources that were actually opened; keep the checked date.
