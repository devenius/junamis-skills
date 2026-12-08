---
name: software-architecture-scalability
description: "Use when load, latency, data growth or cost must be reasoned about with a capacity model instead of a guess: estimating throughput and concurrency, finding the real bottleneck, choosing vertical or horizontal scaling, removing state, adding caching or sharding, setting a cost ceiling, or judging whether a load test is trustworthy. Produces a measured, explicitly bounded scaling plan and records what was not verified."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-architecture
  category: foundation
  kind: capability
---

# Scalability

## Purpose and activation

Produce a scaling answer that is measured, bounded and cost-aware: a capacity model, an identified bottleneck, a chosen lever with its trade-offs, and evidence that the change helps. Scalability is not "it will scale"; it is a claim about a specific workload, a specific resource and a specific number.

Activate when:

- a workload must handle more traffic, data, tenants or a peak event;
- latency degrades as load rises and the cause is not yet known;
- choosing vertical versus horizontal scaling, replicas, caching, sharding or asynchronous queues;
- a cost ceiling or unit-economics constraint shapes the design;
- reviewing a load-test result, an autoscaling policy or a headroom plan;
- planning capacity to survive a node, zone or dependency failure.

## When not to use

- No baseline exists and none can be obtained: this skill shows how to measure, but do not tune blind. Measure first.
- A code-level performance bug with a known hot path: use `software-engineering` and the language performance skill.
- Choosing an overall architecture style for a new system: use `software-architecture-system-design`; return here for its capacity.
- Domain invariants, aggregates or terminology: use `software-architecture-domain-modeling`.
- Splitting services for team autonomy or release cadence: use `software-architecture-microservices`.
- Database engine choice, schema or query tuning: use `database`.
- Deployment pipeline mechanics, environments or rollout: use `devops-deployment`.
- A live outage: use `reliability-incident-response` first, then return.

## Project discovery

Establish these before advising. Label each as measured, documented or assumed.

| Area | Evidence to collect |
|---|---|
| Workload and units | Request types and mix, payload sizes, read/write ratio, background and batch jobs, per-tenant differences. |
| Baseline | Measured requests per second, p50/p95/p99 latency, error rate and resource saturation, at a stated load. |
| Peak shape | Daily and seasonal peak-to-average ratio, bursts, concurrency, session duration, launch or sale events. |
| Data | Current volume, growth rate, retention, hot versus cold data, index size, replication factor. |
| Resources | CPU, memory, connections, IOPS, network, and per-component quotas or instance limits. |
| Dependencies | Downstream capacity, timeouts, retry policy, fan-out, connection pools, shared databases, DNS. |
| Cost | Current spend, cost per request or tenant, egress, managed-service tiers, budget ceiling. |
| SLOs | Target latency and availability, error budget, and the exact definition of success. |
| Constraints | Compliance, data residency, maximum instances, scaling speed, licence limits. |
| Evidence | What has actually been measured, and what is a projection with no source. |

Also read the project's own metrics, dashboards and past load-test reports. Existing conventions and observed numbers win over generic advice.

## Workflow

1. **State the scaling question as a scenario.** Use source–stimulus–artifact–environment–response–measure: "During a 3x peak (environment), checkout requests (artifact) from mobile clients (source) keep p95 under the target and error rate under the target (measure)." One scenario per bottleneck candidate.
2. **Establish the baseline.** Measure at a known load and record latency percentiles, errors, saturation and unit cost. If you cannot measure, say so and treat every later number as a labelled assumption.
3. **Build the capacity model.** Use Little's law for concurrency, the utilization law for the per-resource load, and explicit headroom for variance and failure. Every input is marked measured or assumed; see `references/capacity-model.md`.
4. **Locate the bottleneck.** Apply the USE method (utilization, saturation, errors) to each resource and dependency. The bottleneck is the first resource that saturates at target load, not the one with the highest average.
5. **Choose the smallest lever** that removes that bottleneck from `references/scaling-strategies.md`. Prefer fixing the data model or query before adding replicas, and adding a replica before a partition.
6. **Bound the change** with cost, headroom and failure capacity: state the cost ceiling, the utilization target, the capacity needed if a node or zone is lost, autoscaling limits and scale-up lag.
7. **Verify with evidence.** Run a production-like load test, ramp to the target, and record the workload, duration, data, result and what was not tested. Never report a projection as a measurement.
8. **Record the decision** through `software-architecture-architecture-decisions`, including the review trigger: a load, cost or latency threshold, a date, or a failed check.

### Capacity model, in brief

- Concurrency in a system: `L = λ × W` (items in system = arrival rate × time in system).
- Workers or instances: `instances ≈ peak rate ÷ per-instance capacity at the target utilization`.
- Storage: `rate × average size × retention × replication factor`.
- Utilization: `ρ = λ ÷ (c × μ)` for `c` servers of service rate `μ`. As `ρ` approaches 1, queueing delay rises sharply; the curve depends on arrival and service variance, so measure rather than trust a single formula.
- Headroom covers variance, failure and the lag before new capacity arrives. Choose it deliberately, not by habit.

### Scaling levers

| Lever | Helps when | Main cost or risk | Evidence to require |
|---|---|---|---|
| Vertical (larger instance) | Simple, stateful, low operational effort | Hard ceiling, single point of failure, price steps | Saturation gone after resize? |
| Horizontal stateless replicas | CPU-bound, even traffic | Load balancing, shared state, cost per replica | Per-replica throughput, session handling |
| Caching | Repeated reads, hot keys | Staleness, invalidation, memory, stampede | Hit ratio, staleness policy |
| Read replicas | Read-heavy workloads | Replication lag, read-after-write | Lag under load |
| Sharding or partitioning | Data or write throughput beyond one node | Cross-shard operations, rebalancing, hot shards | Key distribution, skew |
| Async queue or buffering | Bursts, decoupling, slow consumers | Lag, ordering, duplicates, backlog | Queue depth and age, drain time |
| Backpressure and limits | Protection from overload | Rejections, degraded features | Shed policy, error budget |
| Query, index or data model | Often the real fix | Migration risk | Before/after measurement |

## Correctness, security and operations

### Correctness

- Scaling a stateful component changes consistency: sessions, counters, locks and idempotency keys must have a defined home.
- A partition key decides hotspots and which operations span shards. Name the key and the cross-shard operations.
- A cache adds staleness. Define TTL, invalidation and what a stale read means to the user.
- Retries amplify load under stress. Require idempotency, bounded retries, backoff with jitter and a circuit breaker.
- Replication lag is a correctness issue for read-after-write, not only a performance one.

### Security

- Multi-tenant scaling can leak across tenants through caches, pools and shards; isolate according to policy.
- Autoscaling, queues and unbounded work are denial-of-service surfaces: set quotas, maximum instances and request limits.
- Capacity data and load tests often contain production data; use synthetic or masked data and do not copy secrets into reports.
- Do not scale a component past its authorization boundary or disable rate limits to gain throughput.

### Operations

- Autoscale on a leading signal (queue age, latency, concurrency), not only CPU; cap the maximum and account for warm-up and scale-up lag.
- Every replica or partition adds cost and monitoring. Track unit cost per request and per tenant.
- Decide failure capacity explicitly: can the system lose a node or a zone and still meet the SLO? N+1 and N+2 are budget decisions.
- Instrument utilization, saturation, errors, queue depth and age, p99 latency and spend.
- Version-dependent: managed-service quotas, autoscaler behaviour and instance limits change. Verify against the provider's current documentation.

## Failure modes and recovery

- **Imaginary scale.** Optimizing for traffic with no measured source. Label the projection and wait for a trigger.
- **Averages instead of peaks.** Average utilization hides bursts that saturate. Model peak plus variance.
- **Whack-a-mole tuning.** Fixing one resource moves the bottleneck. Re-measure after every change.
- **Horizontal scaling of stateful components.** Replicas fight over sessions or locks. Remove state first or partition it deliberately.
- **Unbounded queues.** Latency and memory grow without limit. Bound the queue and shed load.
- **Retry storms and metastable failure.** A stressed dependency is retried into collapse. Add backoff, jitter, breakers and reserved capacity.
- **Cache stampede.** Many misses for one key hit the origin at once. Coalesce requests, jitter TTLs, warm the cache.
- **Hot shard.** A popular key concentrates load. Reshard, salt the key or split the hot range.
- **Cost blow-up.** Autoscaling without a budget cap. Set alerts and a ceiling, and review unit cost.
- **Untrustworthy load test.** Toy data, a warm cache, one instance, no think time or a different payload. Compare to production and state the gaps.
- **Shared dependency ignored.** The database pool, DNS or connection limit saturates before the application.
- **Projection reported as measurement.** State which numbers were measured and which were assumed.

Recovery: revert the lever, restore headroom, cap concurrency, shed load and drain the queue. Scale only after evidence. If no baseline is available, report the work as blocked and describe the measurement needed.

## Verification and completion criteria

The task is complete when:

- the scaling scenario and its measure are stated;
- a baseline is recorded, or its absence is explicit;
- every capacity-model input is labelled measured or assumed;
- the bottleneck is identified with evidence, not intuition;
- the chosen lever is justified against at least one alternative and against cost;
- a load test was run against a production-like workload and its parameters and result recorded, or it is explicitly reported as not run;
- headroom, failure capacity and the cost ceiling are stated;
- the decision and its review trigger are recorded;
- no check is reported as passed unless it was actually run.

Methods, as applicable: production-like load test with ramp and sustained phase, profiling, saturation metrics, queue-depth monitoring, a canary at increased load, a cost report, and a failure-injection rehearsal. Report the exact command or method and the observed result, or say it was not run.

## Related first-party skills

If a named skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Load on demand; none is mandatory.

- `software-architecture`: frame the system and the quality attributes this capacity work serves.
- `software-architecture-system-design`: define boundaries, contexts and quality-attribute scenarios before sizing them.
- `software-architecture-architecture-decisions`: record the scaling decision, alternatives and consequences.
- `software-architecture-domain-modeling`: invariants and aggregates that constrain partitioning.
- `software-architecture-microservices`: independent scaling as a decomposition driver.
- `software-engineering-concurrency`: backpressure, races and cancellation.
- `database`: query, index and replication behaviour that sets the real ceiling.
- `reliability`: SLOs, error budgets and incident practice once the system is operated.
- `devops-deployment`: rollout, environments and verification of the scaled configuration.
- `project-discovery`: establish the real stack and versions before modelling.

## External recommendations

None. No entry in `catalog/external-skills.yaml` is specific to capacity or scalability work; general engineering recommendations would not substitute for the measurement discipline here. First-party fallback: this skill plus the architecture family.

## Sources

- Richards and Ford, *Fundamentals of Software Architecture* (O'Reilly, 2020); Ford, Richards, Sadalage and Dehghani, *Software Architecture: The Hard Parts* (O'Reilly, 2021).
- Kleppmann, *Designing Data-Intensive Applications* (O'Reilly; companion site dataintensive.net accessed 2026-12-08).
- Harchol-Balter, *Introduction to Probability for Computing* (Cambridge University Press, 2024), queueing chapter; Little's law originally J. D. C. Little (1961).
- Gregg, *Systems Performance*, 2nd ed. (Addison-Wesley, 2020); USE method page accessed 2026-12-08.
- AWS Well-Architected Framework, performance-efficiency, reliability and cost-optimization pillars (docs.aws.amazon.com, accessed 2026-12-08).
- Google SRE Book (sre.google, accessed 2026-12-08), for overload and cascading-failure chapters.

## Reference map

- [Method and evidence](references/method.md): load when framing the problem, running the workflow, or judging a load test.
- [Capacity model](references/capacity-model.md): load when estimating concurrency, instances, storage, utilization or back-of-envelope demand.
- [Scaling strategies and cost](references/scaling-strategies.md): load when choosing a lever, designing for statelessness, caching, sharding or a cost ceiling.
- [Failure modes and diagnostics](references/failure-modes.md): load when a scaling change misbehaves or before a risky rollout.
- [Sources](references/sources.md): the dated source table and version caveats behind this skill.
