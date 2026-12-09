# Fault injection

## Fault families

| Family | Examples | What it tests |
|---|---|---|
| Dependency unavailability | Connection refused, DNS failure, all instances 5xx | Fallback, circuit breaker, error budget, graceful degradation |
| Latency | Added delay, jitter, bandwidth limit | Timeouts, queue growth, pool exhaustion, user impact |
| Partial failure | A percentage of errors, half-open connections, one replica failing | Retry policy, load balancing, idempotency |
| Timeout mismatch | Caller deadline shorter than dependency timeout | Cascading waits, thread/connection exhaustion |
| Resource exhaustion | CPU, memory, file descriptors, disk, connection pool | Saturation behaviour, OOM, restart loops |
| Load | Ramp to expected peak or beyond, with or without a fault | Capacity, queueing, autoscaling, shedding |
| Retry and recovery | Dependency returns after an outage, process restart, cache cold start | Retry storms, backlog drain, thundering herd |
| Data-layer faults | Replica lag, read-only primary, failover, disk full | Staleness, write errors, reconnection |
| Clock and expiry | Clock skew, certificate or credential expiry | Auth failures, cache invalidation, TTL bugs |

Start with the least destructive fault that can answer the question.

## Tooling landscape (verified 2026-12-08)

- **Chaos Mesh** (v2.8.9, released 2026-11-28) — Kubernetes-native chaos via CRDs: pod, network, stress, time, HTTP and JVM faults. https://chaos-mesh.org/versions
- **LitmusChaos** (3.33.0, 2026-10-15) — Kubernetes chaos platform with experiments, probes and workflows. https://github.com/litmuschaos/litmus/releases/tag/3.33.0
- **Chaos Toolkit** (1.21.4, 2026-10-05) — declarative experiments in JSON/YAML with extensions; Python 3.12+. https://pypi.org/project/chaostoolkit/1.21.4/
- **AWS Fault Injection Service** — managed fault injection for AWS resources with targets and CloudWatch-alarm stop conditions. https://docs.aws.amazon.com/fis/latest/userguide/what-is.html
- **Toxiproxy** (v2.13.0, 2026-10-14) — TCP proxy for deterministic network toxics in tests and CI. https://github.com/Shopify/toxiproxy/releases/tag/v2.13.0
- **k6** (v2.4.0, 2026-11-12) — load generation, often used together with a fault tool. https://github.com/grafana/k6/releases/tag/v2.4.0

The tool does not decide the experiment. Confirm which fault types the installed version supports, what selectors and permissions it needs, and how it removes the fault before running it.

## Timeouts and deadlines

- Every network call needs a timeout. An unbounded wait converts a slow dependency into a full outage by exhausting threads or connections.
- A caller's deadline must be shorter than the sum of the callees' timeouts, or the caller gives up while work continues.
- Propagate deadlines so downstream work stops when the caller has gone.
- Retries must fit inside the remaining deadline; a retry after the deadline is wasted load.
- Test the chain: set a dependency delay just above the timeout and observe whether the caller fails fast, retries, or hangs.

## Retries and idempotency

- Retries need a budget, jitter and a cap. Without them, a partial recovery turns into a retry storm.
- Retrying a non-idempotent write duplicates side effects. Fix the operation or add an idempotency key before testing retries.
- Distinguish retryable errors (timeout, 503, connection reset) from terminal ones (400, auth failure).
- After the experiment, check for duplicate payments, messages or rows.

## Load experiments

Load is a fault when it is combined with a failure, not only when it is a benchmark.

- Ramp gradually; a step change tests a different question.
- Define the profile: arrival rate or virtual users, duration, ramp, think time and data mix.
- Watch saturation and queue depth, not only latency averages.
- Measure the recovery: after load drops, does the backlog drain and latency return to baseline?
- Combine load with a dependency fault to find the point where a degraded system collapses.
- Use realistic test data and tenants; never point load at production without approval and a cap.

## Recovery observation

After removing the fault, record:

- time to return to steady state,
- peak retry and request volume,
- backlog size and drain time,
- error ratio during recovery,
- duplicate or lost work,
- whether circuit breakers closed cleanly or flapped,
- whether caches warmed without overwhelming the origin.

Recovery is often the most valuable phase: many systems survive the fault and fail on the way back.

## Safety with real faults

Fault injection performs real actions. Verify targets by label or tag, confirm the selector matches only the intended resources, and know what the tool will do if the experiment is interrupted. Never let a downloaded experiment choose its own targets.
