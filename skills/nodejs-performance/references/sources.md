# Performance sources, version gates and evidence

## When to load this reference

Load this when a recommendation depends on the exact Node line, a diagnostic flag changed status, or you need the environment and evidence record for a measurement. Confirm the deployed runtime before using any gate below.

## Version gates observed

These gates are from the Node.js v26.14.0 documentation and release page, accessed 2026-12-07. A gate is not a guarantee that a downstream distribution or container image behaves the same way.

| Capability | Added | Later status | Consequence |
|---|---|---|---|
| `monitorEventLoopDelay()` | v11.10.0 | Current | Interval sampling by default; histogram values are nanoseconds. |
| `samplePerIteration` option | v26.5.0 | Current | Per-iteration sampling; different numbers from interval sampling. |
| `lowest`/`highest`/`figures` options | v26.11.0 | Current | Histogram range and precision control; not available on older lines. |
| `eventLoopUtilization()` | v14.10.0, v12.19.0 | Current | Cumulative or delta ELU; not a CPU metric. |
| `perf_hooks.eventLoopUtilization` alias | v25.2.0, v24.12.0 | Current | Named alias; older lines may expose it only on `performance`. |
| `--cpu-prof` | v12.0.0 | Stable v22.4.0, v20.16.0 | Writes a V8 sampling profile; default interval 1000 µs. |
| `--heap-prof` | v12.4.0 | Stable v22.4.0, v20.16.0 | Writes a sampling allocation profile. |
| `--prof` / `--prof-process` | Long-standing | Current | Tick profiler and log processor. |
| `--heapsnapshot-signal` | v12.0.0 | Current | Writes a heap snapshot on a signal; disabled by default. |
| `--heapsnapshot-near-heap-limit` | v15.1.0, v14.18.0 | No longer experimental in v25.4.0/v24.13.1/v22.22.1 | Writes snapshots as the heap approaches the limit; can still OOM. |
| `v8.writeHeapSnapshot()` | v11.13.0 | Current | Snapshot API; snapshot roughly doubles memory and blocks the loop. |
| `process.memoryUsage()` `external` | v7.2.0 | Current | C++ objects bound to JavaScript. |
| `process.memoryUsage()` `arrayBuffers` | v13.9.0, v12.17.0 | Current | ArrayBuffer allocations, included in `external`. |
| `process.getActiveResourcesInfo()` | v17.3.0, v16.14.0 | Stable v24.0.0, v22.16.0 | Resource types keeping the loop alive; not a full handle dump. |
| `server.closeAllConnections()` / `closeIdleConnections()` | v18.2.0 | Current | Forced and idle connection close for HTTP(S) servers. |
| `server.close()` closes idle connections before returning | v19.0.0 | Current | Changes drain behavior on older lines. |
| `server[Symbol.asyncDispose]()` | v20.4.0 | No longer experimental v24.2.0 | Optional async disposal; verify framework support. |
| Diagnostic report on signal | Current | Default signal `SIGUSR2`; `--report-signal` not supported on Windows | Ensure the report directory exists; a missing directory produces an error. |

The release page listed v26.14.0 "Lithium" as LTS, last updated 2026-11-30; v24 and v22 were also listed as LTS. Older lines such as v20, v18 and v16 were EOL. Do not promise production support for an EOL line without the owner's explicit risk decision.

## Source register

| Source | Version or date | Used for |
|---|---|---|
| Node.js, *Command-line options* | v26.14.0 docs, accessed 2026-12-07 | `--cpu-prof`, `--heap-prof`, `--prof`, `--heapsnapshot-signal`, `--heapsnapshot-near-heap-limit`, report flags. |
| Node.js, *Performance hooks* | v26.14.0 docs, accessed 2026-12-07 | Event-loop delay, ELU, marks, observers. |
| Node.js, *Process* | v26.14.0 docs, accessed 2026-12-07 | `memoryUsage()`, signal events, `exitCode`, active resources. |
| Node.js, *HTTP* | v26.14.0 docs, accessed 2026-12-07 | `server.close`, idle/forced close, async disposal. |
| Node.js, *V8* | v26.14.0 docs, accessed 2026-12-07 | Heap snapshot API and memory caveats. |
| Node.js, *Diagnostic report* | v26.14.0 docs, accessed 2026-12-07 | Report flags, signal, output and version history. |
| Node.js, *Diagnostics user journey* | Accessed 2026-12-07 | Choosing a diagnostic path. |
| Node.js, *Poor performance* | Accessed 2026-12-07 | CPU profiling entry points. |
| Node.js, *Understanding and tuning memory* | Accessed 2026-12-07 | Memory symptoms and tool selection. |
| Node.js, *Using heap profiler* | Accessed 2026-12-07 | Allocation sampling versus heap dump. |
| Node.js, *Using heap snapshot* | Accessed 2026-12-07 | Snapshot methods, memory and blocking caveats. |
| Node.js, *Tracing garbage collection* | Accessed 2026-12-07 | `--trace-gc` interpretation, scavenge and mark-sweep. |
| Node.js, *Profiling Node.js Applications* | Accessed 2026-12-07 | `--prof`/`--prof-process` and flame-graph reading. |
| Node.js, *Releases* | Last updated 2026-11-30; accessed 2026-12-07 | Supported lines and LTS status. |
| Clinic.js | 13.0.0 (npm latest, published 2023-06-28); accessed 2026-12-07 | Optional external diagnostic UI; verify Node compatibility and do not treat it as a primary source. |

## Commands exercised by the author

These commands were run on 2026-12-07 in a throwaway fixture with Node v26.14.0. They validate that the method produces the expected artifact; they are not a performance result for any project.

```bash
node --cpu-prof --cpu-prof-dir=/tmp/node-prof --cpu-prof-name='CPU.${pid}.cpuprofile' probe.mjs
node --heap-prof --heap-prof-dir=/tmp/node-prof probe.mjs
node --trace-gc probe.mjs
node --heapsnapshot-signal=SIGUSR2 --report-on-signal --report-signal=SIGUSR2 \
  --report-directory=/tmp/node-report server.mjs
kill -USR2 <pid>
kill -TERM <pid>
```

Observed: a `.cpuprofile`, `.heapprofile` and `.heapsnapshot` were written; `--trace-gc` emitted Scavenge lines; a diagnostic report appeared only after the report directory existed. The event-loop probe produced p50/p99 values in the expected millisecond range after nanosecond conversion. Do not copy those observations as a benchmark, capacity claim or project pass record.

## Evidence record

```text
Question and target:
Baseline (value, source, window):
Commit / Node version / OS image:
Container CPU quota and memory limit:
Process manager / replicas / grace period:
Workload and payloads:
Load generator and model (open/closed):
Warm-up / steady state / ramp / duration:
Runs and observed distribution:
Diagnostic(s) and artifact paths:
Change made:
Re-measurement (same workload, distribution, variance):
Residual bottleneck:
Shutdown test (signal, in-flight work, readiness, deadline, exit code):
Artifacts stored/redacted/deleted:
Approvals and access limits:
What was not measured:
```

## Source-use rules

- Record the exact Node version and release line, not just "Node 26".
- Record flag status if the line is older than the stabilization version.
- Do not compare numbers from interval and per-iteration event-loop sampling.
- Do not compare a laptop profile with a cgroup-limited container without saying so.
- Do not cite a profile, benchmark or APM number without its workload, environment and window.
- Treat Clinic.js, APM vendors and load generators as optional, versioned tools. Cite the installed version and fall back to Node's documented diagnostics when unavailable.
- Treat heap snapshots and profiles as sensitive data even when they look technical.
