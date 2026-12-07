# Node.js performance implementation

## When to load this reference

Load this when you have an approved measurement task and need the baseline record, metric selection, concrete event-loop/CPU/heap/GC methods, load-test design, shutdown checklist or the reporting template. The main `SKILL.md` carries the decision flow and safety rules.

## 1. Baseline and target record

A measurement without a stated workload is not a baseline. Record:

| Field | Example shape | Why it matters |
|---|---|---|
| Metric | p99 request latency; RSS; event-loop p99; startup ms; exit status | The number must be defined before the change. |
| Workload | endpoint or job, payload size, concurrency model, data set | A different workload is a different result. |
| Environment | commit, Node version, container limits, region, dependency versions | Local and production behavior differ. |
| Window | warm-up, steady state, ramp, duration, run count | Short or cold samples mislead. |
| Target | percentile and threshold, or a bounded budget | A baseline is not a pass. |
| Evidence | artifact path, dashboard query, command, log | Another engineer must reproduce the comparison. |

If the owner cannot provide a target, mark the result as `baseline only` and do not call it a regression or a success.

## 2. Choose the diagnostic from the symptom

| Symptom | First diagnostic | Supporting evidence |
|---|---|---|
| Tail latency with low average CPU | `monitorEventLoopDelay`, `eventLoopUtilization` | CPU profile, GC trace, dependency latency. |
| Sustained CPU saturation | `--cpu-prof` or `--prof` | Event-loop lag, throughput, error rate, per-request CPU. |
| Memory growth or OOM | `process.memoryUsage()`, heap snapshot | Retainer paths, GC trace, request/response sizes. |
| Periodic pause or throughput dip | `--trace-gc` | Allocation profile, heap limit, large-object retention. |
| Startup/cold start | Timing around import and first response | Import graph, top-level side effects, dependency count. |
| Deploy drops traffic | Process-level shutdown test | Readiness state, in-flight requests, drain deadline, exit code. |
| "How many connections?" | Load test with saturation curve | Open-model latency, errors, CPU/memory, queue depth. |

Do not start with a CPU profile for a memory symptom or a heap snapshot for a CPU symptom. The first diagnostic should be able to confirm or reject the leading mechanism.

## 3. Event-loop measurement

`monitorEventLoopDelay()` returns a histogram in nanoseconds. `eventLoopUtilization()` returns cumulative or delta `idle`, `active` and `utilization` values. ELU is not CPU utilization; it measures how much of the event-loop time was spent outside the event provider.

```js
import { monitorEventLoopDelay, eventLoopUtilization } from 'node:perf_hooks';

const lag = monitorEventLoopDelay({ resolution: 20 });
lag.enable();
let previous = eventLoopUtilization();

const timer = setInterval(() => {
  const delta = eventLoopUtilization(previous);
  previous = eventLoopUtilization();
  console.log(JSON.stringify({
    p50_ms: Number(lag.percentile(50)) / 1e6,
    p99_ms: Number(lag.percentile(99)) / 1e6,
    max_ms: Number(lag.max) / 1e6,
    elu: delta.utilization,
  }));
}, 10_000);

export function stopMetrics() {
  clearInterval(timer);
  lag.disable();
}
```

Operational notes:

- `resolution` is the interval-sampling rate in milliseconds; the default is 10 ms in the v26 documentation. Record the value.
- `samplePerIteration: true` is available on v26.5.0+. It samples once per loop iteration and does not keep an idle loop alive. Its numbers are not comparable with interval sampling.
- `lowest`, `highest` and `figures` were added on v26.11.0. On older lines, use the supported options only.
- `lag.max` and percentiles are histogram values; convert to milliseconds explicitly for reports.
- Call `lag.disable()` during shutdown so the sampling timer does not keep the process alive or distort drain timing.
- A low average lag can still hide a p99 stall. Report percentiles and the observation window.

## 4. CPU profiling

### Sampling with `--cpu-prof`

```bash
mkdir -p /tmp/node-prof
node --cpu-prof \
  --cpu-prof-dir=/tmp/node-prof \
  --cpu-prof-name='CPU.${pid}.cpuprofile' \
  app.mjs
```

The flag starts the V8 CPU profiler at startup and writes a `.cpuprofile` before exit. The default sampling interval is 1000 microseconds; `--cpu-prof-interval` changes it. The profile can be opened in browser developer tools or a compatible flame-graph viewer. The profile is only representative if the process ran the workload long enough and exited in a controlled way.

### Tick profiling with `--prof`

```bash
NODE_ENV=production node --prof app.mjs
node --prof-process isolate-*.log > /tmp/processed.txt
```

`--prof` writes a V8 tick log; `--prof-process` turns it into a readable summary. Read the summary's bottom-up/heavy sections for self time and the call path. A tick profile is useful when the built-in sampling profile is unavailable or when comparing with an existing workflow.

### Interpreting a profile

- **Self time** is time in the function itself; **total time** includes callees. A high total with low self may mean the work is in a dependency or a blocking call.
- A hot function is not automatically the defect. JSON parsing, template rendering, validation, serialization and logging are common CPU sinks that may be doing necessary work.
- A blocked event loop can look like a single hot synchronous call. Check the call's duration and whether it can be streamed, batched, cached or moved to a worker.
- Do not compare profiles taken under different workloads, payloads or CPU limits. Record the environment and sampling interval.

## 5. Memory, allocation and GC

### Quick field metrics

```js
import { memoryUsage } from 'node:process';

console.log(memoryUsage());
// { rss, heapTotal, heapUsed, external, arrayBuffers }
```

- `rss` is resident process memory; it includes native allocations and does not shrink immediately after a collection.
- `heapTotal`/`heapUsed` describe V8's heap.
- `external` covers C++ objects bound to JavaScript; `arrayBuffers` covers ArrayBuffer allocations and is included in `external`.
- A rising `rss` with stable `heapUsed` may be native memory, buffers, fragmentation or allocator behavior, not a JavaScript leak.

### Heap snapshots

```bash
node --heapsnapshot-signal=SIGUSR2 app.mjs
kill -USR2 <pid>
```

Alternatives are the inspector's Memory panel, `v8.writeHeapSnapshot()` inside the process, or `--heapsnapshot-near-heap-limit` to capture as the limit approaches. A snapshot:

- describes reachable objects at one instant;
- can require memory comparable to the heap and blocks the event loop while it is written;
- covers one V8 isolate; a main-thread snapshot does not include worker heaps;
- may contain request data, tokens or personal data.

Take snapshots from a replica with headroom, at the same workload phase, and compare retainer paths rather than only total size. A retained-size increase is a lead, not proof of a leak; confirm the object is still reachable when it should not be.

### Allocation profiling

`--heap-prof` samples allocations and writes a `.heapprofile` on exit. Use it when the question is "what allocates so much?" rather than "what is retained now?" The allocation timeline shows where churn originates; it does not replace a retained-object snapshot.

### GC traces

```bash
node --trace-gc app.mjs 2> /tmp/gc.log
```

Read the collection type, heap before/after, pause time and reason. A `Scavenge` is a young-generation collection; `Mark-sweep`/`Mark-compact` are full or old-generation work. Frequent short scavenges may be normal; long or frequent mark-sweeps, rising post-collection heap, or allocation-failure reasons point to pressure.

A useful leak-versus-cache experiment:

1. Hold a representative workload at steady state.
2. Sample `heapUsed` and RSS after collections over a fixed window.
3. Compare a snapshot at the start and end; inspect retainer paths for objects that should have been released.
4. If the growth plateaus at a bound with an eviction policy, it is a cache; document the bound and its metrics.
5. If it grows without a ceiling, fix the retention or bound the cache. Raising `--max-old-space-size` only moves the failure later.

## 6. Load testing and saturation

Use the project's existing load tool. Record its version and the exact script or scenario.

- **Payloads and data** must match the production distribution closely enough for the question. A tiny JSON body will not reproduce a large-payload parse.
- **Warm-up** separates JIT, connection and cache effects from steady state.
- **Open versus closed model.** An open model issues requests on a schedule independent of responses; a closed model waits for each response. Under saturation, a closed model can under-report latency because it stops sending when the system is slow. This is coordinated omission. Prefer an open model, or correct the reported latency and label the model.
- **Saturation curve.** Run increasing concurrency or arrival rate until throughput plateaus and errors/latency rise. Report the knee, not a single peak number.
- **Little's law** is a reasoning aid: concurrency = throughput × latency, in consistent units. It helps sanity-check a queue or pool measurement; it does not replace measurement.
- **Environment.** CPU quota, memory limit, network latency, noisy neighbours, database size and cache state all change the result. Record them.
- **Stop condition.** Define error-rate, latency or duration limits before the run; stop rather than pushing a failing system further.

Never present one run as a capacity guarantee. A capacity statement should include payload, model, hardware, dependencies, error budget, duration and observed variance.

## 7. Shutdown and drain checklist

1. Receive `SIGTERM`/`SIGINT` through the process handler; make shutdown idempotent.
2. Flip readiness to false and wait for the platform to stop routing new traffic.
3. Stop accepting new connections/work; reject or queue new work deliberately.
4. Close idle connections and let in-flight requests finish within a deadline.
5. Force-close remaining connections at the deadline; abort long-running work with a signal where supported.
6. Close databases, queues, caches, telemetry exporters and file handles in dependency order.
7. Flush logs/metrics within a bounded time; do not let an exporter block exit indefinitely.
8. Set the exit code and let the process exit naturally, or use a documented forced exit as a last resort.

```js
let draining = false;

async function shutdown() {
  if (draining) return;
  draining = true;
  setReady(false);

  const deadline = setTimeout(() => server.closeAllConnections(), 10_000).unref();
  server.closeIdleConnections();
  server.close(async (error) => {
    clearTimeout(deadline);
    await closeDatabase();
    await closeQueue();
    process.exitCode = error ? 1 : 0;
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
```

Adapt the readiness call and resource list to the framework. Check the deployed line for `server.closeIdleConnections()`/`closeAllConnections()`; both were added in v18.2.0. `server.close()` stops accepting new connections and, since v19.0.0, closes idle connections before returning. The deadline must be shorter than the orchestrator's grace period, leaving time for resource close and log flush.

Verification is a process-level test: start the service, send an in-flight request, send `SIGTERM`, observe readiness, confirm the request finishes or fails within the deadline, confirm resources close, and record the exit code. A unit test that calls `shutdown()` is not sufficient.

## 8. Observability handoff

Emit enough to diagnose the next incident without re-running the profiler:

- event-loop delay histogram (p50/p99/max) and ELU;
- RSS, `heapUsed`, `heapTotal`, `external` and `arrayBuffers`;
- GC pause counts/durations and heap limit;
- active resource types via `process.getActiveResourcesInfo()` where supported;
- request rate, error rate, latency histogram and queue depth;
- pool/worker utilization and saturation;
- readiness/drain state and process start time;
- profile/snapshot collection events, with access controls.

Do not emit request bodies, tokens, full URLs with secrets or raw heap contents. A metric label must not create unbounded cardinality.

## 9. Regression prevention

- Keep the baseline and workload record in the repository when the team will repeat it.
- Put deterministic, low-noise checks in CI (startup budget, a small relative latency budget, a memory ceiling on a fixed workload) as warnings first.
- Run heavy load tests on isolated hardware, not shared runners.
- Use relative budgets with generous thresholds, or a statistical comparison over multiple runs; a single noisy sample is not a gate.
- Re-baseline after an intentional architecture, dependency or traffic change, with a dated note and owner approval.

## 10. Report template

```text
Question and target:
Baseline (metric, value, window, environment):
Workload and generator:
Node version / commit / container limits:
Diagnostic used and why:
Observed distribution (p50/p95/p99, errors, throughput):
Hypothesis and mechanism:
Change made:
Re-measurement (same workload, distribution, variance):
Residual bottleneck:
Shutdown verification (signal, in-flight work, deadline, exit code):
Artifacts and access restrictions:
What was not measured:
```

State limitations explicitly. Do not write a percentage improvement unless the before/after runs used the same workload and environment and the difference exceeds the observed variance.

## Sources

- Node.js v26.14.0, *Command-line options*, *Performance hooks*, *Process*, *HTTP*, *V8* and *Diagnostic report*, accessed 2026-12-07.
- Node.js, *Diagnostics user journey*, *Poor performance*, *Understanding and tuning memory*, *Using heap profiler*, *Using heap snapshot*, *Tracing garbage collection* and *Profiling Node.js Applications*, accessed 2026-12-07.
- Exact version gates and the evidence record are in `references/sources.md`.
