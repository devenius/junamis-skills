---
name: backend-performance
description: "Diagnose and fix backend latency, throughput and saturation limits with measurement. Use when p99 climbs under load, throughput plateaus, pools or queues exhaust, or a service needs a bounded concurrency, connection-pool or backpressure change proven by a before/after. Does not own generic measurement method, query plans or cluster capacity."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: backend
  category: backend
  kind: capability
---

# Backend performance

A backend slows down for a small number of reasons: a resource saturates, work queues, a dependency stalls, or concurrency is unbounded. Which one it is cannot be read off a dashboard average. Establish a workload, measure the distribution, find the constraint with profiler or trace evidence, then make one bounded change and re-measure.

## Purpose and activation

Activate when the task is to:

- explain a latency or throughput symptom under load: "p99 triples at 200 rps while CPU sits at 40%";
- find the saturation point of a service before launch, a migration or a traffic event;
- diagnose pool checkout timeouts, connection churn or queue growth;
- decide whether a bottleneck is CPU, I/O wait, lock contention, queueing or a downstream dependency;
- size and bound concurrency: in-flight caps, worker pools, database and HTTP connection pools, queue limits;
- add backpressure or load shedding so overload degrades instead of collapsing;
- prove that a performance change helped, with the same workload before and after.

Outcome: a named bottleneck supported by profiler or trace evidence, one reversible change with explicit limits, and a before/after comparison in the same environment. A change without that evidence is a guess.

## When not to use

- No metric, target or measurement method is chosen yet: use `performance` for the family method.
- The task is to define, record or gate a latency budget: use `performance-budgets`.
- The task is CPU, allocation or lock analysis inside one process with no service-level question: use `performance-profiling` (planned).
- The query plan, missing index or schema is the suspected cause: use `database-performance` (planned) or `database`.
- The task is node sizing, autoscaling policy, cluster capacity or cost: use `devops` or `reliability`; this skill supplies evidence, not the scaling decision.
- The task is to design or run a load-test harness from scratch: use `testing-load` (planned); this skill consumes its results and may add a targeted reproducer.
- The task is telemetry platform setup, dashboard design or retention: use `observability` (planned).
- Users are failing right now: stabilise, shed load and roll back with `reliability-incident-response`; diagnose performance afterwards.
- The change would trade correctness or security for speed: stop; a fast wrong answer is a regression.

## Project discovery

Record before running load:

1. **Symptom and decision.** Which user-visible behaviour is degraded, since when, and what decision depends on the answer: ship, change code, add capacity, accept?
2. **Target.** SLO or threshold with percentile, error rate and window. If none exists, write `unset`, ask the owner, and report a baseline rather than inventing a pass.
3. **Topology.** Runtime and version, framework, replica count, CPU and memory limits, worker/thread configuration, event-loop or thread-pool settings, and deployment model.
4. **Dependencies.** Database engine, driver and pool size; HTTP clients and keep-alive; cache and queue clients; downstream timeouts and retry policy; connection limits at each hop.
5. **Traffic shape.** Endpoint mix, read/write ratio, payload sizes, tenant skew, burstiness, and whether arrivals are open or closed.
6. **Instrumentation.** Existing metrics, traces, profilers, log fields, retention and sampling. Name the actual backend and query before quoting a number.
7. **Environment parity.** Build mode, hardware class, data volume and distribution, cache state, network distance and noisy neighbours.
8. **Constraints.** Production-test approval, blast radius, change freeze, PII in profiles, rollback path and the person who can approve pool or limit changes.
9. **Acceptance.** The exact metric, direction, magnitude and conditions that make the task complete.

If the service cannot be instrumented, say which signals are missing and treat the result as a bounded estimate, not a capacity claim.

## Workflow

1. **State the symptom as a claim.** Rewrite "it is slow" as a measurable statement: endpoint, load, percentile, error rate, window and environment. Add the suspected mechanism only as a hypothesis.
2. **Fix the workload.** Choose an open-model or arrival-rate generator for tail questions, or state that a closed-loop tool under-reports. Define ramp, steady state, duration and stop condition.
3. **Baseline at steady state.** Capture throughput, p50/p95/p99, error rate, in-flight requests, CPU, memory, GC, pool wait, queue depth and downstream latency. Run long enough to pass warm-up; repeat and keep the raw output.
4. **Localise before changing.** Use traces to attribute time to handler, pool wait, dependency, serialization or queue. Then apply the USE method per resource: utilisation, saturation, errors. Do not optimize the first suspicious line of code.
5. **Classify the limit.** CPU saturation, I/O wait, lock contention, pool exhaustion, queueing, downstream dependency, GC or serialization. Confirm with a targeted probe from `references/bottleneck-triage.md`, not intuition.
6. **Choose the smallest lever.** Prefer connection reuse, bounded concurrency, query-shape or payload fixes over caching and hardware. State the expected effect and the risk; a cache adds a cold-path and invalidation cost.
7. **Bound the change.** Every new pool, queue, semaphore or in-flight cap gets a number, a timeout, a rejection behaviour and a metric. Keep it behind a flag or config so it is reversible.
8. **Re-measure identically.** Same commit except the change, same data, environment, workload and duration. Compare distributions and error rates; run enough repetitions to separate signal from noise.
9. **Check for a moved bottleneck.** A fixed pool can expose a saturated database; a faster handler can overload a downstream. Verify the next constraint and the resource cost.
10. **Report and close.** Give baseline, result, delta, units, run count, spread, evidence path, rollback and residual risk. Record the new baseline and a regression threshold if the metric matters.

### Decision points

- **Measure or fix first?** If no profile or trace names the constraint, measure. Changing code before localising produces unverifiable wins.
- **Code or capacity?** A per-request cost fix beats added replicas for a sustained problem; capacity fits a proven saturation limit.
- **Pool or bound?** Raising a pool without bounding in-flight work moves the queue to the database. Do both or neither.
- **Cache or fix?** Cache only when the origin cost is acceptable on a miss and invalidation is understood; otherwise measure the cold path first.
- **Async or sync?** Async frees a thread but moves cost to memory, GC and callback scheduling; measure both sides rather than assuming.

## Correctness, security, performance and operations

**Correctness.** Compare the same commit, build flags, data and region. Disable debug instrumentation that changes timing and account for JIT warm-up and cache state. Confirm functional tests still pass; a latency win that drops writes, relaxes isolation or swallows errors is not a win.

**Security.** Production load tests and profilers need written authorization, a fixed duration, a stop condition and an abort plan; never point a generator at a third party or an unowned endpoint. Profiles, heap dumps and traces can contain tokens and personal data: collect the minimum, restrict access and delete on a stated schedule. Do not disable authentication, rate limits or TLS to gain throughput.

**Performance.** Report percentiles tied to a user journey, never a global mean. Watch coordinated omission, cold start and the largest tenant. Separate latency, throughput and saturation; raising concurrency can lift throughput while wrecking the tail. Check resource counters during the run and include failures in the error rate rather than excluding them from latency.

**Operations.** Define rollback and the monitoring window before deploying. Bound every new limit and alert on rejection, queue depth and pool wait. Record cost and headroom; a change that saves latency by doubling memory or spend may fail the real constraint. Keep the load command, tool version and dataset reproducible.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Coordinated omission | Closed-loop generator, tail looks better than field data | Use an arrival-rate model or label the tail a lower bound |
| Pool exhaustion cascade | Checkout wait rises, timeouts and retries amplify load | Bound in-flight work, size pools to downstream capacity, add checkout timeout |
| Retry storm | Traffic multiplies during errors; retries exceed budget | Jittered backoff, retry budget, idempotency, circuit breaker |
| Cache masking | Warm results good, cold path or eviction is slow | Measure hit ratio and cold latency; report both |
| Profiler overhead or bias | Enabling the profiler changes timing; short runs miss rare paths | Sample in production-like conditions, corroborate with traces |
| "Async is faster" assumption | p99 improves but memory, GC or CPU rises | Profile allocations and serialization; compare total cost |
| Single run treated as truth | Delta inside run-to-run spread | Repeat, report spread, mark inconclusive if needed |
| Bottleneck moved | Original metric improves, error rate or another resource degrades | Re-triage the new constraint before declaring success |
| Destructive load test | Production target without approval or abort plan | Stop; require written approval, rate limit and rollback |
| Unbounded "fix" | Pool or queue raised with no cap or timeout | Refuse; provide a bounded alternative with evidence |
| Blocked work | Missing instrumentation, environment or approval | State exactly what is unmeasured and which decision remains open |

## Verification and completion criteria

Use the project's existing benchmark or load command; record its version, config and commit.

- Run the baseline and the changed build at least three times, or the project's established sample size, and keep raw output.
- Confirm the primary metric moved outside run-to-run spread, with the error rate and resource use inside their constraints.
- Run the functional test suite in the same environment.
- Re-run the identical workload after the change and re-check pool wait, queue depth and downstream latency.
- Walk the report: another engineer can reproduce the run from the command, data, environment and version.

Complete when:

- one named metric has a target, or an explicit `unset` with an owner question;
- the bottleneck is supported by profiler, trace or saturation evidence, not a guess;
- every new pool, queue, timeout and concurrency limit is bounded and observable;
- before and after use the same workload and environment and report units, run count and spread;
- correctness and security constraints were checked, and rollback is stated;
- unmeasured signals and residual risk are listed.

Do not write "improved" without a before and after number, and do not claim a check passed unless it ran.

## Related first-party skills

Load only what the task needs.

- `backend` — family entry point and request-lifecycle context.
- `performance` — generic measurement method, percentiles, environment parity and reporting. Load it when the target or method is unsettled.
- `performance-budgets` — define, record and gate thresholds.
- `backend-data-access` — connection lifecycle, pooling and transaction placement in the data layer.
- `backend-resilience` — timeout budgets, retry classification, circuit breakers, bulkheads and graceful shutdown. That skill owns the policy; this skill measures its effect and sizes the limits.
- `backend-http-api` — pagination, streaming, compression and request limits that change cost per request.
- `backend-background-work` — queue backlog, consumer concurrency and retry amplification.
- `backend-architecture` — process model, statelessness and where a service can be split.
- `database` — engine behaviour, indexes and query plans when the data layer is the limit.
- `reliability`, `reliability-incident-response` — live overload, load shedding and rollback.
- `devops`, `devops-deployment` — replicas, resource limits, rollout and canary mechanics.
- `nodejs`, `typescript` — runtime-specific profiling and typed instrumentation when the stack is Node.js.
- `security` — authorization and safe boundaries for load tests and profile artifacts.
- `observability` (planned) — metrics, traces and continuous profiling infrastructure.
- `performance-profiling` (planned), `performance-capacity` (planned), `performance-optimization` (planned) — deeper single-process, capacity and change work.
- `testing-load` (planned) — load-test design and execution.
- `database-performance` (planned) — query and index tuning.

## External recommendations

None. The `backend` family records `external_recommendations: []` for this skill; nothing is required, bundled or assumed. Performance advice depends on the measured stack. Use the official documentation for the runtime, database driver, pool and load tool in the project, and treat any framework-specific guidance as conditional while this skill's measurement and safety rules remain authoritative.

## Sources

- Google SRE, *Site Reliability Engineering*, ch. 21 "Handling Overload" (client-side throttling, criticality, load shedding; accessed 2026-12-07): https://sre.google/sre-book/handling-overload/
- Google SRE, *Site Reliability Engineering*, ch. 22 "Addressing Cascading Failures" (queueing, retries, resource exhaustion; accessed 2026-12-07): https://sre.google/sre-book/addressing-cascading-failures/
- Brendan Gregg, *The USE Method* (utilisation, saturation, errors; checked 2026-12-07): https://www.brendangregg.com/usemethod.html
- Brendan Gregg, *Flame Graphs* (sampled stack visualization and interpretation limits; checked 2026-12-07): https://www.brendangregg.com/flamegraphs.html
- PostgreSQL 19, *Connections and Authentication* (connection limits and reserved slots; version-dependent; checked 2026-12-07): https://www.postgresql.org/docs/current/runtime-config-connection.html
- PgBouncer, *Configuration* (pool modes, client and server limits; checked 2026-12-07): https://www.pgbouncer.org/config.html
- HikariCP, *About Pool Sizing* (pool-size reasoning and the cost of oversized pools; checked 2026-12-07): https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing
- Grafana k6, *Open and closed models* (arrival rate versus concurrency, coordinated omission; checked 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Node.js 26.14.0, *Command-line API* (`--cpu-prof`, `--prof`, diagnostic flags; version-dependent; checked 2026-12-07): https://nodejs.org/api/cli.html
- AWS Builders' Library, *Timeouts, retries, and backoff with jitter* (checked 2026-12-07): https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
- Microsoft Azure Architecture Center, *Circuit Breaker pattern* (checked 2026-12-07): https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker
- IETF RFC 9110, *HTTP Semantics* (safe and idempotent methods, 503 and Retry-After; checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9110.html

Version-dependent note: profiler flags, pool defaults, connection limits and runtime APIs change. Confirm the installed runtime, engine and driver versions before applying a specific value or flag.

## Reference map

- `references/measurement.md` — load models, backend metric set, steady-state baseline, sample size and a report template. Load when designing or reviewing a measurement.
- `references/bottleneck-triage.md` — symptom-to-evidence decision table, USE probes and classification for CPU, I/O, lock, pool, queue, GC and downstream limits. Load when the cause is not yet named.
- `references/pooling-and-limits.md` — pool sizing constraints, bulkheads, in-flight caps, queue bounds, timeout and retry budgets. Load before changing a limit.
- `references/verification.md` — A/B and canary comparison, regression thresholds, soak and ramp tests, evidence pack and rollback criteria. Load when proving or gating a change.
- `references/sources.md` — verified source list, version gates and citation format. Load when a claim depends on a version or date.
