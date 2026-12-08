# Scaling strategies and cost

## When to load this reference

Load when choosing a scaling lever, designing for statelessness, adding a cache or partition, setting autoscaling, or reconciling a design with a cost ceiling.

## 1. Vertical before horizontal, or the reverse

| | Vertical (bigger machine) | Horizontal (more machines) |
|---|---|---|
| Effort | Low; often a resize | Higher: load balancing, coordination, shared state |
| Ceiling | Hard: the largest instance and its price | Higher in principle, limited by coordination and data |
| Failure | One large single point of failure | Can tolerate node loss if designed for it |
| State | Keeps it simple | Forces state out of the instance or into a partition |
| Cost | Step function, often poor at the high end | Linear-ish, but idle replicas and coordination cost |

Default: fix the code, query or data model first; then go vertical while it is cheap and simple; go horizontal when you need elasticity, failure tolerance, or to exceed one machine's limit. Do not horizontally scale a stateful component without first deciding where its state lives.

## 2. Statelessness

A stateless request handler can be placed anywhere and retried anywhere. To get there:

- move session state to a shared store or a signed token, with an expiry and a revocation story;
- make writes idempotent (idempotency keys, natural keys, upserts) so retries are safe;
- externalize caches, counters and locks, and define their consistency;
- keep uploads and long jobs out of the request process (object store plus a job queue);
- drain connections gracefully on shutdown.

Statelessness is not free: it moves state to a shared dependency, which then becomes the scaling bottleneck. Name it.

## 3. Caching

Caches trade freshness and memory for latency and origin load.

- **What to cache:** repeated reads, expensive results, hot keys. Not per-user data with no reuse.
- **Where:** client, CDN, reverse proxy, application, database query cache. Each layer has its own invalidation.
- **Invalidation:** TTL, write-through, write-behind, or explicit eviction. Define what a stale value means to the user.
- **Hazards:** stampede (many misses for one key), thundering herd (mass expiry), hot key (one key saturates one node), unbounded memory, and cache-as-truth bugs.
- **Mitigations:** request coalescing, TTL jitter, negative caching, a bounded cache with an eviction policy, and warming.

Measure the hit ratio and the origin load after caching; a cache that misses does nothing but add a hop.

## 4. Partitioning and sharding

Sharding raises the ceiling by splitting data and work across nodes. It also adds cross-shard queries, rebalancing and operational work.

- **Choose the key by access pattern**, not by convenience. The key determines hotspots and which operations are single-shard.
- **Avoid cross-shard transactions** or define their consistency explicitly.
- **Plan rebalancing before you need it:** consistent hashing, range splits, or a directory service.
- **Watch skew:** a few hot tenants or keys can saturate one shard while others idle.
- **Keep a path back:** resharding is a migration with a rollback, not a configuration toggle.

Related data-scaling options: read replicas (scale reads, add lag), CQRS/read models (shape reads for queries, accept eventual consistency), and archival or retention (delete or move cold data instead of scaling for it).

## 5. Asynchrony and backpressure

Queues absorb bursts and decouple producers from consumers, at the price of lag, ordering complexity and duplicate delivery.

- Bound every queue. An unbounded queue converts a load problem into a memory and latency problem.
- Make consumers idempotent and define ordering per key.
- Track queue **depth and age**; age is the better signal for user impact.
- Apply backpressure and load shedding at the edge, with a defined rejection response and error budget.
- Distinguish a backlog (drains) from a poison message (never drains).

## 6. Autoscaling

- Scale on a leading signal: queue age, latency, concurrency. CPU lags demand.
- Set a floor for baseline and a hard ceiling for cost and dependency protection.
- Account for start-up time and warm-up; pre-scale for known events.
- Use stabilization windows to avoid flapping.
- Test the policy under a ramp and a sudden spike; untested autoscaling fails at the worst time.
- Autoscaling does not fix a saturated shared dependency; it can make it worse.

## 7. Cost constraints

Cost is a quality attribute, not an afterthought.

- Establish the budget and the unit that matters (per request, per tenant, per order).
- Know which components dominate: compute, storage, egress, managed-service tiers, idle replicas.
- Prefer the smallest lever and right-size before scaling out.
- Cap autoscaling and alert at a threshold, not only after the bill.
- Compare cost at current, projected and failure-case load. A cheap design that cannot survive a zone loss is not cheap.
- Watch for cost that grows faster than usage: unbounded logs, retention, chatty calls, cross-region traffic.

## 8. Failure domains and deployment units

Scaling decisions create failure domains. A shared database, a single load balancer or one hot shard can fail everything.

- Spread replicas across zones or racks and state what a zone loss does.
- Isolate tenants or workloads that can overwhelm others (bulkheads).
- Keep capacity reserved for recovery; a system at 100% cannot fail over.
- Decide the deployment unit: what scales together and what fails together.

## 9. Choosing a lever

1. Is the bottleneck the code, the query or the data model? Fix that first.
2. Is one machine still cheaper and simpler? Scale vertically.
3. Do you need elasticity or failure tolerance? Add stateless replicas behind a balancer.
4. Is a repeated read the cost? Cache, with an invalidation policy.
5. Is the write or data volume the limit? Partition, with a key and a rebalance plan.
6. Is the load bursty? Queue with bounds and backpressure.
7. Does cost or failure capacity change the answer? Re-evaluate before committing.
