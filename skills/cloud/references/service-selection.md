# Service selection

Service selection starts from the workload contract, not from a provider product list. Name the runtime, data access pattern, traffic path and identity before comparing tiers.

## When to load this reference

Load when classifying a cloud service, choosing between managed and self-hosted, deciding whether a workload belongs in cloud, or checking that a baseline control has an owner. This is the family-level category model; concrete compute/storage/network selection and placement tables live in `cloud-architecture/references/compute-storage.md` and `network-identity.md`.

## Category model

| Category | Selection question | Typical managed form | Typical self-hosted form |
|---|---|---|---|
| Compute | What isolation, runtime and patching model does the workload need? | VMs, managed containers, serverless functions, batch | Hypervisor or bare metal, Kubernetes, unmanaged runtime |
| Storage | What access pattern, durability and retrieval time? | Object, block, file, archive, backup | SAN, NAS, local disk, tape |
| Database | What consistency, scale, query model and engine lock-in? | Managed relational, key-value, document, cache, warehouse | Self-installed engine on a VM or host |
| Network | Which paths are public, private or inspected? | VPC/VNet, load balancer, DNS, CDN, private endpoint | Router, firewall, load balancer, DNS |
| Identity | Who or what is the principal, and how long does its credential live? | Workforce SSO, workload identity, role assumption | Directory, certificate authority, static service account |
| Integration | Is the contract synchronous, at-least-once or event-driven? | Queue, topic, event bus, API gateway | Broker or gateway on owned hosts |
| Operations | Where does evidence go and who can read it? | Logging, metrics, traces, audit, alerting | Self-operated telemetry stack |

## Selection rules

1. **Start from the contract.** Request rate, latency, consistency, data volume, retention, availability and recovery objectives decide more than a product comparison.
2. **Prefer the smallest managed surface that meets the contract.** A managed runtime is not automatically better, but it removes patching and host operations you must otherwise staff.
3. **Check tier limits before committing.** Connection limits, throughput, storage ceilings and feature gates differ by tier and region.
4. **Check quota before design.** A service that cannot be provisioned at the required scale in the chosen region is not an option.
5. **Check the exit.** Data format, API compatibility and egress cost determine whether a later move is possible.
6. **Do not select a service whose failure or billing model you cannot describe.** If the provider documentation does not answer the question, the design is not ready.

## Managed versus self-hosted

| Signal | Managed | Self-hosted |
|---|---|---|
| No engine specialist on the team | Yes | No |
| Provider patch cadence fits the support window | Yes | Only if you can test and schedule upgrades |
| A specific extension, kernel or version is mandatory | No | Yes |
| Hard multi-cloud portability | Weak unless the API is portable | Stronger, at the cost of operations |
| Steady high utilization of owned hardware | Usually no | Yes |
| A control must be implemented and evidenced directly | Depends on the service's inherited controls | Yes |
| Specialized hardware or co-location latency | No | Yes |

Write the deciding constraint in one sentence. "Managed because it is easier" is not a decision; "managed because the team has no database on-call and the provider's RPO meets the requirement" is.

## Baseline controls

- **Identity:** workload identity or federation, no long-lived keys in code or images, separate human and machine principals, time-boxed break-glass.
- **Network:** private by default, explicit ingress, known egress, private endpoints for data services where supported, DNS ownership stated.
- **Encryption:** at rest and in transit, key ownership and rotation boundary named; provider-managed keys are a choice, not a default answer.
- **Data:** classification, retention, backup, restore test and deletion path.
- **Observability:** audit logs to a protected destination, metrics and alerts with an owner, retention matched to incident and compliance needs.
- **Ownership:** tags or labels for owner, environment, cost and data class; a named on-call for every managed service.
- **Quota:** current usage, adjustable limits and headroom for failover and growth.

## When cloud is the wrong choice

| Signal | Why cloud struggles | Alternative |
|---|---|---|
| Predictable, sustained high utilization of owned hardware | Continuous on-demand pricing can exceed owned capacity | Colocation or owned capacity, with cloud for burst |
| Hard residency, sovereignty or air-gap | Provider regions and control planes may not satisfy the rule | Private cloud, sovereign provider or on-premises |
| Sub-millisecond latency to local devices or machinery | Network distance cannot be removed | Edge or on-premises compute |
| Specialized hardware with no cloud equivalent | No compatible instance or qualification | Owned hardware |
| Egress-dominated data movement | Repeated transfer cost and latency | Keep data and compute co-located |
| Tiny fixed workload with heavy governance | Overhead exceeds the value | A managed host or existing platform |

Cloud can still be right for the burst, the DR site or the analytics copy. State the split rather than arguing for one environment everywhere.

## Portability and lock-in

- Separate **data portability** (export format, volume, egress cost) from **API portability** (does the application call a proprietary interface).
- Prefer open formats and standard protocols where the workload's requirements allow it.
- Abstraction layers add a translation surface and can hide provider-specific failure behavior. Price the abstraction before adopting it.
- Multi-cloud is a requirement, not a default. It doubles identity, network, observability and operational surfaces; adopt it only for a named driver.

## Failure points

- Selecting a service before stating the workload contract.
- Comparing list prices without the egress, minimum-capacity and operations model.
- Assuming a feature or tier exists in every region.
- Choosing self-hosted for control without staffing the upgrade and backup work.
- Choosing managed and then treating backup, access and encryption as the provider's job.

## Sources

- AWS, Well-Architected Framework: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- AWS, Shared Responsibility Model: https://aws.amazon.com/compliance/shared-responsibility-model/ — accessed 2026-12-08.
- AWS, What is Service Quotas: https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html — accessed 2026-12-08.
- Microsoft, Shared responsibility in the cloud: https://learn.microsoft.com/en-us/azure/security/fundamentals/shared-responsibility — accessed 2026-12-08.
- Microsoft, Azure Well-Architected Framework: https://learn.microsoft.com/en-us/azure/well-architected/what-is-well-architected-framework — accessed 2026-12-08.
- Google Cloud, Well-Architected Framework: https://cloud.google.com/architecture/framework — accessed 2026-12-08.
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones — accessed 2026-12-08.
