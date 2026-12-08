# Load-test design for capacity questions

Load when you must specify a test that would confirm or falsify a capacity model. Execution, generator validation and result analysis live in `testing-load`; this file covers the design choices specific to capacity.

## 1. Write the question first

A capacity test is only valid if it can answer a stated question:

> "At what sustained arrival rate does p95 latency exceed T ms or the error rate exceed E%, with the current revision and dataset, and which resource saturates first?"

If the question is "does it scale?", the test must vary replicas. If the question is "how much headroom?", the test must find the knee, not just pass one rate.

## 2. Workload model

Record:

- endpoint mix and methods, weighted by production traffic;
- read/write ratio and write idempotency;
- payload sizes and response sizes;
- authentication and session behaviour;
- tenant or key distribution, including the largest tenant;
- think time for closed-loop scenarios;
- excluded paths and why.

A test that hits only the cheapest endpoint measures the cheapest endpoint. Skew the mix deliberately when the question is about a heavy workflow.

## 3. Arrival model

| Model | Use when | Watch |
|---|---|---|
| Open / arrival-rate | You are asking about offered load, tail latency or overload | Needs enough pre-allocated workers; dropped iterations must be reported |
| Closed / fixed concurrency | You are modelling a fixed user population with think time | Coordinated omission when the system stalls; throughput falls as latency rises |

For capacity, prefer open-loop for the saturation question and closed-loop for a user-population question. State which one you used; they answer different questions.

## 4. Scenario shapes

- **Baseline:** one modest rate, validates the script and the environment.
- **Ramp or step:** raises the rate in controlled increments; each step long enough for queues, pools and GC to reach steady state.
- **Breakpoint / stress:** continues past the knee to find the failure mode and the recovery behaviour.
- **Soak:** holds a realistic rate for hours to expose leaks, connection churn, queue growth and disk fill.
- **Spike:** short sudden arrival burst to test admission control and autoscaling.
- **Failover:** removes an instance or zone at a steady rate; measures headroom under the failure case.

Choose the smallest shape that answers the question. Do not merge a soak and a breakpoint into one run and then report one number.

## 5. Environment and data

- Target the approved environment, not production write paths. Read-only production probing still needs explicit authorization.
- Match instance class, replicas, region, network path, dataset size and cache state to the decision; list every difference.
- Use synthetic or masked data; make writes idempotent and cleanable.
- Warm up deliberately and state whether warmup samples are excluded.
- Pin the revision, configuration, feature flags and tool version in the run record.

## 6. Stop conditions

Agree before the first request:

- maximum rate and duration;
- error-rate or p99 threshold that aborts the run;
- queue depth or downstream health limit;
- the person who may abort and how;
- cleanup and scaling-state restoration.

A run that must be aborted is a result: report the rate and the observed condition, not a pass.

## 7. What to capture

Per step: timestamp, offered rate, achieved rate, error classes, p50/p95/p99 with sample counts, timeouts, first saturated resource, queue and pool depth, CPU/memory/IO, GC, downstream latency, autoscaling events and cost if available.

Keep the raw output and the scenario file. A summary without the workload cannot be reproduced.

## 8. Interpreting the knee

The capacity knee is where added load stops adding successful throughput or where latency departs from flat. Evidence:

- throughput plateaus while offered rate rises;
- queue depth or wait time grows monotonically;
- the first resource is at high utilization with saturation;
- errors or timeouts begin, or the generator itself saturates.

Report the knee as a range with the supporting signals, not a single heroic number. If the generator saturated, the target may have more capacity than measured; mark the run invalid rather than reporting the generator's limit as the system's.

## 9. Design record

```
Question: ...
Decision it informs: ...
Workload: mix ..., arrival model ..., think time ...
Scenario: shape, steps, durations ...
Environment: target, replicas, instance class, dataset, differences ...
Approval: owner, max rate, duration, stop conditions, abort authority ...
Metrics: primary ..., guardrails ...
Expected outcome if model is right: ...
What would falsify it: ...
```

Design is complete when the expected result and the falsifying result are both written down. Without that, any outcome will be rationalised as success.
