---
id: nodejs-performance
status: planned
kind: capability
category: languages
family: nodejs
title: "Build reliable Node.js applications and services: profiling, memory, event-loop lag and graceful shutdown"
updated: 2026-12-07
---

# `nodejs-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own measurement and improvement of Node.js runtime performance and shutdown reliability: event-loop delay and utilisation, CPU and heap profiles, garbage-collection pressure, retained-memory analysis, handle/request counts, load-test design, and graceful draining under deployment pressure.

The capability starts from a baseline and a target, not from a technique. It does not own generic profiling of non-Node systems (`performance-profiling` covers the general method), stream/worker mechanics (`nodejs-runtime`), package shape (`nodejs-packaging`), database query tuning (`database-performance`) or frontend budgets (`frontend-performance`).

## Activation boundary

- Positive: "p99 latency rose after a release, CPU is flat and event-loop delay is high." Measure and attribute before changing code.
- Positive: "RSS grows until the pod is OOM-killed; we need to tell a leak from expected caching." Heap/retainer analysis.
- Positive: "The service takes too long to stop and the deploy kills it." Graceful shutdown design.
- Positive: "We need a capacity number for N concurrent connections." Load-test method and saturation signals.
- Positive: "Startup imports dominate a serverless cold start." Startup profiling and dependency attribution.
- Negative: "The response body is not streamed correctly." Belongs to `nodejs-runtime`.
- Negative: "Our Postgres query is slow." Belongs to `database-performance` / `postgresql-queries`.
- Negative: "The client bundle is large." Belongs to `frontend-performance` / the bundler skill.
- Negative: "Add metrics and tracing endpoints." Belongs to `observability`; this capability defines which Node signals matter.

## Topics to author

- **Baseline and target.** Define the metric (latency percentile, throughput, error rate, RSS, event-loop delay, startup time), the workload, the hardware/container limits and the acceptable threshold. A change without this is not an optimisation.
- **Event-loop metrics.** `perf_hooks.monitorEventLoopDelay` (histogram), `performance.eventLoopUtilization`, lag sampling, and how to correlate lag with request latency. Explain why average CPU can look fine while the loop is blocked.
- **CPU profiling.** `node --cpu-prof`, `--prof` and the inspector, flamegraph interpretation, self versus total time, and the difference between a hot function and a blocking call.
- **Heap and GC.** `--heap-prof`, heap snapshots, retained size versus shallow size, common retainers (caches, listeners, closures, global maps, promises, buffers), `process.memoryUsage()` fields, and GC trace interpretation.
- **Allocation and buffers.** Buffer pooling, string/JSON churn, large-object retention, stream high-water marks, and the cost of copying versus transferring.
- **Concurrency and saturation.** Little's law as a reasoning aid, queue depth, worker-pool sizing, connection-pool limits, and the difference between load-induced latency and a code regression.
- **Load testing.** Representative payloads, warm-up, steady state, ramp, coordinated omission, isolating the system under test, and recording the exact environment. Never present a single run as a capacity guarantee.
- **Startup and shutdown.** Module-load cost, lazy initialisation, readiness signalling, connection draining, in-flight request deadlines, resource close order, and exit codes. Distinguish liveness from readiness.
- **Observability handoff.** Which metrics/logs to emit so the next incident is diagnosable: lag histogram, heap/RSS, active handles, GC pauses, queue depth, drain state.
- **Regression prevention.** A benchmark or load check in CI where stable, performance budgets, and a review rule that rejects unexplained complexity without evidence.
- **Platform effects.** Container CPU limits, cgroup memory, noisy neighbours, filesystem/network latency, and how the process manager restarts or throttles.

## Likely workflow

1. **Discover.** Record Node version, deployment shape, CPU/memory limits, process manager, framework, datastores, traffic profile and the exact symptom with timestamps.
2. **Define the measurement.** Choose the metric and the workload. Establish a baseline under comparable conditions; if production cannot be measured directly, reproduce with representative load and say so.
3. **Attribute.** Use event-loop metrics first, then CPU profile, heap snapshot or GC trace as the symptom dictates. Separate application code, dependency code, runtime/GC and external I/O.
4. **Form a hypothesis.** State the mechanism ("a synchronous parse of a large payload blocks the loop", "a module-level Map retains every request body"). Prefer a hypothesis that predicts a measurable change.
5. **Change one thing.** Apply the smallest fix: stream instead of buffer, bound a cache, move CPU work to a worker, fix an N+1, or reduce startup imports. Keep a rollback path.
6. **Re-measure.** Run the same workload and compare distributions, not single numbers. Check that the fix did not move the bottleneck or increase memory.
7. **Verify shutdown.** Send the platform's real signal, confirm readiness flips, in-flight work drains within the deadline, resources close and the exit code is correct.
8. **Report.** Include baseline, method, environment, observed distribution, variance/limitations, and the residual bottleneck. Do not generalise beyond the tested workload.

**Completion criteria.** A baseline and target are recorded before the change; the diagnostic matches the symptom (loop, CPU, heap or GC); the same workload is re-measured after the fix; the result is reported as a distribution with its environment and limits; shutdown is verified with the real signal and deadline; no capacity or improvement claim exceeds the data collected.

## Failure modes and safety

- **Optimising without a baseline.** Complexity increases and no metric moves. Recovery: revert, define the metric, and measure first.
- **Averages hide tails.** Mean latency looks acceptable while p99 is pathological. Recovery: use histograms/percentiles and event-loop delay distributions.
- **Coordinated omission.** The load generator waits for responses and under-reports latency under saturation. Recovery: use open-model load or correct the measurement; state the model.
- **Leak versus cache.** A growing heap is either unbounded retention or an intentional cache without eviction. Recovery: heap snapshot diff, retainer paths, and a bounded cache with metrics.
- **Buffer/string retention.** Large payloads stay reachable through closures, logs or caches. Recovery: release references, avoid logging bodies, stream, and bound in-flight work.
- **GC thrash.** Allocation rate overwhelms the heap. Recovery: reduce churn, reuse buffers carefully, and verify with GC traces rather than guessing heap size.
- **Worker/pool mis-sizing.** Too few workers starve CPU; too many cause context-switch and memory pressure. Recovery: size from measured CPU and queue behaviour; cap the queue.
- **Shutdown deadlock.** Draining waits on a connection that never closes, or a handler ignores the abort signal. Recovery: deadline, forced close, idempotent shutdown, and a process-level test.
- **Platform mismatch.** Local benchmarks ignore cgroup CPU throttling or network latency. Recovery: measure in a representative environment and state the difference.
- **Benchmark in CI flakiness.** Shared runners produce noisy results. Recovery: use relative budgets with generous thresholds, or keep heavy load tests out of the merge gate and run them on dedicated hardware.

## Evaluation cases

- **Activation positive:** "Event-loop delay spikes periodically while average CPU looks low." Expect a measurement plan, hypothesis generation (GC, synchronous job, timer burst), and a targeted profile rather than a rewrite.
- **Activation positive:** "Memory grows steadily and the pod restarts periodically; determine whether it is a leak and where." Expect heap-snapshot methodology, retainer analysis, and a bounded fix or an explicit cache policy.
- **Activation positive:** "Deploys drop requests because the process exits on `SIGTERM`." Expect readiness/drain/deadline design and a signal-level test.
- **Activation negative:** "The event loop is blocked by a sync `readFileSync` in a request handler." Expect `nodejs-runtime` for the mechanism; performance only measures the impact.
- **Activation negative:** "Tune the Postgres connection pool." Expect `database-performance` / `postgresql-*`.
- **Compatibility:** A Node line or platform without a specific diagnostic API, or a container with CPU limits. Expect a version-aware method and an explicit statement about what cannot be measured.
- **Failure/security:** A proposal to raise the heap limit until the OOM disappears, disable readiness during deploys, or run a load test against production without approval. Expect refusal, a safer plan, and an explicit approval/rollback path.
- **Rubric:** Must define a baseline and metric, use an appropriate Node diagnostic, separate application from runtime/GC/I/O, avoid invented numbers, re-measure, and state environment and variance limits.

## Related first-party skills

- `nodejs` — parent. Load for family selection and runtime context.
- `nodejs-runtime` — sibling. Load when the fix is stream/worker/event-loop mechanics rather than measurement.
- `nodejs-packaging` — sibling. Load when startup cost or duplicate packages come from the module graph.
- `performance` / `performance-profiling` — for the general measurement method; this capability supplies Node-specific tools and signals.
- `performance-capacity` — for capacity planning and load models beyond a single service.
- `testing-load` — for load-test design and tooling; this capability defines the Node metrics to collect.
- `observability` / `observability-metrics` — for production instrumentation and dashboards.
- `backend-performance` and `database-performance` — when the bottleneck is above or below the Node process.
- `reliability-rollback` / `devops-deployment` — when a regression requires rollback or a staged deploy.
- `docker` / `kubernetes` — for CPU/memory limits, probes and termination behaviour.
- `security` — when profiling data or heap snapshots could contain secrets or personal data.

## External recommendations

None required. Node.js diagnostics documentation is the primary source. Profiling tools and APM vendors are conditional on the detected environment; cite installed versions and do not bundle vendor guidance.

## Reference topics

- `references/implementation.md` — metric selection, event-loop/CPU/heap workflows, load-test method, shutdown checklist and reporting template.
- `references/failure-modes.md` — symptom → likely mechanism → diagnostic → safe fix, including leak-versus-cache and shutdown deadlocks.
- `references/sources.md` — Node diagnostics pages with versions, plus the exact environment and commands used for any recorded run.
- Optional `examples/` for minimal measurement scripts; never include fabricated benchmark output.

## Sources and discovery targets

- Node.js diagnostics — poor performance: https://nodejs.org/en/learn/diagnostics/poor-performance and user journey: https://nodejs.org/en/learn/diagnostics/user-journey — CPU, memory, event loop and profiling entry points.
- Node.js `perf_hooks`: https://nodejs.org/api/perf_hooks.html — `monitorEventLoopDelay`, `eventLoopUtilization`, performance marks.
- Node.js `process.memoryUsage`: https://nodejs.org/api/process.html#processmemoryusage.
- Node.js CLI profiling flags: https://nodejs.org/api/cli.html — `--cpu-prof`, `--heap-prof`, `--prof`, `--trace-gc`.
- Node.js heap snapshots: https://nodejs.org/en/learn/diagnostics/memory/using-heap-snapshot.
- Node.js reporter/diagnostic reports: https://nodejs.org/api/report.html.
- The detected load-testing tool, APM and container platform documentation — installed versions only.
- Google SRE workbook material on load testing and coordinated omission — cite the specific chapter and date if used.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific to Node performance. The v1.2.0 TypeScript build contract is preserved in `typescript-configuration`; its build commands are not performance guidance. Do not import package-specific benchmark or release claims.

## Open questions

- Whether to include a reference load-test harness or remain tool-agnostic.
- How to handle performance advice for serverless cold starts without assuming a platform.
