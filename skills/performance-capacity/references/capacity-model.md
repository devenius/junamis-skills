# Capacity model

Load when you are turning demand, service time and limits into a capacity number, or when a model and a measurement disagree.

## 1. Inputs and units

Fix units before any arithmetic.

| Quantity | Symbol | Typical unit |
|---|---|---|
| Arrival rate | λ | requests/second |
| Time in system | W | seconds/request |
| Concurrency | L | requests in flight |
| Throughput | X | requests/second completed |
| Service time per request | S | seconds of a named resource per request |
| Utilization | U | fraction (0–1) of that resource |
| Capacity of a resource pool | C | resource-units (cores, connections, IOPS) |

`S` is resource-specific: CPU-seconds, database-seconds, bytes, or a connection held for a duration. Keep one row per resource; never average across resources.

## 2. Demand estimate

1. Choose the busiest meaningful window (peak hour, launch spike, month-end batch), not the daily mean.
2. Decompose demand by endpoint or workflow when cost differs. A cheap health check and an expensive report do not share a service demand.
3. Add observed burstiness: `design_rate = peak_rate × burst_factor`.
4. Keep growth separate: `future_rate = design_rate × (1 + growth)^years`. State both so a reader can see which assumption moved.
5. Record the source of each number: production metric, trace, load test, vendor limit or assumption.

## 3. Little's law

For a stable system in steady state:

```
L = λ × W
```

Use it to size concurrency rather than to guess it:

- Worker pool for 500 rps at 40 ms: `L = 500 × 0.040 = 20` in flight.
- A connection pool of 10 at the same rate implies a queue or a shorter service time; check which.
- If the measured `L` is much larger than `λ × W`, requests are waiting somewhere outside the measured `W`, or the window is not steady state.

Little's law applies to any stable queueing system and needs no distribution assumption. It does not tell you the latency at a given load; that is the queueing question below.

## 4. Utilization and the ceiling

For each resource:

```
U = X × S
```

`X` is completed throughput, `S` is that resource's service time per request. The resource with the smallest `C / S` (capacity divided by per-request demand) is the first ceiling.

```
max_throughput = C / S
U = X × S / C
```

Plan below `U = 1`: at `U = 1` the queue has no spare service and waits grow without bound under any variability. Target utilization is a policy choice (commonly 50–70% for latency-sensitive shared resources, higher for batch), not a law; the owner sets it from the SLO and the failure margin.

## 5. Queueing intuition

Response time is roughly `W = Wq + S`. As utilization rises, `Wq` rises non-linearly because arrivals and service are variable.

- **M/M/1** (one server, exponential service): `Wq = (ρ / (1 - ρ)) × S`, with `ρ = U`.
- **M/M/c** (c servers): waits fall for the same `ρ` as `c` grows, but the shape is the same — the knee arrives before 100% utilization.
- Real systems have bursty arrivals, heavy-tailed service times and finite queues. Treat formulas as shape, not forecast: they explain why the last 20 points of utilization cost more than the first 60.

Consequences:

- A latency target is a utilization target in disguise. Derive it, do not assume it.
- Retries and timeouts add load exactly when the system is slow; model them as extra demand at high utilization.
- Long queues hide latency but do not create capacity. They move the failure from errors to timeouts.

## 6. Saturation checklist (USE)

For every resource, write three cells:

| Resource | Utilization | Saturation | Errors |
|---|---|---|---|
| CPU | busy % | run-queue length / scheduler delay | throttling, machine checks |
| Memory | used / limit | paging, OOM kills, GC pressure | allocation failures |
| Disk / IO | busy % | wait queue, await time | device errors |
| Network | bytes / bandwidth | drops, retransmits, queue backlog | interface errors |
| Connection pool | checked-out / size | waiters, wait time | timeouts |
| Queue / broker | depth / capacity | consumer lag, age of oldest message | dead letters |
| Locks | held time | blocked threads | deadlocks |

Any non-zero saturation or error cell is a finding even when utilization looks low; a five-minute average can hide a saturated second.

## 7. Headroom

```
headroom = 1 - peak_U
```

Decide explicitly what the headroom must cover:

- burst above the modelled peak;
- growth until the next review;
- loss of one instance or one zone (`N+1` or `N+2`);
- deploys, cache flushes, batch jobs and failover;
- dependency slowdown (a downstream at 2x latency consumes more concurrency).

Headroom is not waste; it is the buffer that converts a spike into a slow response instead of an outage. Price it and let the owner accept it.

## 8. Reconciling model and measurement

When a load test produces less capacity than the model:

1. Check the generator: CPU, network, TLS, connection setup, open versus closed loop.
2. Check the environment: smaller instance, different dataset, cold cache, noisy neighbour, debug build.
3. Check shared resources: database, pool, lock, queue, third party, GC.
4. Check the workload: payload, mix, auth, think time, retries.
5. Only then revise the model. Record which input was wrong.

When the test produces more capacity, check that it asserted correctness, did not hit errors, and used the same latency percentile definition before believing it.

## 9. Reporting template

```
Decision: ...
Metric and window: p95 latency < T ms at P rps, or throughput at error rate < E.
Demand: peak ... rps, burst factor ..., growth ...
Service demand: ... per request (source: ...).
Ceiling: ... (resource), U at design point ..., replicas ...
Headroom: ...% covering ...
Cost: ... per request / per tenant / per month.
Evidence: model only | load test <link> | production window <link>.
Uncertainty: ...
Trigger to revisit: ...
```

A model is a legitimate deliverable. Present it as a model, with its inputs and assumptions, and never as a measured capacity result.
