# Node.js performance failure modes

## When to load this reference

Load this when a latency, memory, GC, capacity or shutdown symptom needs a mechanism and a safe next step. Use the main skill for the measurement workflow and `references/implementation.md` for commands and templates.

## Symptom-to-mechanism map

| Symptom | Likely mechanism | First check | Safe next step |
|---|---|---|---|
| p99 latency spikes, average CPU flat | Event loop blocked by synchronous work, GC, or a timer burst | `monitorEventLoopDelay` plus a CPU profile | Identify the blocking call or collection; move, stream, batch or bound it. |
| CPU near limit, throughput flat | CPU-bound application or dependency code | `--cpu-prof`/`--prof` self time | Optimize the dominant self-time path or move work to a worker. |
| ELU near 1 while CPU looks idle | A synchronous call blocked the loop; the CPU had nothing to run | Confirm with a profile and the call path | Remove the blocking call; ELU is not a CPU metric. |
| RSS grows to the limit, heapUsed flat | Native memory, buffers, allocator behavior or external memory | `memoryUsage()` fields and a heap snapshot | Inspect buffers/external allocations; do not assume a JavaScript leak. |
| heapUsed grows after collections | Retained JavaScript objects | Snapshot diff and retainer paths | Release the reference, bound the cache, or fix the owner lifetime. |
| Frequent GC, low throughput | High allocation rate or heap pressure | `--trace-gc`, allocation profile | Reduce churn or large-object copies; verify with the same workload. |
| Heap snapshot triggers OOM | Snapshot needs memory comparable to the heap and blocks the loop | Process limit and heap size | Use a replica with headroom, reduce heap, or use allocation profiling. |
| Requests wait but no CPU is busy | Downstream I/O, pool exhaustion, queueing or DNS | Dependency latency and pool/queue metrics | Fix the dependency/pool; do not optimize Node code blindly. |
| Load generator reports low latency while users time out | Closed-model coordinated omission | Generator model and concurrency | Use an open model or correct the latency; state the model. |
| Deploy drops requests | Readiness not flipped, drain too short, or forced exit | Process-level SIGTERM test | Flip readiness, drain, force-close at a deadline inside the grace period. |
| Process hangs after SIGTERM | A connection, timer or resource never closes | Shutdown logs and active resource types | Add a deadline, abort signal and forced close; close resources in order. |
| Local benchmark is much faster | cgroup CPU throttling, memory limit, noisy neighbours or network | Compare limits and environment | Measure in a representative environment; state the difference. |

## Event-loop lag

Event-loop delay measures how late the loop is relative to its timer. It rises when a callback runs too long, when a microtask queue is starved, or when GC pauses the isolate.

Common causes to check:

- synchronous JSON parse/stringify of large payloads;
- synchronous filesystem or crypto calls in a request path;
- large sorts, regexes, template rendering or validation;
- compression/encryption on the main thread;
- logging or serialization of large objects;
- a burst of timers or `setImmediate` callbacks;
- garbage collection from allocation churn;
- a dependency doing any of the above behind a synchronous API.

Do not respond by adding a timer, `setImmediate` or a larger thread pool without identifying the blocking call. Those can move latency around without reducing work.

## Leak versus cache

A growing heap is not automatically a leak. Distinguish:

- **Bounded cache:** growth stops at a configured bound, entries expire or are evicted, and the cache is observable. This can be intentional; document the bound and memory budget.
- **Unbounded retention:** growth continues with request count, no eviction policy, or objects remain reachable through a global map, listener, closure, promise chain or queue. This is a leak for practical purposes.

Method:

1. Reproduce a steady workload long enough to see the trend.
2. Compare `heapUsed`/RSS after collections at two or three points.
3. Take heap snapshots at the same workload phase.
4. Inspect retainer paths for objects that should have been released.
5. Check listeners, global maps, module-level caches, unresolved promises, timers and buffers.
6. Bound or release the retention, then re-measure the same workload.

Raising `--max-old-space-size` is not a fix. It can be a temporary mitigation while a leak is investigated, but it moves the OOM later and may increase pause time.

## GC pressure

`--trace-gc` shows collection type, heap before/after, pause time and reason. Interpret in context:

- Frequent `Scavenge` with a small live set can be normal; examine allocation rate and pause impact.
- Frequent or long `Mark-sweep`/`Mark-compact` with a rising post-collection heap suggests retention or an undersized heap for the workload.
- Allocation-failure reasons and heap near the limit indicate pressure.
- A larger heap can reduce collection frequency but increase pause duration and memory footprint.
- A smaller heap can increase collection frequency and CPU cost.

Reduce allocation churn before changing heap size: avoid copying large buffers, reuse where safe, stream instead of buffering, avoid logging bodies, and release references after use. Verify with the same workload; a GC trace from a different input proves nothing.

## CPU profiles

- A profile with too few samples is noise. Run a representative window, not a two-second startup.
- Self time identifies the function doing the work; total time includes callees. A high total may point at a dependency or a blocking call.
- A hot function can be a symptom: JSON parsing, validation, serialization, logging and compression are common.
- A profile from a container with CPU throttling includes throttled wall time; compare with the same limits.
- `--cpu-prof` writes on exit. If the process is killed with `SIGKILL` or never exits, the profile may be missing or truncated. Trigger a controlled shutdown.
- Do not optimize a function that is not on the measured hot path just because it looks inefficient.

## Load-test and capacity failures

- **Closed-model coordinated omission.** A generator that waits for each response sends less load when the system slows, so it reports lower latency than users experience. Use an open model or correct the measurement.
- **Unrepresentative payload.** Small bodies, cached data or a single hot key hide serialization, database and GC costs.
- **No warm-up.** JIT, connection pools, TLS sessions and caches change the first samples.
- **Single run.** Report a distribution and variance across runs; a single peak is not capacity.
- **Shared runner.** Noisy neighbours and CPU steal make CI benchmarks flaky. Use relative budgets, repeated runs or isolated hardware.
- **No stop condition.** Define error and latency limits before the run; stop before causing an incident.
- **Production without approval.** Never load-test production without written authorization, a bounded duration and an abort plan.

A capacity statement is only valid for the tested payload, concurrency model, hardware, dependency state, error budget and duration.

## Shutdown failures

| Failure | Mechanism | Recovery |
|---|---|---|
| New requests after SIGTERM | Readiness still true, or the server still accepts connections | Flip readiness first and stop accepting new work. |
| In-flight request killed | No drain window, or deadline shorter than request duration | Size the deadline from measured request durations; force-close after it. |
| Hang after drain | Keep-alive/idle connection, timer, pool or exporter never closes | Close idle connections, bound resource close, unref or stop timers, force-close remaining sockets. |
| Handler ignores abort | Long query/stream continues after shutdown starts | Pass an abort signal and enforce a deadline; close the resource. |
| Exit code wrong | `process.exit(0)` hides failure, or `exitCode` never set | Set `process.exitCode` from the shutdown result; avoid `process.exit()` before cleanup. |
| Grace period exceeded | Orchestrator kills before the app finishes | Make the app deadline shorter than the platform grace period and test it. |
| Works locally, fails in deployment | Local signal or no in-flight request | Test with the real signal and a real in-flight request under the platform. |

Signal handlers run asynchronously. If the event loop is otherwise empty, the process can exit before a handler finishes; keep the work alive deliberately and bound it. Signals are not available in worker threads.

## Security and data-handling failures

- A CPU profile can contain file paths, function names, request handlers and dependency code.
- A heap snapshot can contain request bodies, tokens, credentials, personal data and database rows.
- A diagnostic report can contain environment variables, resource usage and stack traces.
- A load test can create real orders, send real email or mutate production data.

Collect only with authorization, restrict access, redact or delete after analysis, and never attach raw production profiles to a public issue. If a secret appears in an artifact, stop, remove the artifact, rotate the credential and record the incident through the appropriate security channel.

## Reporting blocked work

State:

- the metric and workload that could not be measured;
- the environment or approval that was missing;
- what was measured instead and why it is not equivalent;
- the residual uncertainty;
- the smallest next step that would unblock it.

Never present an unrun profile, an unapproved production test, a single run or a local benchmark as proof of production behavior.

## Sources

- Node.js v26.14.0, *Performance hooks*, *Process*, *HTTP*, *V8*, *Command-line options* and *Diagnostic report*, accessed 2026-12-07.
- Node.js, *Diagnostics user journey*, *Poor performance*, *Understanding and tuning memory*, *Using heap profiler*, *Using heap snapshot*, *Tracing garbage collection* and *Profiling Node.js Applications*, accessed 2026-12-07.
- Version gates and the evidence record are in `references/sources.md`.
