---
name: nodejs-performance
description: "Measure and improve Node.js runtime performance and shutdown reliability using baselines, event-loop metrics, CPU and heap profiles, GC traces, load tests and graceful-drain design. Use when latency, memory, event-loop lag, capacity, cold start or SIGTERM behavior needs evidence rather than guesswork. Does not own stream/worker mechanics, database tuning, frontend budgets or general capacity planning."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nodejs
  category: languages
  kind: capability
---

# Node.js performance

## Purpose and activation

Performance work starts with a baseline, a workload and a target. A technique without those three is not an optimization; it is a change. Use this skill to measure, attribute and improve Node.js process behavior, and to verify that the process drains safely under deployment pressure.

Activate when:

- p99 latency rises while average CPU looks flat, or event-loop delay is high;
- RSS or `heapUsed` grows until the pod is OOM-killed, or GC pauses and retained memory dominate; distinguish a leak from an intentional cache;
- startup imports dominate a serverless cold start, or a benchmark must be repeatable enough for CI;
- you need a capacity number for connections or worker count, or deploys drop requests because the process exits on `SIGTERM`, ignores a drain deadline or closes resources in the wrong order.

Outcome: a recorded baseline, a symptom-matched diagnostic, one explained change, a re-measurement under the same workload, and a verified shutdown path with stated limits.

## When not to use

- **The bug is stream, backpressure, worker, cancellation or event-loop mechanics, or the bottleneck is a database query/connection pool, or the work is frontend rendering/bundle size.** Use `nodejs-runtime`, `database-performance` (planned) or `frontend-performance` (planned) and the detected framework skill; this skill measures the impact.
- **You need production metrics, dashboards or traces, general profiling, capacity planning beyond one service, or load-test tooling.** Use `observability-metrics`, `performance-profiling`, `performance-capacity` and `testing-load` (all planned); this skill defines the Node measurements and verification.
- **The change is a package-shape or startup-import question.** Use `nodejs-packaging` for the module graph, then return here to measure it.
- **The regression is unexplained and urgent.** Stabilize or roll back first with `reliability-rollback`; profile the stable system afterward.
- **The request is to "just add more memory/CPU" or to disable readiness during deploys.** That is not a diagnosis and can hide a leak or cause dropped traffic.
- **A plain SIGTERM bug with no measurement** — requests dropped, no exit, wrong exit code — belongs to `nodejs-runtime`; this skill owns measured drain and latency behavior under load.

## Project discovery

Record these before measuring:

1. **Runtime and deployment.** `node -v`, architecture, OS image, container CPU quota and memory limit, cgroup version, process manager, replicas, orchestrator grace period and whether the shape is server, serverless, worker, CLI or batch.
2. **Symptom and timing.** Exact metric, percentile, start time, release/commit, traffic mix and whether the symptom is constant, periodic or load-dependent.
3. **Baseline data.** Existing APM, metrics, logs, event-loop lag, heap/RSS, GC pauses, active handles, queue depth and error rate. Note the sampling window and gaps.
4. **Workload.** Endpoint or job, request/response sizes, concurrency model, open versus closed load, warm-up, ramp, data set and dependency latency.
5. **Dependencies.** Database, cache, queue, upstream services and DNS. Separate their latency from Node execution before blaming the runtime.
6. **Constraints and acceptance.** Approval for production-like measurement, PII/secrets in profiles, retention, change freeze, rollback, target percentile, max RSS, startup budget and shutdown deadline.

If no target exists, label the measurement a baseline and ask the owner for a threshold. Do not invent a capacity number or a percentage improvement.

## Workflow

1. **Write the baseline, target and workload.** Record metric, environment, window, percentile, current value, target and evidence path. Prefer a production-like environment with the same CPU/memory limits; otherwise use a replica and say so. Warm up the JIT, pools and caches before steady state.

2. **Measure the event loop first when latency is the symptom.** Lag and utilization separate "blocked loop" from "waiting on I/O" faster than a CPU profile.

   ```js
   import { monitorEventLoopDelay, eventLoopUtilization } from 'node:perf_hooks';
   const lag = monitorEventLoopDelay({ resolution: 20 });
   lag.enable();
   let previous = eventLoopUtilization();
   const timer = setInterval(() => {
     const delta = eventLoopUtilization(previous);
     previous = eventLoopUtilization();
     console.log({ p50_ms: Number(lag.percentile(50)) / 1e6,
       p99_ms: Number(lag.percentile(99)) / 1e6, elu: delta.utilization });
   }, 10_000).unref();
   export function stopMetrics() { clearInterval(timer); lag.disable(); }
   ```

   Delays are reported in nanoseconds; convert explicitly. `monitorEventLoopDelay` uses interval sampling by default and per-iteration sampling on v26.5.0+; the two modes must not be compared. ELU is event-loop utilization, not CPU utilization.

3. **Profile CPU when the loop is busy or a function is suspected.** `--cpu-prof` writes a V8 sampling profile; `--prof` plus `--prof-process` writes a processed tick profile.

   ```bash
   mkdir -p /tmp/node-prof
   node --cpu-prof --cpu-prof-dir=/tmp/node-prof --cpu-prof-name='CPU.${pid}.cpuprofile' app.mjs
   node --prof app.mjs && node --prof-process isolate-*.log > /tmp/processed.txt
   ```

   Read self time versus total time; a hot function may be a symptom of a blocking call or allocation. A flame graph shows where samples accumulated, not why a request waited. Profile a representative window, not a two-second startup.

4. **Investigate memory with the right tool.** `process.memoryUsage()` reports `rss`, `heapTotal`, `heapUsed`, `external` and `arrayBuffers`. `--heap-prof` samples allocations; a heap snapshot shows retained objects and retainer paths; `--trace-gc` shows collection behavior.

   ```bash
   node --heap-prof --heap-prof-dir=/tmp/node-prof app.mjs
   node --trace-gc app.mjs 2> /tmp/gc.log
   node --heapsnapshot-signal=SIGUSR2 app.mjs
   kill -USR2 <pid>
   ```

   A snapshot can require memory comparable to the heap and blocks the event loop; take it from a replica with headroom, not a pod already at its limit. A main-thread snapshot excludes worker heaps. Compare snapshots taken at the same workload phase.

5. **Decide leak versus cache with an experiment.** Hold the workload steady, sample `heapUsed`/RSS after collections over a defined window, and compare snapshots. A cache is bounded and has an eviction policy; a leak keeps growing without a ceiling. Record the retainer path before changing code.

6. **Test load with a model, not a single run.** Use representative payloads, warm-up, steady state, a ramp and a stop condition. Prefer an open-model generator or correct for coordinated omission; a closed generator that waits for each response under-reports latency at saturation. Record generator version, concurrency, duration, data, environment and error rate. Never target production without explicit authorization.

7. **Change one thing and predict the effect.** Examples: stream instead of buffer, bound a cache, move CPU work to a worker, remove a startup import, reduce per-request allocation or size a pool from measured queue behavior. Keep a rollback path. Do not combine unrelated optimizations in one measurement.

8. **Re-measure with the same workload.** Compare distributions and error rates, not one number. Check whether the fix moved the bottleneck into memory, GC, a dependency or shutdown. Report variance and the limits of the environment.

9. **Design and verify shutdown.** Flip readiness, stop accepting work, close idle connections, let in-flight work finish, force-close at a deadline, close resources in order and set the exit code. Distinguish liveness from readiness.

    ```js
    let draining = false;
    async function shutdown() {
      if (draining) return; draining = true;
      setReady(false); // platform-specific readiness state
      const deadline = setTimeout(() => server.closeAllConnections(), 10_000).unref();
      server.closeIdleConnections();
      server.close(async (error) => {
        clearTimeout(deadline);
        await closeDatabase(); await closeQueue();
        process.exitCode = error ? 1 : 0;
      });
    }
    process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
    ```

    The deadline must fit inside the orchestrator's grace period. A handler that ignores an abort signal or a connection that never closes needs a bounded forced close, not an infinite wait. Confirm `closeAllConnections()`/`closeIdleConnections()` on the deployed line.

10. **Report.** Include baseline, target, method, environment, distribution, run count, variance, residual bottleneck and untested modes. A capacity or improvement claim must not exceed the data collected.

### Decision points

- **Event loop, CPU, heap or GC?** Start with the symptom. Latency with low CPU suggests lag or I/O; a busy loop suggests CPU; steady growth suggests retention; periodic spikes suggest GC or a timer burst.
- **Production or reproduction?** Measure production when approved and low-overhead; otherwise reproduce with representative limits. Keep low-noise relative budgets in CI and heavy load tests on isolated hardware.
- **Fix retention or raise the heap limit?** Fix retention. Raising the limit only delays the failure unless the cache is intentionally bounded and measured.
- **Worker, queue or scale out?** Use measured CPU saturation, queue depth and memory per worker. More workers can worsen memory and context switching.
- **Graceful deadline or immediate close?** Drain within a deadline sized to real request durations; force-close after it. Never disable readiness to hide a drain bug.

## Correctness, security, performance and operations

**Correctness**

- Compare the same workload, data set, commit and environment. A faster endpoint with different inputs is not a regression fix.
- Use percentiles and distributions; mean latency hides tails and a single run is not a distribution. Convert units explicitly: event-loop histogram values are nanoseconds, timers/latency usually milliseconds and memory bytes.
- ELU measures event-loop activity, not CPU. A process can show high ELU while the CPU is mostly idle because a synchronous call blocked the loop.
- `--cpu-prof` and `--heap-prof` write on exit and can miss a server that never exits; trigger a controlled shutdown or use an inspector workflow. Snapshots show reachable objects at one instant; allocation profiles show where allocations happened.

**Security**

- CPU profiles, heap snapshots and diagnostic reports can contain source paths, request data, tokens and personal data. Collect only with authorization, restrict access, and redact or delete after analysis.
- Do not expose the inspector or a profiling endpoint to an untrusted network. Production profiling needs an approved, time-bounded path.
- A load test against production requires written approval, a stop condition, bounded duration and an abort plan. Never target a third party.
- Do not disable authentication, rate limits, TLS or readiness checks to make a measurement or deploy pass.

**Performance**

- Sampling interval changes what you see. A coarse event-loop resolution can hide short stalls; an aggressive profile adds overhead. Record the setting.
- Container CPU quotas and cgroup memory limits create throttling and OOM behavior that a laptop benchmark will not reproduce.
- Coordinated omission under-reports latency when a closed-loop generator waits for slow responses. Use an open model or correct the reported latency and state the model.
- JIT and pool warm-up distort early samples; separate warm-up from steady state. A capacity number is specific to payload, concurrency model, hardware, dependencies, error budget and duration.

**Maintainability**

- Keep measurement scripts and the baseline record in the repository when the team will repeat them.
- Give each budget one owner and one threshold. Prefer a few stable metrics over a large, noisy suite; re-baseline only by explicit decision and record why.

**Operations**

- Emit the signals the next incident needs: event-loop lag histogram, RSS/heap, active handles, GC pauses, queue depth, drain state, request rate and error rate.
- Align readiness, drain deadline and the platform's termination grace period. A correct handler with a deadline longer than the grace period still gets killed.
- Test the real signal (`SIGTERM`) and the real in-flight request path. A unit test that calls a shutdown function is not process-level verification.
- Keep rollback available. A change that improves a benchmark but increases memory or error rate is not automatically a win.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Optimizing without a baseline | Complexity grows, no metric moves | Revert, define the metric and workload, measure first. |
| Averages hide tails | Mean latency is fine, p99 is pathological | Use histograms/percentiles and event-loop delay distributions. |
| Coordinated omission | Load generator reports low latency while users time out | Use an open model or correct the measurement; state the model. |
| Leak versus cache confusion | RSS grows; team calls it a cache | Snapshot diff and retainer paths; require a bound and eviction policy for any cache. |
| Buffer/string retention | Large payloads stay reachable through closures, logs or caches | Release references, stop logging bodies, stream and bound in-flight work. |
| GC thrash | Heap near limit, frequent collections, low throughput | Reduce allocation churn; verify with GC traces instead of guessing heap size. |
| Worker/pool mis-sizing | CPU starved or memory/context switching excessive | Size from measured CPU and queue behavior; cap the queue. |
| Shutdown deadlock | Drain waits on a connection that never closes | Deadline, forced close, abort-aware handlers and a process-level test. |
| Heap snapshot OOM | Snapshot triggers the OOM killer | Use a replica with headroom, reduce heap or capture an allocation profile instead. |
| Platform mismatch | Local benchmark misses cgroup throttling or network latency | Measure in a representative environment and state the difference. |

If work is blocked, state what could not be measured, why, what was measured instead, and what access or environment would unblock it. Never present an unrun profile, an unapproved production test or a single run as proof.

## Verification and completion criteria

Use project-native commands and retain the artifacts:

- `node -v` and the deployed image/commit — record with every result.
- `node --cpu-prof --cpu-prof-dir=<dir> <entry>`, `node --heap-prof --heap-prof-dir=<dir> <entry>`, `node --trace-gc <entry>` and `node --heapsnapshot-signal=SIGUSR2 <entry>` — confirm the expected artifact and a representative window.
- The event-loop script or equivalent `perf_hooks` measurement, plus the detected load generator — record p50/p99/max lag, ELU, concurrency model, duration, warm-up, payload, runs and error rate.
- Process-level shutdown test — send `SIGTERM` during in-flight work and confirm readiness flips, requests complete or fail within the deadline, resources close and the exit code is correct.

Complete when:

1. a baseline and target were recorded before the change, and the diagnostic matches the symptom (loop, CPU, heap, GC or shutdown);
2. the same workload was re-measured with a distribution and variance, not one number;
3. the report names the environment, limits, run count and residual bottleneck;
4. shutdown was verified with the real signal and a deadline inside the platform grace period;
5. no capacity or improvement claim exceeds the data, and profile/snapshot artifacts follow the data-handling decision.

## Related first-party skills

Load only what the task needs. If a named skill is planned or unavailable, apply this skill's method and record the gap.

- `nodejs` and `nodejs-runtime` — family context, or stream/worker/cancellation/event-loop mechanics; `nodejs-packaging` — startup cost, duplicate packages or module-graph shape.
- `performance` (ready), `performance-profiling` (planned), `performance-optimization` (planned) and `performance-capacity` (planned) — general method, broader optimization and capacity beyond one service.
- `testing-load` (planned), `observability-metrics` (planned), `backend-performance` (planned) and `database-performance` (planned) — load-test design, production instrumentation and bottlenecks above or below Node.
- `reliability-rollback` (ready) and `devops-deployment` (ready) — rollback or a staged deploy after a regression.
- `kubernetes` (planned) and `security` (ready) — limits, probes and grace periods, or profiles/snapshots/load tests that could expose data; `backend` (planned), `javascript` and `typescript` are adjacent context only.

In the `nodejs` family, `nodejs-runtime`, `nodejs-packaging` and `nodejs-performance` are available. If a sibling is unavailable, keep the measurement and shutdown verification here and say which mechanism or package question remains open.

## External recommendations

None required. Node.js diagnostics documentation is the primary source. Clinic.js or an APM/vendor tool may be used only when the project already has it installed; cite the exact package and installed version, verify the command in that version, and fall back to the Node flags and `perf_hooks` methods here when the tool is unavailable or adds unacceptable overhead. Do not bundle vendor guidance or treat a vendor dashboard as a substitute for a baseline and workload.

## Sources

- Node.js v26.14.0, *Command-line options* and *Diagnostic report* — `--cpu-prof`, `--heap-prof`, `--prof`, `--heapsnapshot-signal`, `--report-*`; accessed 2026-12-07: https://nodejs.org/docs/latest-v26.x/api/cli.html and https://nodejs.org/docs/latest-v26.x/api/report.html. Node.js Releases listed v26.14.0 LTS as current, last updated 2026-11-30: https://nodejs.org/en/about/previous-releases
- Node.js v26.14.0, *Performance hooks*, *Process*, *HTTP* and *V8* — event-loop metrics, `memoryUsage()`, signals, `server.close`/`closeAllConnections`, heap snapshots; accessed 2026-12-07: https://nodejs.org/docs/latest-v26.x/api/perf_hooks.html, https://nodejs.org/docs/latest-v26.x/api/process.html, https://nodejs.org/docs/latest-v26.x/api/http.html, https://nodejs.org/docs/latest-v26.x/api/v8.html
- Node.js, *Diagnostics user journey*, *Poor performance*, *Understanding and tuning memory*, *Using heap profiler*, *Using heap snapshot*, *Tracing garbage collection* and *Profiling Node.js Applications*; accessed 2026-12-07: https://nodejs.org/en/learn/diagnostics/user-journey, https://nodejs.org/en/learn/diagnostics/memory and https://nodejs.org/en/learn/getting-started/profiling. Clinic.js 13.0.0 (npm latest, published 2023-06-28) is optional; verify Node compatibility: https://clinicjs.org/

Version-dependent note: `monitorEventLoopDelay` gained `samplePerIteration` in v26.5.0 and `lowest`/`highest`/`figures` in v26.11.0; `--cpu-prof`/`--heap-prof` became stable in v22.4.0/v20.16.0; `import.meta` and `require(esm)` gates are recorded in the packaging sources. Confirm the deployed line instead of copying a current-line flag into an older runtime.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | You need the baseline record, metric-selection table, event-loop/CPU/heap/GC procedures, load-test method, shutdown checklist or reporting template. |
| [Failure modes](references/failure-modes.md) | A latency, memory, GC, capacity or shutdown symptom needs a mechanism and a safe next step. |
| [Sources and evidence](references/sources.md) | You need exact API version gates, source dates, environment details and the measurement record template. |
