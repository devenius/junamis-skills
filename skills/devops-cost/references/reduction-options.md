# Reduction options

Rank options by evidence, reversibility and effect on the reliability floor. The cheapest-looking option is often the one with the largest hidden risk.

## When to load this reference

Load when converting a cost finding into a reviewable proposal, comparing compute, storage, egress, telemetry, managed-service or commitment options, or defining the stop condition for a reduction.

## Selection rules

1. Fix idle and orphaned cost before optimizing a running system.
2. Prefer a reversible change with a measured effect over a one-way structural change.
3. Do not trade away a required control, backup, retention, audit record, failover path or observability signal.
4. Address one driver at a time; combined changes hide which one caused the effect.
5. Model one-time cost, dual-running and retrieval or egress charges.
6. Wait for stable usage before a commitment.
7. State what would make you stop and revert.

## Compute and capacity

| Option | Evidence | Risk | Reversibility | Stop condition |
|---|---|---|---|---|
| Stop or remove idle compute | No traffic, no scheduled job, owner confirms, dependency map | Shared dependency or forgotten batch job | High if stateless; low if data is local | Owner unknown or a dependency still calls it |
| Rightsize instance or node pool | Peak and p95 CPU/memory/GPU, request versus actual, failover headroom | Saturation, OOM, cold start, degraded mode | High | p95 latency, error rate or saturation breaches the SLO |
| Adjust autoscaling | Traffic shape, scale-up latency, quota ceiling, stabilization window | Thrash, cold starts, quota exhaustion | High | Scale-up cannot meet peak or quota is hit |
| Reduce replica count | Redundancy requirement, zone failure model, failover capacity | Loss of HA or failover headroom | High | Remaining replicas cannot absorb zone loss or peak |
| Change instance family or architecture | Benchmark on the real workload, compatibility, licensing | Performance or compatibility regression | Medium | Benchmark or canary regresses |
| Consolidate environments | Environment inventory, usage, isolation requirement | Cross-environment interference or data exposure | Medium | Isolation, compliance or testing fidelity is lost |
| Schedule non-production downtime | Usage pattern, owner, startup time | Forgotten schedule or slow restart | High | Team cannot restore the environment on demand |

Utilization evidence must include peak and p95, not only an average. A workload at low average CPU can still need its current size for latency, memory, GPU or failover.

## Storage, snapshots and backups

| Option | Evidence | Risk | Reversibility | Stop condition |
|---|---|---|---|---|
| Delete orphaned volume or disk | Attachment history, owner, snapshot, restore test | The only copy of data | Low after deletion | No owner or no restore evidence |
| Move cold objects to a lower-cost class | Access age and frequency, retrieval time, minimum duration | Retrieval delay, early-deletion charge, lost immediacy | Medium | Data is still needed interactively or for recovery |
| Add lifecycle expiration | Retention requirement, legal hold, audit need | Premature deletion of evidence or recovery data | Low after expiry | Retention or legal hold is unclear |
| Reduce backup retention | RPO/RTO, restore tests, compliance | Inability to recover an older incident | Low after expiry | Restore window or compliance requirement is violated |
| Reduce snapshot frequency | Change rate, RPO, restore test | Larger data loss window | Medium | RPO cannot be met |
| Delete old snapshots | Owner, dependency, restore test, retention policy | Deleting the only recovery point | Low | Any snapshot is the sole recovery copy |
| Change versioning or object lock | Recovery and compliance requirement | Ransomware or accidental deletion exposure | Low | Immutability is required |

A snapshot is not a backup until a restore has produced usable data. Object lifecycle transitions have request costs and some classes have a minimum storage duration; include both in the model. Expiration can also be blocked by legal hold or retention policy.

## Egress and network

| Option | Evidence | Risk | Reversibility | Stop condition |
|---|---|---|---|---|
| Keep traffic in-zone or in-region | Flow logs, source and destination, zone topology | Latency or availability tradeoff | Medium | Residency, latency or failover requirement fails |
| Use a private endpoint | Service support, traffic volume, endpoint cost | Endpoint hourly or processing cost exceeds saving | High | Reachability or security requirement fails |
| Co-locate NAT with the workload | NAT and workload zones, traffic volume | Cross-zone dependency or single point of failure | High | Availability or egress path breaks |
| Use a CDN or edge cache | Cacheability, hit ratio, origin load | Cache fill, stale content, privacy | High | Hit ratio or correctness is unacceptable |
| Reduce cross-region replication | RPO/RTO, residency, failover model | Data-loss window or loss of DR | Low | Recovery objective cannot be met |
| Compress or batch transfer | Payload size, protocol, CPU cost | Latency or compatibility | High | Application behavior regresses |
| Remove idle public IP or load balancer | Owner, DNS, traffic | Broken endpoint | High | Any active consumer remains |

Model the whole path: internet egress, cross-zone, cross-region, NAT processing, load balancer, private endpoint and CDN cache fill. A change that lowers one meter can raise another. Inbound traffic is often free, but the resource that processes it may not be.

## Observability and telemetry

| Option | Evidence | Risk | Reversibility | Stop condition |
|---|---|---|---|---|
| Reduce log volume | Which logs incident response uses, level, sampling | Lost forensic or debugging evidence | Medium | Required signal or audit record disappears |
| Shorten retention | Incident and audit requirement, retrieval practice | Inability to investigate an older incident | Medium after expiry | Retention or legal requirement is violated |
| Reduce metric cardinality | Label audit, query usage, dashboards | Lost segmentation or alert coverage | High | An alert or SLO cannot be evaluated |
| Sample traces | Traffic volume, error-path coverage | Missed rare failures | High | Error diagnosis or SLO attribution degrades |
| Remove unused dashboards or alerts | Usage, owner | None if truly unused | High | An owner still depends on it |
| Change to a cheaper tier | Feature and retention comparison | Loss of features or support | Medium | Required capability is removed |

Telemetry is part of the reliability floor. Reduce volume deliberately and verify that the signals used for paging, SLOs, audit and incident review still exist.

## Managed services and platform

| Option | Evidence | Risk | Reversibility | Stop condition |
|---|---|---|---|---|
| Remove idle managed database or cache | Connections, owner, backup, restore test | Data loss or hidden dependency | Low | No owner or no restore evidence |
| Reduce managed database capacity | CPU, memory, connections, storage, failover | Latency, connection exhaustion, failover failure | Medium | SLO or connection limit is breached |
| Change serverless concurrency or minimum | Invocation pattern, cold-start tolerance, idle minimum | Cold starts, throttling, lost warm capacity | High | Latency or throughput regresses |
| Reduce queue or stream retention | Consumer lag, replay need, compliance | Lost replay or delayed consumer | Medium | Consumer cannot recover |
| Remove unused secret or key | Access logs, owner, rotation dependency | Broken workload or lost key material | Low | Any consumer or recovery path depends on it |
| Revisit support or control-plane tier | Requirement, usage, contract | Lost support or feature | Low | Operational or compliance requirement fails |

Hidden idle minimums are common: serverless concurrency, managed database minimum capacity, control-plane fees and commitment floors remain when traffic is zero. Include them in the baseline.

## Commitments and discounts

| Option | Evidence | Risk | Reversibility | Stop condition |
|---|---|---|---|---|
| Savings plan or reserved capacity | Stable usage, term, coverage, break-even, growth | Lock-in to a shrinking workload | Low | Usage is unstable or about to change |
| Spot or preemptible capacity | Interruption tolerance, checkpointing, fallback | Interruption during peak | High | Workload cannot tolerate interruption |
| Committed-use discount | Baseline usage, term, provider terms | Overcommitment | Low | Forecast is uncertain |
| Enterprise discount or private pricing | Contract, finance and procurement | Commercial, not engineering | Not an engineering decision | Out of scope |

Sequence: remove waste, rightsize, stabilize, then commit. Model the break-even against the commitment term and the forecast, including the cost of unused commitment. Do not present a list-price discount as a realized saving.

## Proposal template

```text
Option:           <short name>
Driver:           <meter and evidence>
Mechanism:        <what changes>
Expected delta:   <range per month; volume x unit price; one-time cost>
Assumptions:      <period, currency, pricing basis, growth>
Reliability floor:<SLO, backup, retention, audit, failover; unaffected or rejected>
Risk:             <what could go wrong>
Reversibility:    <how to undo; what cannot be undone>
Owner:            <who decides and who executes>
Observation:      <window and metric>
Stop condition:   <threshold that triggers revert>
Confidence:       <measured / modeled / unknown>
```

## Common mistakes

- Calling an average utilization "idle" without peak or failover analysis.
- Deleting a snapshot because it is old, without checking whether it is the only restore point.
- Treating a lifecycle transition as free; transitions and early deletion can cost.
- Moving traffic to a cheaper path that adds NAT, cross-zone or cache-fill cost.
- Cutting log retention below the incident or audit requirement.
- Buying a commitment to fix a utilization problem.
- Reporting a saving before the post-change bill is measured.

## Sources

- AWS, Cost Optimization Pillar and data-transfer modeling: https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/ — accessed 2026-12-08.
- AWS, Savings Plans: https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html — accessed 2026-12-08.
- AWS, S3 lifecycle management: https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html — accessed 2026-12-08.
- AWS, Understanding data transfer charges: https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html — accessed 2026-12-08.
- Kubernetes, Resource management for pods and containers: https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ — accessed 2026-12-08.
- Google Cloud, VPC network pricing: https://cloud.google.com/vpc/network-pricing — accessed 2026-12-08.
