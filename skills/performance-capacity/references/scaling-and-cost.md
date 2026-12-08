# Scaling and cost

Load when comparing capacity options or when the cost of headroom, not just latency, is part of the decision.

## 1. Levers

| Lever | Helps when | Costs and risks |
|---|---|---|
| Vertical scale (bigger instance) | Single-threaded or memory-bound work; simplest change | Ceiling, price step, restart, no redundancy |
| Horizontal replicas | Stateless work; failure tolerance | Shared dependencies, sticky sessions, coordination, cost linearity |
| Cache | Repeated reads, expensive computation | Correctness, invalidation, memory, stampede, cold start |
| Batching | Per-item overhead dominates | Higher latency per item, queue wait, larger failure unit |
| Async / queueing | Absorb bursts; decouple slow work | Backlog, duplicate processing, eventual consistency |
| Admission control / rate limit | Protect a saturated system | Rejected or degraded users; must be deliberate and fair |
| Read replica / shard | Read-heavy or partitionable data | Replication lag, routing complexity, consistency |
| Query/index/pool tuning | Database is the ceiling | Owned by `database-performance`; do not duplicate here |

Choose by effect on the bottleneck, not by popularity. A cache does nothing for a write-bound CPU limit; more replicas do nothing for a single primary database.

## 2. Where scaling stops helping

Scaling is linear only while no shared resource is saturated. Check:

- one primary database, one leader, one lock, one hot key or tenant;
- a shared connection pool, broker partition or third-party quota;
- coordination overhead (locks, consensus, cache invalidation) that grows with nodes;
- cold-start and autoscaling delay;
- network or egress limits.

If throughput is flat while replicas rise, the model has found the real ceiling. Report it as the ceiling rather than continuing to add nodes.

## 3. Unit economics

Compare options on a normalised basis:

```
cost_per_request = hourly_cost / (achieved_rps × 3600 × success_rate)
cost_per_tenant  = shared_cost × tenant_share + dedicated_cost
cost_of_headroom = price(design_point) - price(minimum_to_serve_peak)
```

Include fixed costs (managed service, storage, egress, licences), the cost of idle headroom, and the expected cost of an SLO miss (support, credits, churn, on-call). A cheaper option that misses the SLO is not cheaper.

State the price source and date; list prices change and vary by region and commitment.

## 4. Comparing options

Build a small table rather than a narrative:

| Option | Capacity at design point | Headroom | Monthly cost | Failure behaviour | Complexity | Verdict |
|---|---|---|---|---|---|---|
| Current | | | | | | |
| 2x replicas | | | | | | |
| Bigger instance | | | | | | |
| Cache in front | | | | | | |

Fill only cells you can support with evidence or an explicit assumption. Leave the rest `unmeasured`.

## 5. Cost of failure

Capacity decisions trade spend against risk. Quantify, even roughly:

- error-budget consumption during an overload;
- revenue or work lost per minute of degradation;
- on-call and recovery cost;
- customer-visible latency at the tail.

If the owner cannot state a risk tolerance, present the options and the tradeoff; do not silently choose maximum headroom or minimum cost.

## 6. Autoscaling

Autoscaling reacts after load rises. It is not instantaneous and it is not free:

- scale-up needs a metric, a warm-up and a quota;
- scale-down can thrash and drop caches;
- a dependency that does not autoscale becomes the bottleneck;
- cost can exceed a static plan under spiky load.

Test autoscaling under a controlled spike and record the reaction time and the resulting latency. A policy that works in a chart may not work at the peak.

## 7. Reporting

```
Option: ...
Capacity at design point: ... (evidence ...)
Headroom: ... covering ...
Monthly cost: ... (price source, date)
Failure behaviour: ...
Complexity and reversibility: ...
Recommendation and why: ...
What would change the recommendation: ...
```

Never mix list prices with discounted contract prices without labelling them, and never present an estimate as an invoice.
