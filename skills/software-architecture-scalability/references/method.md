# Method and evidence

## When to load this reference

Load when starting a scaling task, when deciding what to measure, or when a load-test result has to be judged as trustworthy or not.

## 1. Frame the question

Write the scaling question as a quality-attribute scenario, not an adjective:

| Part | Question |
|---|---|
| Source | Who or what creates the load: users, a tenant, a batch job, a downstream service, an attacker. |
| Stimulus | The event: a traffic burst, a large import, a node loss, a slow dependency, a cache flush. |
| Artifact | The component under pressure: checkout API, search index, primary database, queue. |
| Environment | The condition: normal load, peak, degraded dependency, deployment in progress. |
| Response | The required behaviour: requests succeed, queue drains, failover completes. |
| Measure | The number: p95 latency, error rate, recovery time, cost per thousand requests. |

One scenario per candidate bottleneck. A scenario without a number and an observation method is a preference; keep it, but do not spend money on it.

## 2. Establish the baseline

Record, at a stated load:

- throughput and the request mix;
- p50, p95, p99 latency and the error rate;
- saturation per resource (CPU run queue, memory pressure, disk queue, network, connection pools, queue depth);
- cost per request or per tenant.

If the system has never been measured under realistic load, the first deliverable is a measurement, not an optimization. Say that plainly.

## 3. Model before you change

Use `capacity-model.md`. The purpose of the model is not a precise forecast; it is to expose which resource runs out first and at what load. Write every input with its source:

- **measured** — from production or a load test;
- **documented** — from a provider quota or a specification;
- **assumed** — a guess, with the check that would settle it.

A model built only from assumptions is a hypothesis, not evidence.

## 4. Find the bottleneck

Apply the USE method to each resource and dependency:

1. List the resources: CPU, memory, disk I/O, network, connection pools, thread or worker pools, locks, queue slots, downstream services.
2. For each, ask for **utilization** (fraction busy), **saturation** (queued work), and **errors**.
3. Investigate the first resource that saturates at the target load. High average utilization can still hide short saturation bursts; use fine-grained samples.

Common mistake: optimizing the resource that is busiest on average while a different resource saturates first.

## 5. Choose and bound the lever

Pick the smallest change that removes the bottleneck (see `scaling-strategies.md`). Then state the bounds:

- target utilization and why;
- headroom for variance and for scale-up lag;
- capacity if a node or zone is lost;
- cost ceiling and expected unit cost;
- the trigger that would justify the next step.

## 6. Produce credible load-test evidence

A load test is evidence only when its limitations are known. Record:

| Item | Why it matters |
|---|---|
| Workload mix and payloads | A toy mix measures the wrong thing. |
| Data volume and shape | Small data hides index and IO effects. |
| Ramp and duration | A short test misses leaks, GC cycles and queue build-up. |
| Think time and concurrency model | Closed versus open loop changes results. |
| Environment parity | Same instance class, network, dependencies, caching. |
| Warm-up | Cold caches flatter or punish the result; state which. |
| Result | Throughput, percentiles, errors, saturation, cost. |
| Not tested | Region failover, data migration, a dependency outage, etc. |

Reject a result that reports only an average, omits errors, or was run against a warm cache with production data volume but production credentials. Never present a projection as a measurement.

## 7. Record and revisit

Write the decision with its alternatives, the evidence, the residual risk and a review trigger: a load threshold, a cost threshold, a latency target, a date, or a failed fitness function. Supersede rather than rewrite when the context changes.

## Verification checklist

- [ ] Scenario and measure written.
- [ ] Baseline measured or its absence stated.
- [ ] Model inputs labelled measured, documented or assumed.
- [ ] Bottleneck named with saturation evidence.
- [ ] Lever chosen against at least one alternative.
- [ ] Headroom, failure capacity and cost ceiling stated.
- [ ] Load test parameters and result recorded, or explicitly not run.
- [ ] Decision and review trigger recorded.
