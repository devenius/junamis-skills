# Cost and resilience

## When to load this reference

Load when controlling Azure spend, checking quota, planning availability-zone or regional resilience, or defining rollback.

## Cost model

Azure cost is a design property, not only a billing report. The main drivers:

- **Compute time:** fixed plans bill while idle; consumption plans bill per use. VM size and count often dominate.
- **Storage:** capacity by tier, transactions, retrieval from cool/archive, and replication (LRS < ZRS < GRS/GZRS).
- **Data transfer:** egress out of a region or to the internet, plus cross-region replication. Inter-zone transfer within a region is not charged per the availability-zone documentation, but verify for the service.
- **Managed services:** databases, caches and monitoring scale with tier, capacity and retention.
- **Commitments:** reservations and savings plans reduce steady-state cost but lock in a baseline.

### Controls

| Control | Purpose | Limit |
|---|---|---|
| Tags (owner, env, cost centre, data class) | Allocation and chargeback | Not inherited by resources from the resource group |
| Budgets and alerts | Early warning | Alerts only; do not stop spending by themselves |
| Cost analysis and exports | Attribution and trend | Needs correct scope and tags |
| Quotas | Hard capacity ceiling | Per service and region; not a spend cap |
| Azure Policy | Enforce SKUs, regions, required tags | Needs care to avoid blocking legitimate work |
| Lifecycle policies | Expire or tier storage | Only for supported services |

Right-size and remove idle resources before buying commitments. Review the top meters every period. Do not quote prices or savings percentages; use the pricing pages for the region.

## Quota and capacity

Quotas limit vCPUs, instances, storage, throughput and other quantities per subscription and region. Check them before designing to a documented maximum. Request increases early, because approval can take time, and keep headroom for burst and failover.

## Availability zones

- A zone is a logical grouping of one or more physically separate datacenters in a region.
- **Zone-redundant** resources are spread and replicated by the service. **Zonal** resources sit in one zone you choose, and you own replication and failover.
- Logical zone numbers map differently per subscription; compare mappings before assuming two subscriptions share a physical zone.
- Support depends on region, service and SKU. Verify the service reliability guide.
- Zones do not cover a region-wide outage. Pair with geo-replication, backup and a recovery objective.

## Incident and rollback plan

1. **Detect:** alert with severity and owner.
2. **Triage:** name the subscription, service, region, environment, start time and user impact.
3. **Mitigate:** fail over, scale, disable a feature, or shift traffic. Prefer reversible action.
4. **Communicate:** status, impact, next update.
5. **Recover:** restore or redeploy to a known-good state and verify with a real request.
6. **Rollback:** choose a mechanism in advance.

| Mechanism | Use when | Data caution |
|---|---|---|
| Redeploy previous ARM/Bicep deployment | Infrastructure change caused the incident | Parameters may point to changed resources |
| App Service slot swap | App or config regression | Sticky settings and schema compatibility |
| Container Apps revision | Container regression | Traffic split must be adjusted back |
| IaC revert (Terraform) | Change is tracked in state | Plan the revert; state may have drifted |
| Database restore | Data corruption or bad migration | Restore creates a new database; cutover loses writes after the restore point |
| Resource lock removal | Automation blocked by a lock | Locks block deletes intentionally; confirm before removing |

Define the data-loss boundary for the rollback. An app rollback that cannot read the new schema is not a rollback; make migrations backward compatible.

## Sources

Opened 2026-12-08.

- Microsoft, *Overview of Billing - Microsoft Cost Management* https://learn.microsoft.com/en-us/azure/cost-management-billing/cost-management-billing-overview
- Microsoft, *What Are Azure Availability Zones?* https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview
- Microsoft, *What is Azure Resource Manager?* - deployment scopes and locks https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/overview
- Microsoft, *Azure Monitor overview* - autoscale https://learn.microsoft.com/en-us/azure/azure-monitor/overview
