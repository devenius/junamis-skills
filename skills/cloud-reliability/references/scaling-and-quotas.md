# Scaling and quotas

## When to load this reference

Load when you are sizing capacity, reviewing autoscaling rules, checking whether a workload can scale during a failure, or proving quota headroom for growth and region failover. Load when an error says limit exceeded and you need the scope and the owner.

## Scaling mechanisms

| Mechanism | Reacts to | Strength | Failure mode |
|---|---|---|---|
| Horizontal autoscaling | Metric or schedule | Handles variable load within a bound | Boot and warm-up delay; quota ceiling |
| Vertical resizing | Utilization | Simple for stateful or single-node work | Requires restart; upper bound |
| Queue or worker scaling | Backlog depth | Matches work to consumers | Downstream saturation; poison messages |
| Scheduled scaling | Known peaks | Predictable, no reaction lag | Wrong forecast or changed peak time |
| Warm pool or pre-provisioned capacity | Nothing; it is already running | Immediate capacity | Cost of idle capacity |
| Static over-provisioning | Nothing | Predictable under failure | Cost and waste |

Autoscaling is a control-plane dependency. A workload whose recovery plan assumes it can scale out during a regional event is assuming the control plane is healthy and the quota is available. For critical tiers, reserve the capacity you need.

## Capacity planning table

| Input | Source | Use |
|---|---|---|
| Baseline | Normal traffic, daily and weekly pattern | Minimum capacity and cost floor |
| Peak | Observed maximum, not the average | Provisioned ceiling and quota request |
| Burst | Short spikes and their duration | Warm pool and scale-out speed |
| Growth | Forecast over the planning horizon | Quota request lead time |
| Failure scenario | Zone loss, region failover, dependency loss | Surviving capacity requirement |
| Per-unit cost | Provider pricing | Cost of headroom, handed to `cloud-cost` |
| Scale-out time | Boot, image pull, warm-up, health check | How early to trigger |
| Scale-in behavior | Drain, connection close, rebalance | User-visible errors during downscale |

## Quota inventory

Quotas exist at different scopes and are easy to miss because they are not in the workload's code.

| Scope | Examples of what it limits | Where it bites |
|---|---|---|
| Global | Project or account count, some identity objects | Organization growth |
| Regional | Compute instances, IP addresses, load balancers, network endpoints | Region failover and scale-out |
| Zonal | Instances of a machine family, disks, accelerators | Zone loss and per-zone peak |
| Per-resource | Connections, throughput, object count, request rate | Application behavior under load |
| Rate | API calls per time window | Automation and retry storms |
| Concurrent | Long-running operations | Parallel provisioning and restore |

Google Cloud distinguishes allocation, rate and concurrent quotas across project, folder and organization scope, and global, regional and zonal location. AWS and Azure have their own service-quota and subscription-limit models. Do not translate a quota name or value between providers.

## Headroom rules

- Provision enough that losing one zone still leaves capacity for peak, not for average.
- Check the recovery region's quota separately; a quota increase in the primary does not follow the workload.
- Keep a margin for control-plane and autoscaling lag; a ceiling exactly at forecast peak has no room for error.
- Track quota usage as a leading indicator, not only as an error after the fact.
- Request increases before a drill or launch, and record the approved value and date.
- Re-check quotas after adding a new instance family, accelerator, region or network feature.

## Reading an autoscaling policy

1. What metric or schedule triggers scale-out, and how quickly does it move?
2. What is the minimum, maximum and step size?
3. How long does a new unit take to become ready, including image pull and warm-up?
4. What happens when the maximum is reached: queue, shed load, degrade or fail?
5. Does scale-in drain connections and respect in-flight work?
6. Is there a stabilization window that prevents oscillation?
7. Does the policy have quota for its maximum in every zone and region it may use?
8. What does the policy do when the metric source is unavailable?

An autoscaler with an unreachable metric source usually holds the last capacity or drops to the minimum. Neither is acceptable for a critical tier without an explicit decision.

## Testing

- **Scale-out test:** drive load to peak, measure time to capacity and user-visible latency; confirm no quota error.
- **Scale-in test:** reduce load, confirm draining and no failed requests during removal.
- **Zone-loss test:** remove one zone's capacity and confirm the rest absorbs peak.
- **Failover test:** confirm the recovery region can reach the required capacity, including quota and image availability.
- **Ceiling test:** hold load at the maximum and observe the chosen behavior (queue, degrade, error).
- **Dependency test:** make the metric source unavailable and confirm the documented behavior.

Record the date, the load profile, the maximum reached and every limit encountered.

## Anti-patterns

- Assuming autoscaling is instantaneous.
- Setting a maximum below forecast peak to control cost.
- Testing only in a non-production account with higher or lower quota.
- Ignoring per-zone limits because the regional aggregate looks fine.
- Relying on a quota increase requested during the incident.
- Scaling application capacity while a shared dependency stays fixed.

## Sources

- AWS, *Reliability Pillar — AWS Well-Architected Framework*, living — manage service quotas and adapt to demand — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html — accessed 2026-12-08.
- AWS, *Disaster Recovery Options in the Cloud*, living — auto scaling as a control-plane dependency and quota in the DR region — https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html — accessed 2026-12-08.
- Google Cloud, *Quotas overview*, living — allocation, rate and concurrent quotas; scope and location — https://cloud.google.com/docs/quotas/overview — accessed 2026-12-08.
- Microsoft, *What Are Azure Availability Zones?*, updated 2026-12-08 — zonal capacity and zone resilience — https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview — accessed 2026-12-08.
