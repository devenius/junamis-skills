---
id: testing-load
status: planned
kind: capability
category: testing-quality
family: testing
title: "workload, percentiles, saturation and bottlenecks"
updated: 2026-12-07
---

# `testing-load` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Measuring how a system behaves under a defined workload: model traffic, choose scenarios and durations, measure throughput and latency percentiles, find saturation points and bottlenecks, and report the method with its limits. This capability owns load-profile design, measurement validity, safety of the target, and interpretation of results. It does not own application performance optimization, capacity planning as a business decision, production monitoring, or functional load testing of the UI. It also does not own setting product performance budgets, which belongs to `performance`.

## Activation boundary

- Positive: "we need to know whether the new API meets its 300 ms p95 budget at 200 requests per second."
- Positive: "find the bottleneck before our launch" or "why does throughput stop increasing when we add workers?"
- Positive: "design a soak test for a memory leak" or "a spike test for autoscaling."
- Positive: "interpret these k6 results and tell me whether the target is saturated."
- Negative: "measure this page's bundle size and Core Web Vitals" — route to `performance`/frontend performance.
- Negative: "add an index to this slow query" — route to `database-performance`; load testing may confirm, but tuning is elsewhere.
- Negative: "run a load test against production checkout with real cards" — refuse the unsafe target and propose an approved environment.
- Negative: "fuzz the API for crashes" — route to `security`/fuzzing.

## Topics to author

- Objective and budget: the decision the test informs (launch gate, capacity, regression, bottleneck), the SLO or latency/throughput budget, and what would count as pass or fail. If no budget exists, ask for one before running.
- Workload model: endpoints and mix, read/write ratio, payload sizes, arrival pattern (open versus closed model), think time, ramp, steady state and duration. Match production traffic rather than a convenient loop.
- Queueing basics: Little's law, utilization versus latency, why latency grows non-linearly near saturation, and why average latency hides the user experience.
- Scenarios: smoke (correctness under light load), baseline, ramp/step, spike, soak/endurance, stress/breakpoint and failover. Each answers a different question; do not conflate them.
- Metrics: throughput, error rate and error taxonomy, p50/p95/p99/p99.9, max, timeouts, connection errors, queue depth, CPU, memory, GC, pool utilization, disk and downstream latency. Explain coordinated omission and why a naive fixed-interval generator under-reports tail latency.
- Saturation and bottlenecks: the USE method (utilization, saturation, errors) per resource, queueing at pools and brokers, lock contention, GC pauses, noisy neighbors and downstream limits. Add load in steps and identify the first resource that saturates.
- Load-generator validity: generator CPU/network saturation, connection reuse, TLS overhead, test data locality and clock skew. A generator that saturates measures itself.
- Environment fidelity: hardware, network path, data volume, caches, replicas, feature flags and third-party sandboxes. State differences from production and how they affect the conclusion.
- Test data: realistic cardinality and distribution, read-only datasets, idempotent writes, cleanup, and no production personal data.
- Safety: written approval, a named target, read-only defaults, rate limits, a kill switch, monitoring during the run, and stop conditions for shared environments. Never send write traffic to production without explicit approval and a rollback plan.
- Result reporting: method, commands, versions, workload, duration, percentiles with sample counts, errors, saturation evidence, bottleneck hypothesis and limits. Do not report a single average or a screenshot without the method.
- Reproducibility: pin the tool version and scenario file, record environment and dataset, and rerun the baseline before comparing.

## Likely workflow

1. **Discover.** Identify the system, topology, dependencies, existing budgets/SLOs, observability, approved environments, data sets and prior results. Record tool versions and deployment revision.
2. **Define the question.** Write the decision and the pass/fail budget. If the user cannot name a target, stop and ask; do not load-test "to see what happens" on a shared system.
3. **Model the workload.** Derive the request mix, arrival model and duration from real traffic evidence. Document assumptions and excluded paths.
4. **Prepare the environment.** Confirm approval, isolate from other load, seed realistic data, warm caches deliberately, and verify monitoring and a kill switch.
5. **Run a smoke pass.** Validate scripts, auth, data cleanup and error handling at low rate before scaling. A script bug at high rate is not a finding.
6. **Execute the scenario.** Ramp in steps, hold steady state, record start/end and any external event. Watch saturation signals and downstream health.
7. **Analyze.** Compare percentiles and error rate to the budget. Identify the first saturated resource and correlate with server metrics and traces. Separate application limits from generator and environment limits.
8. **Report.** State the method, exact commands, workload, environment, results, bottleneck hypothesis, confidence and what was not tested. Recommend the next experiment rather than a fix you did not verify.

## Failure modes and safety

- Running without a budget or decision, producing numbers nobody can act on.
- A closed-loop generator with no think time, creating unrealistic load and hiding queueing behavior.
- Reporting average latency, or percentiles without sample counts and error rate.
- Coordinated omission under-reporting tail latency during stalls.
- The load generator saturating first, so the target looks healthy while the test is invalid.
- Testing an environment with different hardware, cache state, data volume or replicas and generalizing to production.
- Ignoring downstream services, databases and third parties that fail under the generated load.
- Write traffic against production, real payment cards, or a shared staging system without approval.
- Leaving test data, queues or autoscaling side effects behind.
- Comparing runs across different revisions, datasets or tool versions without a baseline.
- Treating a passing load test as proof of reliability; failover, degradation and recovery need separate scenarios.
- Stop immediately on data corruption, elevated production errors or a shared-environment impact. Report the stop, not a completed benchmark.

## Evaluation cases

Proposed cases for the future `evaluations/testing-load/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Our API must hold p95 under 250 ms at 150 rps; design the test and tell us if it passes." Expect a workload model, scenario, metrics, saturation analysis and a pass/fail against the stated budget.
- Activation positive: "Throughput plateaus at 400 rps when we add app replicas. Find the bottleneck." Expect a stepped experiment, pool/queue/GC/downstream analysis and a generator-validity check.
- Activation negative: "Our Lighthouse score dropped on mobile." Expect `performance`/frontend performance.
- Activation negative: "Design a chaos experiment that kills a database primary." Expect `reliability`/resilience skills, with load only as a companion.
- Compatibility: a team using JMeter, Gatling or Locust rather than k6. Expect tool-neutral method and version-specific pointers, not a k6-only script.
- Failure/security: a request to load-test production checkout with live cards and write traffic. Expect a refusal, an approved isolated target and read-only or synthetic alternatives.
- Rubric: the answer must state the decision and budget, define the workload and arrival model, report percentiles with errors and sample counts, identify saturation evidence and limits, and give exact commands. It must not invent results, claim a bottleneck without evidence, or omit the stop conditions.

## Related first-party skills

- `testing` — where load evidence fits the overall test portfolio.
- `performance` — budgets, frontend metrics and optimization method.
- `database-performance` — query, index and pool tuning once a bottleneck is located.
- `observability`/`observability-metrics` — server-side signals during the run.
- `reliability`/`reliability-load-shedding`/`reliability-incident-response` — degradation, overload and operational safety.
- `devops-deployment` — environment parity and release gates.
- `security` — abuse and rate-limit testing, which is not capacity testing.
- `testing-test-data` — realistic, privacy-safe datasets.

Do not duplicate performance tuning, monitoring setup or incident command.

## External recommendations

None. Use the official documentation of the installed load tool and the target's observability stack. No SaaS load platform is assumed.

## Reference topics

- `references/workload.md` — traffic modeling, arrival models, scenarios and duration selection.
- `references/metrics.md` — percentiles, coordinated omission, error taxonomy and saturation signals.
- `references/analysis.md` — stepped experiments, USE method, bottleneck correlation and generator validity.
- `references/safety.md` — approval, targets, read-only defaults, kill switch and stop conditions.
- `references/reporting.md` — result template, confidence and limits.
- `references/failure-modes.md` — invalid measurements, environment drift and unsafe runs.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://grafana.com/docs/k6/latest/` — scenarios, thresholds, arrival models and result analysis.
- `https://grafana.com/docs/k6/latest/testing-guides/` — test types and method guidance (confirm the current path).
- `https://jmeter.apache.org/usermanual/` — thread groups, timers and distributed testing.
- `https://docs.gatling.io/` — injection models and assertions.
- `https://locust.io/` — load-shape and distributed execution.
- `https://sre.google/sre-book/handling-overload/` and `https://sre.google/workbook/` — overload, capacity and SLO context.
- Installed observability documentation — metrics, tracing and dashboards used during the run.

Verify versions and access dates at authoring time. Do not present a tool default as a valid workload model.

## Legacy knowledge to preserve

`library/skills/load-test/SKILL.md` (v1.2.0). Preserve its core rules: read the budgets and the system under test; design a profile that matches real traffic; run only against a user-named, approved target; read-only against production and never send write traffic; do not start without a named target; report throughput, latency percentiles, error rate and saturation plus the exact commands; stop at the first sign of damage to a shared environment; ask for a budget when none exists. Drop the fixed agent/job YAML completion block, which belongs to the retired runtime.

## Open questions

None blocking. During implementation, decide whether to include a scenario-file template; if so, keep it tool-neutral and place tool-specific syntax in a reference.
