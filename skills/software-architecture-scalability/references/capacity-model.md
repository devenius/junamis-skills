# Capacity model

## When to load this reference

Load when sizing concurrency, instances, worker pools, queues or storage, or when a back-of-the-envelope estimate must be shown with its assumptions.

## 1. The three relations to know

Let `λ` be arrival rate (requests per second), `W` the average time in system (seconds), `L` the average number in system, `μ` the service rate of one server (requests per second each), `c` the number of parallel servers and `ρ` utilization.

- **Little's law:** `L = λ × W`. It is a conservation relation among long-run averages, not a prediction of the tail. The same form applies to a queue alone: `Lq = λ × Wq`.
- **Utilization law:** `ρ = λ ÷ (c × μ)`. The system is stable only when `ρ < 1`; `ρ < 1` alone says nothing about the wait percentile.
- **Time decomposition:** `W = Wq + 1/μ` (time in system = time waiting + service time).

These are illustrative arithmetic, not a measurement: a service at 500 requests/s with 40 ms average time in system has `L = 500 × 0.04 = 20` requests in flight on average. That is the concurrency (threads, connections or async slots) the design must actually hold.

## 2. Why utilization is dangerous near one

Waiting time does not grow linearly with load. In the simplest single-server random-arrival model, average time in system is `W = (1/μ) ÷ (1 − ρ)`; the exact curve depends on arrival and service variance, but the shape is general:

| Utilization `ρ` | Average time in system, relative to service time (M/M/1) |
|---|---|
| 0.50 | 2x |
| 0.70 | about 3.3x |
| 0.80 | 5x |
| 0.90 | 10x |
| 0.95 | 20x |

Higher variance pushes the "elbow" left, so the same utilization produces worse delays. This is why latency-sensitive shared resources are usually run well below saturation and why a short burst at 100% can hurt even when the average looks low.

## 3. Back-of-envelope sizing

Work in units and keep the source of every number visible.

1. **Demand:** `requests/s = active users × requests per user per second`. Convert from daily volume with a peak factor: `peak = average × peak-to-average ratio` (measure the ratio; do not assume 1).
2. **Concurrency:** `in flight = peak requests/s × average time in system`.
3. **Instances:** `instances = ceil(peak rate ÷ (per-instance capacity × target utilization))`.
4. **Failure capacity:** add the loss of a node or zone: with `n` equal zones and one lost, each survivor carries `n ÷ (n − 1)` times its share.
5. **Storage:** `bytes = write rate × average record size × retention × replication factor`. Add indexes, backups and temporary space for compaction or migrations.
6. **Bandwidth:** `bytes/s = requests/s × average payload × (1 + fan-out)`.
7. **Queues:** `backlog = arrival rate × burst duration`; `drain time = backlog ÷ (service rate − arrival rate)`.

Round to an order of magnitude, then check the result against a measured component. If the model and the measurement disagree by more than the model's uncertainty, the model is wrong.

## 4. From model to bottleneck

The model tells you which resource runs out first at the target load. Confirm it with saturation metrics before acting:

- CPU: run-queue length or scheduler latency, not only busy percent.
- Memory: anonymous paging or OOM events, not only free memory.
- Disk: wait queue and device busy, plus IOPS and throughput limits.
- Network: throughput versus link or instance limit, plus drops and retransmits.
- Connection pool: wait time and queue length.
- Worker or thread pool: pending tasks and their age.
- Queue: depth and age of the oldest item.
- Downstream dependency: its latency and error rate under your load.

## 5. Headroom and failure budget

Headroom exists for three reasons: normal variance and bursts, the lag before new capacity arrives, and the loss of a node, zone or dependency. Choose each deliberately:

- **Variance headroom:** from the observed peak-to-average and burst duration.
- **Scaling-lag headroom:** `arrival rate × time to add capacity`. If instances take minutes to start, pre-provision for the ramp.
- **Failure headroom:** the capacity needed to survive the failure you claim to tolerate.

State the target utilization, the headroom, and the assumptions behind them. A plan that only survives at average load is not a plan.

## 6. Report the model

```
Workload:        <scenario>
Inputs:          <each with measured | documented | assumed>
Concurrency:     L = λW = ...
Instances:       peak / (capacity × target) = ...
Failure case:    ...
Storage:         ...
Bottleneck:      <resource> saturates at <load>
Uncertainty:     <what would change the answer>
Next check:      <measurement>
```

Keep the model in the decision record so the next person can update it instead of rebuilding it.
