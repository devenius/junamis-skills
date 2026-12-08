---
name: performance-capacity
description: "Plan and check capacity with evidence: estimate demand, apply Little's law and utilization/queueing reasoning, find the first saturated resource, choose scaling levers and weigh cost. Use when a task asks how much traffic, concurrency, headroom or spend a system needs, or how to design a load test that answers that question."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: performance
  category: testing-quality
  kind: capability
---

# Performance capacity

## Purpose and activation

Outcome: a capacity decision backed by a demand estimate, a service-demand figure, a saturation analysis, a headroom statement and a cost comparison.

Activate for:

- "How many instances do we need for the launch, and how much headroom does that leave?"
- "At what concurrency does this endpoint stop keeping up?"
- "Can this service absorb 2x traffic after the marketing campaign?"
- "Which is cheaper: bigger machines, more replicas or a cache?"
- "Design a load test that would answer our capacity question."
- A design review, launch checklist or cost review that needs a defensible number.

Do not activate for a broad "the app is slow" request with no capacity question; start with `performance` and localise first. This skill owns the model and the decision, not the execution of the load test.

## When not to use

- A bottleneck is already located and the task is to fix it: use `performance-optimization`.
- The task is to find where CPU, memory or time goes inside a process: use `performance-profiling`.
- The task is to define, record or gate a threshold: use `performance-budgets`.
- The task is to build, run or interpret the load test itself: use `testing-load`; this skill designs the question and load shape it should answer.
- The limit is query plans, indexes or connection pools: use `database-performance`.
- The limit is browser rendering, bundles or hydration: use `frontend-performance`.
- The system is failing now: stabilise and roll back first (`reliability`), analyse capacity afterwards.
- The request is a vendor comparison with no usage data: that is procurement, not engineering.

## Project discovery

Establish before modelling:

1. **Decision and consequence.** What changes: launch approval, replica count, instance class, cache purchase, quota, price. What happens if the answer is wrong.
2. **Demand evidence.** Requests per second by endpoint, concurrent users, queue arrivals, batch sizes, tenant mix, read/write ratio, payload sizes, peak and diurnal shape, growth rate. Use production telemetry where available; label estimates as estimates.
3. **Service demand.** CPU seconds, wall time, database time, bytes and downstream calls per request, measured on a production-like build. A request cost is rarely uniform; split by endpoint or workflow.
4. **Topology and limits.** Replicas, instance class, CPU and memory limits, connection pools, queue depth, cache size, rate limits, autoscaling rules, dependencies and third-party quotas.
5. **Environment.** Hardware, region, network, dataset size, cache state and known differences from production.
6. **Cost model.** Price per instance-hour, storage, egress, managed-service units, idle headroom and the cost of an SLO miss.
7. **Acceptance criteria.** Target utilization, headroom, latency percentile, error budget, failover margin and cost ceiling.
8. **Approval.** Who owns the target, who authorises a production test and who accepts the spend.

If demand or service demand is unknown, say so and propose the smallest measurement that would fill the gap. Do not replace a missing number with a confident one.

## Workflow

1. **Frame the decision.** Write one sentence: "We must choose N to keep p95 under T at peak load P while surviving one instance loss." Name the metric, the percentile, the time window and the failure case.
2. **Estimate demand at the peak, not the average.** Take the busiest hour or the launch spike, add the observed burst factor, and state growth assumptions separately. A mean of 40 rps with a 5x peak is a 200 rps design point.
3. **Measure service demand per unit of work.** Prefer a profile or a controlled run over a guess. Separate CPU-bound, I/O-bound and dependency-bound portions; the slowest resource sets the ceiling.
4. **Apply the capacity model.** Use Little's law, the utilization law and the per-resource ceiling together (see below). Compute the ceiling for each resource, then take the minimum.
5. **Find saturation with USE.** For every resource (CPU, memory, disk, network, pool, queue, lock), record utilization, saturation and errors. A long average can hide short 100% bursts, so use peak-window data.
6. **Choose the scaling lever deliberately.** Compare vertical scaling, horizontal replicas, caching, batching, asynchronous work, admission control and rate limiting on effect, complexity, cost and failure behaviour.
7. **Design the test that would falsify the model.** Specify workload mix, open or closed arrival model, ramp/step/soak/breakpoint shape, duration, data, target environment and stop conditions. Hand execution to `testing-load` when appropriate.
8. **Reconcile model and measurement.** If observed capacity is far below the model, suspect a dependency, a pool, a lock, garbage collection, noisy neighbours or generator saturation before believing the model.
9. **Price the options.** Report cost per request or per tenant at the design point, the cost of headroom, and the cost of the failure the headroom prevents.
10. **Report and set a trigger.** State the decision, the model, the evidence, the headroom, the uncertainty and the metric that should trigger a re-evaluation.

### Capacity formulas

Use consistent units (requests/second, seconds/request, CPU-seconds/request):

- **Little's law:** `L = λ × W` — concurrency `L` equals arrival rate `λ` times time in system `W`. Use it to size worker pools, connection pools and thread counts from a latency target.
- **Utilization law:** `U = X × S` — utilization `U` equals throughput `X` times service time `S` per request. For stability `U < 1`; plan well below 1.
- **Replicas:** `N ≈ ceil(peak_rps × S / target_U)` where `S` is the busiest resource's service time per request in that resource's units. Add `+1` (or the agreed failure domain) for redundancy.
- **Headroom:** `headroom = 1 - peak_U`. State whether it covers bursts, growth, failover and deploys.
- **Queue warning:** as `U → 1`, queue length and wait grow non-linearly; a simple M/M/1 gives `Wq = (ρ / (1 - ρ)) × S`, but real systems have bursts and multiple servers. Treat the formula as a warning about the shape, not a precise prediction.

## Correctness, security and operations

**Correctness**

- Keep units explicit; mixing requests/second with requests/minute or CPU-seconds with wall seconds is the most common capacity error.
- Model the busiest resource, not the most convenient one. A service can be CPU-idle while its database or connection pool is saturated.
- Separate throughput from latency: raising concurrency can raise throughput while pushing p99 past the SLO.
- Report a range or a confidence statement when inputs are estimates. Distinguish measured, derived and assumed numbers.
- Check that scaling actually helps: adding replicas does not help if all traffic hits one shared lock, one primary database or one hot tenant.

**Security and operations**

- Capacity tests against production or shared environments need explicit authorization, a bounded rate and duration, a stop condition and an abort owner. Never use production data or credentials in a test.
- Do not publish internal topology, cost, or customer-derived demand data; aggregate and redact.
- Headroom is a safety property. Do not remove failover margin to win a cost argument without the owner's written acceptance.
- Autoscaling is not free capacity: it has warm-up, quota and dependency limits, and it can mask a bottleneck until the queue is already deep.
- Record the deployed revision, instance class, configuration and dataset with every number.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Average used as peak | Model passes, launch falls over | Re-derive from peak-window data, add burst factor, re-model |
| Wrong unit or scope | Capacity off by a large factor | Normalise to rps and seconds/request, re-check dimensions |
| Linear-scaling assumption | More replicas stop adding throughput | Find the shared resource with USE; treat it as the ceiling |
| Dependency ignored | App nodes idle, database or third party saturated | Include every hop's service demand and quota in the model |
| Closed-loop test | Tail latency looks better than users experience | Use an open/arrival-rate model or intended-start timing |
| Headroom is zero | One failure causes an outage | Add redundancy margin; report the shortfall to the owner |
| Cost blind spot | Latency meets target, bill does not | Price each option per request and per tenant including headroom |
| No growth assumption | Capacity is correct today only | State growth rate and the trigger for re-evaluation |
| Unapproved load | Collateral damage to a shared system | Stop, report scope and duration, require approval before retry |
| Unverified result | Confident number with no method | Downgrade to estimate; list what was not measured |

Never present a modelled number as a measured result. If a test was not run, say `unmeasured` and give the reason.

## Verification and completion criteria

- The decision, metric, percentile and failure case are written before modelling.
- Demand, service demand, topology and cost inputs each have a source or an explicit `assumed` label.
- The per-resource ceiling and the first saturated resource are named, with supporting signals.
- Replicas and headroom are computed from stated formulas and consistent units.
- A load-test design exists for the question, or the reason it is not needed is recorded.
- The cost of the design point and of the headroom is stated.
- Uncertainty, growth assumptions and the re-evaluation trigger are recorded.

Complete when another engineer can reproduce the arithmetic from the recorded inputs and answer the original question, and when every unmeasured input is listed as `unmeasured`.

## Related first-party skills

- `performance` — family entry; use it when the question is still broad or the metric is not chosen.
- `performance-budgets` — turn the capacity target into a latency, resource or cost budget and a gate.
- `performance-optimization` — reduce service demand once the bottleneck is located.
- `performance-profiling` — attribute time and memory inside a process when service demand is unclear.
- `testing-load` — execute and interpret the load test this skill designs.
- `database-performance` / `frontend-performance` — when the ceiling is in queries, indexes, pools or browser rendering.
- `observability` — metrics, traces and saturation signals that feed the demand and USE analysis.
- `reliability` — overload behaviour, degradation and failover design once the limit is known.
- `devops-deployment` — instance class, autoscaling and release identity for the measured environment.

Load only what the task needs; relationships are advisory, not transitive.

## External recommendations

None. No external skill applies; use the platform's official documentation and the project's own telemetry. If a vendor capacity calculator is used, record its URL, version and the assumptions it makes, and treat its output as a model rather than a measurement.

## Sources

- Brendan Gregg, *The USE Method* (last updated 2017-08-24; checked 2026-12-08): https://www.brendangregg.com/usemethod.html
- Google SRE, *Site Reliability Engineering*, ch. 21 "Handling Overload" (book published 2017; checked 2026-12-08): https://sre.google/sre-book/handling-overload/
- Google SRE, *The Site Reliability Workbook*, ch. 2 "Implementing SLOs" (checked 2026-12-08; SLI/SLO/error-budget framing): https://sre.google/workbook/implementing-slos/
- Grafana k6, *Open and closed models* (checked 2026-12-08; arrival-rate versus closed-loop load): https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Grafana k6, *Thresholds* (checked 2026-12-08; pass/fail criteria for a run): https://grafana.com/docs/k6/latest/using-k6/thresholds/
- HdrHistogram (checked 2026-12-08; high-dynamic-range latency histograms, authors and ports listed on the page): https://hdrhistogram.github.io/HdrHistogram/

Version-dependent note: these pages were opened on 2026-12-08. Tool defaults, executor names and metric semantics change between releases; read the installed version's documentation before making a claim. No capacity result or benchmark was executed for this skill.

## Reference map

| File | Load when |
|---|---|
| [Capacity model](references/capacity-model.md) | You are estimating demand, applying Little's law or utilization, interpreting queueing behaviour, or setting headroom. |
| [Load-test design](references/load-test-design.md) | You need the workload model, scenario shape, duration, data, stop conditions or a run record for a capacity question. |
| [Scaling and cost](references/scaling-and-cost.md) | You are comparing scaling levers, unit economics, or the cost of headroom against the cost of failure. |
| [Sources](references/sources.md) | You need the full source table, versions and verification dates. |
