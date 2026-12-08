# Workload model and scenario design

## When to load this reference

Load this when you are turning a vague "test the API under load" request into a reproducible workload: request mix, arrival model, think time, payloads, data, duration and scenario shape. It does not choose the tool or the safety target; pair it with [safety](safety.md).

## 1. Start from the decision

Write the decision before the workload. A workload that is not tied to a decision becomes an arbitrary loop with impressive output.

| Decision | Workload emphasis | Result that answers it |
|---|---|---|
| Launch gate | Production-like mix at expected peak, sustained | Percentiles and errors against the approved budget |
| Bottleneck hunt | Controlled steps with one variable changing | First saturated resource and the throughput knee |
| Regression check | Same revision, data and profile as the baseline | Comparable distribution and error rate |
| Soak or leak check | Long steady state with realistic churn | Resource trend, restarts, queue growth, latency drift |
| Spike or autoscaling | Sharp arrival-rate change and recovery | Time to scale, error burst, recovery time |
| Breakpoint | Increasing load until failure | Failure mode, limit and safe operating margin |

If the requester cannot name a decision, stop at a proposed design and ask. "See what happens" is acceptable only on an isolated, disposable target with a named owner.

## 2. Describe the workload

Record each dimension; an omitted dimension is an assumption, not a default.

| Dimension | What to record | Why it changes the result |
|---|---|---|
| Endpoints | Method, path, query and route grouping | Different handlers, caches and downstream calls |
| Mix | Share of requests or iterations per endpoint | A convenient loop rarely matches production |
| Read/write | Ratio, idempotency, transaction boundaries | Writes add locks, fsync, replication and cleanup cost |
| Payload | Request and response size distribution, compression | Large bodies shift cost to network, parsing and memory |
| Auth | Session or token strategy, refresh, permission mix | Auth checks and session stores can dominate |
| Think time | Distribution between user actions | Closed-loop timing controls the achieved rate |
| Data | Cardinality, hot keys, tenant skew, dataset size | Uniform small data hides index, cache and lock behavior |
| Locale/region | Language, time zone, edge location | Serialization, routing and distance change latency |
| Background work | Batches, cron, queues, other tenants | The target is rarely idle during the test |

Derive the mix from evidence: access logs, gateway metrics, traces, queue statistics or a product owner's stated forecast. State the window and whether it represents an average, a peak or a synthetic launch estimate. Do not invent a peak from a single sample.

### Little's law as a consistency check

For a stable system:

```text
concurrency (N) = throughput (X) × time in system (R)
```

Use it to check whether the planned virtual users, arrival rate and expected latency are mutually plausible, and to estimate the concurrency implied by a target rate. It does not predict the latency; it only relates the three quantities. If the numbers contradict each other, one of the inputs is wrong.

## 3. Choose the arrival model

| Model | How load is offered | Use when | Main risk |
|---|---|---|---|
| Open / arrival rate | New requests start on a schedule independent of completions | Modeling independent users, offered load, tail latency, overload | Generator must keep up; backlog and scheduling lag can distort |
| Closed / fixed concurrency | A virtual user starts its next iteration after the previous one finishes | Modeling a fixed population with real think time | Response time controls arrival rate; coordinated omission |
| Closed with pacing | Closed users, but each iteration targets a rate | Approximating a population with a service-level objective | Pacing can still wait during stalls; understand the tool's semantics |

An open model is usually the honest choice when the question is "what happens at this offered rate?" A closed model is appropriate when the question is "what do these users experience?" State the choice and the think-time distribution. "No think time" is a stress pattern, not a user model.

Avoid mixing models in one conclusion. If one scenario is closed and another open, their throughput numbers are not directly comparable.

## 4. Select the scenario

| Scenario | Question | Shape | Pass or stop rule |
|---|---|---|---|
| Smoke | Does the script work? | Very light, short | All assertions pass; auth and cleanup work |
| Baseline | What is normal on this revision? | Steady, repeatable | Record distribution, errors and resources |
| Ramp | Where does behaviour change? | Gradual increase in rate or users | Identify knee and first saturation signal |
| Step | Which resource limits throughput? | Discrete holds at increasing levels | Throughput plateaus or latency/errors leave budget |
| Spike | Can the system absorb a sudden burst and recover? | Sharp rise, short hold, sharp fall | Error burst, scale-out time and recovery within budget |
| Soak | Is there a slow leak, drift or exhaustion? | Long steady state with churn | Resource trend, restarts, queue growth, latency drift |
| Stress / breakpoint | How does it fail, and at what limit? | Increase until failure or safety stop | Failure mode, limit and safe margin |
| Failover | Does traffic survive loss of a component? | Steady load plus a controlled fault | Errors and recovery, owned with resilience testing |

Durations follow the mechanism under test, not a habit. A soak must cover the suspected leak or refresh cycle; a step must hold long enough for queues, pools and autoscaling to react. State the warmup period and whether it is excluded. Do not compare a short run with a long run as if duration were irrelevant.

## 5. Environment and data fidelity

Record every difference from the intended production condition and its expected direction of effect.

| Difference | Typical effect | How to bound the conclusion |
|---|---|---|
| Smaller dataset | Fewer index levels, better cache hit rate | State dataset size; do not claim production-scale behavior |
| Fewer replicas | Earlier saturation, no scale-out | Name replica count and autoscaling policy |
| Different instance class or limits | Different CPU, memory, network and disk | Compare only within the same class |
| Cold cache or empty queue | Higher first-request latency | Warm deliberately or report cold start separately |
| Nearby generator | Lower network latency, less loss | Name generator location and path |
| Feature flags or sandboxed third parties | Different code path or latency | Record flag state and dependency mode |
| Shared environment | Noisy neighbors and competing load | Isolate, or record concurrent activity |

Use realistic cardinality and skew, not only row counts. A million uniform rows and a million rows with a hot tenant exercise different plans, caches and locks. For writes, define idempotency, ownership and cleanup before the run; for reads, freeze or version the dataset so a rerun is comparable.

## 6. Workload record template

```text
Decision:
Budget: metric / percentile / threshold / error allowance / duration
Target: environment, URL, revision, replicas, instance class
Data: snapshot or seed, size, distribution, reset procedure
Mix: endpoint, method, share, payload, auth, assertions
Arrival: open or closed, rate or users, think time, ramp and hold
Warmup: duration and exclusion rule
Exclusions: paths, tenants, features not exercised
Assumptions and differences from production:
```

Attach the scenario file and a hash or commit. The record must let another engineer recreate the load, not merely read the summary.

## Sources

- Grafana k6, *Scenarios* (accessed 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/scenarios/
- Grafana k6, *Open and closed models* (accessed 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Gatling, *Injection* (accessed 2026-12-07): https://docs.gatling.io/concepts/injection/
- Locust, *Writing a locustfile* (accessed 2026-12-07): https://docs.locust.io/en/stable/writing-a-locustfile.html
- Apache JMeter, *User's Manual* (referenced 2026-12-07): https://jmeter.apache.org/usermanual/
- Google SRE, *The Site Reliability Workbook*, "Implementing SLOs" (accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
