---
name: testing-load
description: "Design, run and interpret load tests against an approved target. Use when a decision needs evidence about throughput, latency percentiles, errors or saturation under a defined workload, including bottleneck, soak, spike and breakpoint questions. Covers workload and arrival models, coordinated omission, generator validity, safety and reporting limits."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: capability
---

# Testing load

## Purpose and activation

Outcome: a decision backed by a stated workload model, measured throughput and latency percentiles with sample counts, an error taxonomy, evidence for the first saturated resource, and an explicit account of what the run does not prove.

Activate for:

- "Our API must hold p95 under 250 ms at 150 rps. Design the test and tell us whether it passes."
- "Throughput stops rising when we add replicas. Find the bottleneck."
- "Design a soak test for a suspected memory leak" or "a spike test for autoscaling."
- "Interpret this k6/JMeter/Gatling/Locust result and tell me whether the target is saturated."
- A launch gate, capacity review, regression check or architecture decision that needs load evidence.

Do not activate for a functional test, a performance budget with no execution, or a request to tune the system. Load testing supplies evidence; optimization and capacity decisions are separate.

## When not to use

- **Frontend rendering, bundles or Core Web Vitals.** Use `performance` and the frontend performance guidance; a protocol-level load generator does not measure a browser.
- **Query plans, indexes or pool tuning after a bottleneck is located.** Use `database-performance` (planned).
- **Chaos, fault injection or failover experiments.** Use `reliability` and `reliability-resilience-testing` (planned); load may accompany them but does not own the experiment.
- **Abuse, rate-limit bypass or fuzzing.** Use `security`; capacity testing is not an attack.
- **A business capacity or spend decision with no measurement plan.** Use `performance-capacity` (planned).
- **Instrumentation, dashboards or alert design.** Use `observability` and its children.
- **Users are failing in production now.** Use `reliability-incident-response`; do not add load during an incident.
- **The target is production with write traffic, real payment cards or personal data.** Refuse and propose an approved isolated environment. Read-only production probing still needs explicit authorization.
- **The request is to "load-test to see what happens" on a shared system.** Ask for the decision, budget and approval first.

## Project discovery

Establish before designing or running anything:

| Area | What to find |
|---|---|
| Decision | What changes: launch, scaling, regression gate, bottleneck investigation or architecture choice. |
| Budget | SLO or explicit pass/fail metric, percentile, threshold, error allowance and duration. If absent, mark `unset` and ask the owner. |
| Workload evidence | Production request mix, read/write ratio, payload sizes, concurrency, peak and diurnal shape, think time and tenant distribution. |
| Topology | Entry points, services, queues, databases, caches, third parties and autoscaling rules on the path. |
| Environment | Exact target, hardware or instance class, replicas, network path, data volume, cache state and differences from production. |
| Approval | Named target owner, permitted methods, maximum rate and duration, run window, data policy and abort authority. |
| Data | Dataset size and distribution, write idempotency, cleanup, and whether any personal or production data is present. |
| Observability | Server metrics, traces, logs, dashboards and the person watching them during the run. |
| Tooling | Installed load tool and version, generator host capacity, distributed generators, and how to stop the run. |
| Prior results | Earlier runs, revisions, datasets and known bottlenecks; do not compare across changed conditions. |

If the budget is missing, stop at a proposed method and an owner question. Do not manufacture a target or present a baseline as a pass.

## Workflow

1. **Frame the decision and budget.** Write one sentence: "This run decides X; it passes if metric M is better than T under workload W." Name the percentile, error allowance, duration and exclusions. Ask the owner when any value is `unset`.
2. **Model the workload.** Derive the endpoint mix, methods, payload sizes, read/write ratio, auth and data distribution from traffic evidence. Choose an arrival model: open/arrival-rate when the question is offered load or tail latency, closed/concurrency when the question is a fixed user population with think time. Record excluded paths and assumptions.
3. **Choose the scenario.** Use the smallest scenario that answers the question: smoke, baseline, ramp, step, spike, soak, stress/breakpoint or failover. Do not merge scenarios whose results answer different questions.
4. **Prepare the target and data.** Confirm written approval and the exact target. Default to read-only; use synthetic or masked data; make writes idempotent and cleanable. Warm caches deliberately and state whether warmup samples are excluded.
5. **Validate the script at low rate.** Run a smoke pass for auth, status, content assertions, redirects, data setup and teardown. A script that reports errors because of a bad token or selector is not a capacity finding.
6. **Verify the generator.** Measure generator CPU, memory, network, TLS cost, connection reuse and scheduling lag. Compare offered with achieved rate. If the generator saturates, fix or distribute it before trusting any target result.
7. **Execute in steps.** Ramp or step, then hold a steady state long enough to cover the slowest relevant cycle (for example GC, cache refresh or queue drain). Record start, end, revision, external events and the point where each step changed.
8. **Watch saturation and blast radius.** Track the first resource to saturate, queue and pool depth, downstream health and autoscaling. Abort on the pre-agreed stop conditions rather than completing a dangerous run.
9. **Analyze before reporting.** Compare achieved throughput, percentiles and errors with the budget. Correlate the knee with server metrics and traces. Separate application limits from generator, environment and downstream limits.
10. **Report and define the next experiment.** State method, commands, versions, workload, results, saturation evidence, confidence and limits. Recommend a hypothesis to test, not an unverified fix.

### Decision points

- **Open or closed model?** Use open/arrival-rate when user arrivals are independent of response time and tail latency matters. Closed-loop with no think time can hide queueing and under-report stalls.
- **Load or stress?** A load test asks whether the target meets a budget at a defined workload. A stress or breakpoint test asks where it fails. Report them separately.
- **One generator or many?** Distribute only after proving a single generator is the limit; distributed generators add clock, data and coordination error.
- **Pass/fail or exploratory?** Without an approved budget the result is a baseline or an observation, not a pass.
- **Stop or continue after a failed step?** Stop when a stop condition fires; otherwise continue only if the next step still answers the question safely.

## Correctness, security, performance and operations

**Correctness**

- Assert status and a small content invariant, not only transport success. A 200 error page inflates throughput and hides failure.
- Count errors in the denominator. Report throughput alongside the error rate and the exact error classes; a high-throughput run that fails requests is not a pass.
- Keep authentication, cookies, CSRF and redirects realistic. Reusing one session for every virtual user can create a workload that never occurs.
- Treat warmup, cold start, cache miss and the largest tenant as named conditions, not outliers to delete.
- Preserve the raw result and scenario file. A summary without the workload cannot be reproduced or compared.

**Security**

- Load only the named, approved target. Never point a generator at a third party, an unowned host or a production write path without explicit authorization and a rollback plan.
- Default to read-only. Do not send real payment cards, production personal data or destructive writes. Use synthetic identities and idempotent test records.
- Scope credentials to the test, store them outside the scenario file and remove them afterwards. Do not paste tokens or personal data into reports.
- Respect rate limits and shared-environment quotas. A load test that causes collateral damage is an incident, not a benchmark.
- Test the kill switch before the run. Know who may invoke it and how the target returns to normal.

**Performance**

- Report p50, p95, p99 and p99.9 with sample counts, plus max and timeouts. State how many samples support the tail; a p99.9 from a short run is usually not evidence.
- Do not average percentiles across steps, instances or runs. Recompute from raw samples or a histogram.
- Account for coordinated omission: a closed-loop generator waits during a stall and then reports a latency distribution that omits the requests it never sent. Use intended-start timing or an open model when tail behaviour is the question.
- Identify the first saturated resource with utilization, saturation and error evidence. Throughput plateau plus rising queue depth is stronger evidence than a single CPU graph.
- Check downstream services, pools, brokers, locks, GC and file descriptors. The target can look healthy while a dependency or the generator is the limit.

**Operations**

- Agree stop conditions, monitoring coverage, communication channel and abort authority before the first request.
- Notify owners of shared environments and record other activity during the window. A concurrent deploy, backup or batch job invalidates comparison.
- Watch autoscaling and queue side effects; scale-out can mask a bottleneck and leave cleanup work behind.
- Record the deployed revision, configuration, feature flags, data snapshot and tool version with the result.
- Remove test data, drain queues and restore scaling settings; report anything left behind.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| No decision or budget | Results are interesting but nobody can pass or fail them | Stop; ask the owner for metric, threshold and consequence; report as `blocked` |
| Closed loop with no think time | Throughput falls as latency rises; tails look clean | Switch to an arrival-rate model or intended-start timestamps; re-run the baseline |
| Coordinated omission | A stall appears as a few slow samples, not as missed load | Use open-loop load or account for scheduled-but-not-sent requests; state the correction |
| Generator saturation | Achieved rate is below target while target CPU is low | Measure generator resources; distribute or reduce TLS/connection cost; mark the run invalid |
| Script or auth bug at high rate | Uniform 401/404/redirect responses counted as load | Stop, fix the script, re-run smoke, and discard the invalid result |
| Average-only report | A single mean hides the tail and errors | Add percentiles, sample counts and error taxonomy; never present the mean alone |
| Environment mismatch | Target passes on a smaller dataset, fewer replicas or a faster network | Name each difference and limit the conclusion; do not generalize to production |
| Downstream collapse | Target latency is flat but the database, queue or third party is failing | Stop, record the downstream evidence, and treat it as the bottleneck or a safety event |
| Write or data side effects | Duplicate records, queue backlog or corrupted fixtures | Stop immediately, invoke cleanup and report the impact; do not retry blindly |
| Comparison across revisions | "Faster" claim without a common baseline | Re-run the baseline on the same environment, data and tool version before comparing |

Never describe an unrun scenario, an aborted run or a saturated generator as a successful benchmark. Report `inconclusive` or `invalid` with the reason.

## Verification and completion criteria

Verification is the run record, not a dashboard screenshot. Use the installed tool and keep its raw output.

- The decision, budget and pass/fail rule are written before execution.
- The workload model states mix, arrival model, think time, payloads, data and exclusions.
- The exact target, approval, revision, configuration, dataset and tool version are recorded.
- A smoke pass validated auth, assertions, setup and teardown before the measured run.
- Generator validity was checked: achieved versus offered rate, generator resources and network path.
- Results include throughput, error rate by class, percentiles with sample counts, max and timeouts.
- Saturation evidence names the first limiting resource and the supporting signals.
- Stop conditions were defined and either not triggered or reported with the abort point.
- Limits state what the run does not prove: other workloads, production scale, failover, recovery or long-term reliability.
- Test data and side effects are cleaned up, or the remainder is listed with an owner.

Complete when another engineer can reproduce the run from the record and answer the original decision. If any required element is missing, report `blocked` or `inconclusive` rather than a pass.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `testing` — portfolio placement: whether load evidence is the right test level and what risk it covers.
- `performance` — performance budgets, measurement method and optimization framing.
- `performance-capacity` (planned) — headroom, scaling and capacity decisions after load evidence exists.
- `database-performance` (planned) — query, index, pool and storage tuning once the database is the proven bottleneck.
- `observability-metrics` — server-side throughput, latency, saturation and pool signals during the run.
- `observability-tracing` — request-path evidence for the bottleneck and downstream latency.
- `reliability` — overload behaviour, degradation and recovery design.
- `reliability-resilience-testing` (planned) — fault and failover experiments; load is a companion, not the owner.
- `devops-deployment` — release identity, environment parity and post-deploy verification.
- `testing-test-data` — realistic, privacy-safe datasets and cleanup.
- `security` — authorization for production access and abuse or rate-limit testing.

## External recommendations

None. Use the official documentation of the installed load tool and the target's observability stack. No SaaS load platform, tool or workload model is assumed; a tool default is not a valid model for this system.

## Sources

- Grafana k6, *Scenarios* (accessed 2026-12-07; executors and workload configuration): https://grafana.com/docs/k6/latest/using-k6/scenarios/
- Grafana k6, *Open and closed models* (accessed 2026-12-07; arrival-rate versus VU scheduling and coordinated omission): https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Grafana k6, *Thresholds* (accessed 2026-12-07; pass/fail criteria and abort-on-failure): https://grafana.com/docs/k6/latest/using-k6/thresholds/
- Gatling, *Injection* (accessed 2026-12-07; open and closed injection models): https://docs.gatling.io/concepts/injection/
- Locust, *Writing a locustfile* (accessed 2026-12-07; wait time, throughput and connection reuse): https://docs.locust.io/en/stable/writing-a-locustfile.html
- Apache JMeter, *User's Manual* (referenced 2026-12-07; thread groups, timers and distributed testing): https://jmeter.apache.org/usermanual/
- Brendan Gregg, *The USE Method* (last updated 2017-08-24; utilization, saturation and errors): https://www.brendangregg.com/usemethod.html
- Google SRE, *Site Reliability Engineering*, "Handling Overload" (referenced 2026-12-07): https://sre.google/sre-book/handling-overload/
- Google SRE, *The Site Reliability Workbook*, "Implementing SLOs" (accessed 2026-12-07; SLI, SLO and error-budget context): https://sre.google/workbook/implementing-slos/
- OpenTelemetry, *HTTP semantic conventions* (referenced 2026-12-07; consistent HTTP metric and attribute names for run evidence): https://opentelemetry.io/docs/specs/semconv/http/

Version-dependent note: executor names, threshold semantics, timer behavior and exporter defaults change between releases. Read the installed tool's documentation and record the version before making a claim. The pages above were opened or referenced on 2026-12-07; no load result was executed for this skill.

## Reference map

| File | Load when |
|---|---|
| [Workload](references/workload.md) | You are deriving the request mix, arrival model, scenario, duration or data profile. |
| [Metrics](references/metrics.md) | You are choosing percentiles, classifying errors or defining saturation and pass/fail metrics. |
| [Analysis](references/analysis.md) | You have results and must locate the bottleneck, validate the generator or separate environment effects. |
| [Safety](references/safety.md) | You need approval, target classification, a kill switch, stop conditions or cleanup. |
| [Reporting](references/reporting.md) | You are writing the result, confidence statement, limits or next experiment. |
