# Failure domains

## When to load this reference

Load when you are mapping what fails together, deciding whether a resource is zonal, zone-redundant, regional or global, checking for shared fate across services, or judging whether a failover path depends on a control plane that may also be down.

## Domain hierarchy

| Domain | What is lost | Typical blast radius | Mitigation family |
|---|---|---|---|
| Process or instance | One replica | Small if traffic drains | Replicas, health checks, graceful termination |
| Rack or host | Several instances | Local | Placement rules, anti-affinity, spread |
| Availability zone | One isolated datacenter group | Partial region | Multi-zone placement, zone-redundant services |
| Region | All zones in a geography | Large | Multi-region strategy, cross-region backup and replication |
| Account or subscription | Identity, quota and billing boundary | All resources in it | Separate recovery account, cross-account backup |
| Control plane | Ability to create or change resources | Change and failover, not necessarily running traffic | Pre-provisioned capacity, data-plane failover |
| Managed dependency | One service, API or third party | Depends on call graph | Timeout, fallback, degradation, multi-provider where justified |
| Data | Correctness, not availability | Potentially total | Point-in-time or immutable backup, restore drill |
| Human process | Correct decision and access | Total during the event | Named owner, runbook, out-of-band access, drill |

## Placement questions

For each resource, answer:

1. Is it zonal, zone-redundant, regional or global in this provider and tier?
2. How many zones does it actually use, and how many instances or replicas per zone?
3. Does the region support the zone model the service needs, and does the tier?
4. If one zone is lost, what capacity remains, and is it enough for peak?
5. Does the resource depend on a regional singleton: a NAT gateway, a load balancer, a DNS zone, a key ring, a log sink or an identity service?
6. Is the resource replicated or backed up to another region or account, and does the copy use a key that survives?

A region name in a configuration is not proof of multi-zone placement, and "managed" is not proof of zone redundancy. Provider service guides state the model per service and often per tier.

## Shared fate traps

| Trap | Why it hides | How to detect |
|---|---|---|
| One database behind two services | Services look independent in the diagram | Trace connection strings and IAM roles |
| One NAT or egress gateway per region | Egress fails for every subnet | Route-table inventory |
| One identity provider or federation | Nothing can authenticate during its outage | Dependency list and break-glass path |
| One DNS zone or registrar | Failover cannot move traffic | DNS and registrar ownership |
| One key ring or key vault | Encrypted data is unreachable | Key-to-resource mapping |
| One log destination | Blind during the event | Log sink topology |
| One CI/CD control plane | Cannot deploy the fix | Deployment dependency |
| One operator with the runbook | Decision bottleneck | On-call and access review |

## Control plane versus data plane

Failover that calls an API to create capacity depends on the control plane that may be degraded in the same event. Prefer, in order:

1. A data-plane traffic switch (health-checked endpoint, global traffic layer, pre-created record).
2. Pre-provisioned capacity that only needs to be promoted or scaled within existing limits.
3. Control-plane creation of capacity, with a measured time and an accepted risk.
4. Manual rebuild from infrastructure as code, as a last resort with a stated RTO.

Provider documentation distinguishes control-plane and data-plane availability; do not assume they fail together or independently.

## Zone identity

Zone names are not stable across accounts or subscriptions in every provider. Azure maps physical zones to logical zone numbers per subscription, so "zone 1" in two subscriptions may be different datacenters. Use the provider's zone-mapping output before claiming that two resources are co-located or separated. AWS and Google Cloud have their own zone-naming behavior; verify per provider.

## Reading a topology diagram critically

- Lines between services do not show synchronous versus asynchronous, or shared infrastructure.
- A load balancer icon may hide a single-zone instance set.
- A "multi-region" label may mean only backups are copied.
- A managed service may be regional but still depend on a global control plane.
- A queue decouples availability but not data loss; check retention and dead-letter behavior.
- Autoscaling arrows hide the boot and warm-up delay.

Redraw the diagram by failure domain, not by service category. If two boxes share a domain, merge them for the purpose of the analysis.

## Verification

- Read the provider's placement output for each resource, not the intended configuration.
- Confirm zone spread and per-zone capacity with a real deployment or the provider's inventory.
- Test one zone loss in a non-production environment or via a controlled simulation; record what stayed up.
- Confirm the recovery account's access, keys and quotas independently of the primary.
- List every regional singleton and its owner.

## Sources

- AWS, *Reliability Pillar — AWS Well-Architected Framework*, living — fault isolation and component failure — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html — accessed 2026-12-08.
- AWS, *Disaster Recovery Options in the Cloud*, living — control-plane versus data-plane failover — https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html — accessed 2026-12-08.
- Microsoft, *What Are Azure Availability Zones?*, updated 2026-12-08 — zone-redundant versus zonal, logical-to-physical mapping — https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview — accessed 2026-12-08.
- Google Cloud, *Disaster recovery planning guide*, living — region and pattern selection — https://cloud.google.com/architecture/dr-scenarios-planning-guide — accessed 2026-12-08.
