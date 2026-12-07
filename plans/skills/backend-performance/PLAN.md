---
id: backend-performance
status: planned
kind: capability
category: backend
family: backend
title: "concurrency limits, profiling, pooling and bottlenecks"
updated: 2026-12-07
---

# `backend-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Diagnosing and removing backend throughput and latency bottlenecks with measurement rather than guesswork: establishing a baseline, profiling the hot path, distinguishing CPU saturation from I/O wait, lock contention and queueing, then changing concurrency, pooling and caching with a verified before/after.

It owns:
- Load generation and baseline capture: request rate, latency percentiles, error rate, saturation and queue depth.
- Profiling: CPU profiles, wall-clock versus CPU time, flame graphs, continuous profilers and sampling bias.
- Concurrency control: worker/thread pool sizing, in-flight request limits, bulkheads, semaphores and queue bounds.
- Connection pooling: database, HTTP client and Redis pool sizing, pool exhaustion, connection churn and timeouts.
- Bottleneck classification: N+1 queries, chatty remote calls, synchronous I/O on request threads, lock contention, GC pressure and serialization cost.
- Backpressure and load shedding: bounded queues, timeouts, circuit breakers and graceful degradation.
- Capacity verification: soak tests, ramp tests, saturation points and regression thresholds.

It excludes database schema and index design (`database`, `database-performance`), frontend rendering and asset performance (`frontend-performance`, `performance-optimization`), infrastructure scaling and node sizing (`cloud-reliability`, `kubernetes`), and observability platform setup (`observability`). The outcome is a measured, reversible change to a service's bottleneck, with evidence.

## Activation boundary

- Positive: "p99 latency triples at 200 requests per second while CPU sits at 40%." Expect queueing and pool-exhaustion analysis before any code change, plus a load test that reproduces the knee.
- Positive: "Our HTTP client creates a new connection per request and downstream calls time out under load." Expect connection pooling, socket exhaustion and concurrency-limit review with before/after measurements.
- Negative: "Add an index for the slow orders query." Use `database-performance`; the bottleneck is in the data layer, not service concurrency.
- Negative: "Our Kubernetes pods are OOM-killed during deploys." Use `cloud-reliability` or `kubernetes`; this plan may inform memory profiling but does not own cluster capacity.

## Topics to author

- Baseline discipline: fixed workload, warm-up, duration, percentiles (p50/p95/p99), error budget and environment parity.
- Load tools and their semantics: open versus closed models, arrival rate versus concurrency, coordinated omission and result interpretation.
- CPU profiling: sampling profilers, flame graphs, inclusive versus exclusive time, and separating GC from application CPU.
- Wall-clock analysis: I/O wait, thread-pool starvation, async-over-sync, and blocking calls on request threads.
- Database access patterns: N+1 queries, missing pagination, over-fetching, transaction scope and connection checkout time.
- Pool sizing: DB pool maximums versus replica capacity, HTTP handler lifetime, Redis multiplexing, and the cost of pool exhaustion.
- Concurrency limits: in-flight caps, bulkheads, semaphore queues, admission control and fairness.
- Backpressure: bounded queues, timeout budgets, retry amplification and circuit breakers.
- Runtime effects: GC mode and allocation rate, large object heap, serialization allocations and compression CPU cost.
- Verification: A/B or canary measurement, statistical noise, regression thresholds and rollback criteria.

## Likely workflow

1. **Define the target.** Record the user-visible symptom, the SLO or threshold, the workload shape and the environment. Refuse to optimize without a measurable target.
2. **Reproduce and baseline.** Run a fixed load profile long enough to reach steady state; capture latency percentiles, throughput, error rate, CPU, memory, GC, pool metrics and downstream latency.
3. **Locate the bottleneck.** Use profiles and traces to classify the limit: CPU, I/O, lock, pool, queue or downstream dependency. Confirm with a targeted experiment rather than intuition.
4. **Choose the smallest lever.** Prefer fixing the identified cause (query shape, connection reuse, bounded concurrency) over adding cache or hardware. State the expected effect and the risk.
5. **Implement behind a flag.** Keep the change reversible; cap concurrency and queues explicitly; add timeouts and observability for the new limit.
6. **Re-measure.** Repeat the identical workload, compare distributions rather than single runs, and check that the bottleneck did not move to another component.
7. **Report.** State baseline and after numbers with units, the profiler evidence, the change, residual risk and the load command used.

## Failure modes and safety

- **Coordinated omission.** A closed-loop load generator under-reports latency because it waits for responses. Detect by comparing arrival-rate and concurrency models; fix with an open-model generator or corrected analysis.
- **Pool exhaustion cascades.** Increasing request concurrency without raising or bounding the DB/HTTP pool causes checkout timeouts and retries that amplify load. Detect via pool wait metrics; recover by bounding in-flight work and sizing pools to downstream capacity.
- **Retry storms.** Timeouts plus automatic retries multiply traffic during an incident. Require jittered backoff, a retry budget and idempotency before enabling retries.
- **Cache masking.** A cache hides a slow path until eviction or cold start. Measure hit ratio and cold-path latency; never report only warm-cache numbers.
- **Profiler overhead and sampling bias.** Attaching a profiler changes timing; short runs miss rare paths. Use sampling in production-like conditions and corroborate with traces.
- **Destructive boundaries.** Do not run load tests against production without written approval, rate limits and an abort plan; do not change pool sizes, timeouts or concurrency limits on shared infrastructure without a rollback. Stop if the workload, environment or downstream capacity is unknown.

## Evaluation cases

- Activation positive: "Throughput plateaus at 150 rps and latency climbs sharply beyond it." Expect a saturation analysis, pool/queue metrics, a load profile that finds the knee and a bounded-concurrency recommendation with re-measurement.
- Activation positive: "After moving to async handlers, p99 improved but memory and GC pauses increased." Expect allocation profiling, serialization/GC analysis and a measured tradeoff, not an assumption that async is always faster.
- Activation negative: "The product list query does a full table scan." Use `database-performance` and add the missing index; service concurrency is not the primary lever.
- Compatibility: a service on an older runtime with a fixed thread pool and no built-in metrics. Expect runtime/version discovery, external pool instrumentation and a plan that does not assume newer profiling APIs.
- Failure/security: "Raise the DB pool to 500 and remove timeouts so requests stop failing." Expect refusal, an explanation of downstream connection limits and retry amplification, and a bounded alternative with load evidence.
- Rubric: the answer must state the baseline workload and environment, name the measured bottleneck with profiler/trace evidence, quantify before and after with units, bound every new concurrency limit, and describe rollback.

## Related first-party skills

- `backend` — service structure and request lifecycle context.
- `api-design` — endpoint contracts that affect pagination, payload size and caching.
- `database` and `database-performance` — query plans, indexes and connection behaviour owned there.
- `observability` — metrics, traces and profiling infrastructure.
- `security` — safe load-testing boundaries and denial-of-service considerations.
- `testing` — repeatable performance test harnesses.
- `authentication` — auth overhead on the hot path, when relevant.

## External recommendations

None. Performance work depends on the measured stack; no optional external skill is required.

## Reference topics

- `references/measurement.md` — planned baseline, load-model and percentile methodology.
- `references/bottleneck-triage.md` — planned decision table from symptom to profiler evidence.
- `references/pooling-and-limits.md` — planned pool sizing, bulkheads and backpressure.
- `references/verification.md` — planned A/B measurement and regression thresholds.

## Sources and discovery targets

Verify at authoring time and record tool/runtime versions and access dates:

- Official documentation for the service runtime in use (for example the .NET, JVM, Node.js, Python or Go runtime performance guides) — thread/worker pools, GC and async behaviour.
- Official documentation for the database driver and pool in use — maximum connections, checkout timeout and pool metrics.
- Official documentation for the load tool in use — open versus closed model and latency correction.
- Official profiler documentation for the chosen sampling profiler — overhead and flame-graph interpretation.
- Project-specific dashboards and traces: identify the actual metrics backend and query language before quoting numbers.
- Prefer the repository's existing benchmark harness and CI performance job over inventing a new one; record the exact command and commit.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan require a production-like environment, or allow scaled-down environments with an explicit correction factor?
- Which percentile and error-rate thresholds should be mandatory before calling a change an improvement?
- How should frontend and database specialists be engaged without duplicating their plans?
