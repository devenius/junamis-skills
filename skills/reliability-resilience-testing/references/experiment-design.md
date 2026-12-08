# Experiment design

## From worry to question

Start with the uncertainty, not the tool.

| Weak input | Question it becomes |
|---|---|
| "The payment provider might be slow." | "If payment adds 2 s latency for 10 min, does checkout stay within its SLO and does the queue drain afterwards?" |
| "Retries might storm." | "After a 5 min dependency outage, does recovery load stay below the pool limit, or does retry amplification prevent recovery?" |
| "The cache might fail." | "If the cache is unavailable, does the service degrade to the database within its latency budget, or saturate it?" |

A good question names the fault, the target, the duration, the signal and the decision it informs.

## Steady state

Steady state is a small set of measurable outputs that indicate the system is doing its job. It is not "no errors in the logs".

Choose from:

- **User journey**: success ratio, error ratio, p50/p95/p99 latency, timeouts.
- **Throughput**: requests or jobs completed per second.
- **Saturation**: CPU, memory, connection pool, thread pool, queue depth, disk, file descriptors.
- **Dependency health**: error rate and latency per dependency.
- **Business KPI**: orders, sign-ins, messages delivered, payments captured.
- **Data correctness**: duplicate writes, lag, lost messages.

Rules:

- Measure at the boundary the user experiences, not only internals.
- Record a baseline long enough to see normal variance (at least several typical load cycles).
- Keep the set small enough to watch during the experiment.
- Define the threshold before you run: "p99 stays under 800 ms and error ratio under 1%".

## Control group

The control group receives no fault. Compare experiment and control over the same window. Without it, a deploy, traffic shift or time-of-day effect can masquerade as the fault's result.

In production, a control group can be a separate cell, a small traffic slice, or the same service before and after with a stable baseline. If no control is possible, say so and account for confounders.

## Hypothesis

Write one sentence:

> If `<fault>` affects `<target>` for `<duration>`, then `<steady-state signal>` stays within `<threshold>`, because `<mechanism>` is expected to hold.

Examples of mechanisms: a 2 s timeout below a 3 s caller deadline; a retry budget; a circuit breaker; a read replica fallback; a bounded queue with load shedding.

A hypothesis is falsifiable if you can state in advance what observation would count against it. "The system is resilient" is not.

## Experiment record

```
ID:
Question:
Decision this informs:
Owner / commander / approver:
Environment:
Steady state:      signal, baseline, threshold
Control group:     yes / no, what
Hypothesis:
Fault:             type, target, magnitude, duration
Blast radius:      traffic %, tenants, instances, zone
Abort conditions:  automatic thresholds
                   manual authority
Kill switch:
Recovery plan:
Start / end:
Result:            validated / invalidated / inconclusive
Evidence:
Surprises:
Actions:           owner / date
Cleanup verified:
```

## Choosing the first experiment

Prefer:

- a known, understood dependency,
- a non-production or small production slice,
- a fault that is easy to remove,
- a signal you already trust,
- a hypothesis that is likely to teach something even if it holds.

Avoid starting with region loss, data corruption, or a fault whose reversal is uncertain.

## Sample size and noise

- A single request proves nothing. Use enough traffic or repetitions that the effect is larger than the baseline variance.
- If traffic is low, lengthen the window or use a synthetic load generator, and label it synthetic.
- Watch for seasonality, batch jobs and deploys inside the window.
- When the effect is smaller than the noise, the honest result is `inconclusive`, not "passed".
