# Failure modes and diagnostics

## When to load this reference

Load when a scaling change underperforms, when latency rises with load, or before a risky capacity change in a shared or production environment.

## 1. Symptom to hypothesis

| Symptom | First hypotheses | Evidence to gather |
|---|---|---|
| Latency rises with load, errors flat | Queueing near saturation; pool exhaustion; GC; lock contention | Utilization and saturation per resource; queue depth and age; p99, not just average |
| Throughput plateaus while CPU is low | Downstream or I/O wait; connection limit; lock; single-threaded section | Wait states, pool wait time, downstream latency |
| Errors spike after adding replicas | Shared dependency overloaded; thundering herd; stale cache | Dependency metrics at the moment of scale-out |
| Memory climbs until OOM | Unbounded queue or cache; leak; large batch | Heap and queue sizes over time |
| Autoscaling flaps | Noisy signal; too-short window; cold-start churn | Scaling events versus load; warm-up time |
| Cost rises faster than traffic | Idle replicas; over-provisioning; egress; retention | Unit cost per request and per tenant |
| One node hot, others idle | Bad partition key; sticky routing; uneven shard size | Distribution of keys and load |

## 2. Common mistakes

- **Measuring averages.** Averages hide the burst and the tail that users feel. Use percentiles and short intervals.
- **Tuning before baselining.** No before-number means no proof the change helped.
- **Fixing one bottleneck at a time without re-measuring.** The next bottleneck is often revealed only after the first is removed.
- **Scaling the wrong tier.** Adding application replicas when the database is saturated makes contention worse.
- **Ignoring shared dependencies.** Connection pools, DNS, the load balancer and the queue broker saturate too.
- **Horizontal scaling of stateful services.** Sessions, locks and counters break or serialize.
- **Unbounded queues and retries.** They turn overload into collapse and slow recovery.
- **Cache as source of truth.** Invalidation bugs become data bugs.
- **Hot shard.** A single tenant or key defeats the partition.
- **Autoscaling without a ceiling.** Cost and downstream dependencies are unprotected.
- **Load test as theatre.** Small data, warm cache, one instance, no think time, or a different workload. State the gaps.

## 3. Unsafe actions

- Changing production capacity, instance class, shard count or autoscaling limits without a rollback and an owner.
- Running a load test against production or with production credentials and real customer data.
- Rebalancing shards or changing a partition key without a migration plan and a backup.
- Raising a limit (pool size, queue size, max instances) to hide a saturation problem.
- Disabling rate limits or timeouts to gain throughput.

Ask for explicit confirmation and a maintenance window before any of these. Prefer a staging environment that matches production where it matters.

## 4. Recovery ladder

1. **Stop adding load.** Shed or queue at the edge; reduce batch concurrency.
2. **Restore headroom.** Roll back the change or scale the saturated resource, within the cap.
3. **Protect dependencies.** Open circuit breakers, reduce retries, drain queues deliberately.
4. **Stabilize, then diagnose.** Do not restructure a system mid-incident; capture metrics and a timeline first.
5. **Re-measure after recovery.** Confirm the bottleneck moved or disappeared.

If you cannot measure or reproduce, say so. Report the symptom, what you ruled out, and the check that is still needed. Do not claim a fix that was not verified.

## 5. Before declaring success

- The same scenario that failed now passes, at the same or higher load.
- Errors and tail latency are within target, not only throughput.
- Saturation has moved off the original bottleneck and no new resource is at its limit.
- Failure capacity still holds after the change.
- Cost is within the stated ceiling.
- The load test's limitations are written down.
