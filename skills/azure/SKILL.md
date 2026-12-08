---
name: azure
description: "Establish the Azure subscription, resource group, region and Microsoft Entra boundary before selecting a service, then route to azure-compute, azure-data or azure-operations and the cross-domain skills that own the rest. Use for broad Azure reviews, subscription or landing-zone questions, service selection, availability-zone and managed-identity boundaries, and deciding which child or adjacent skill applies. Discovery is read-only; the user makes and applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: azure
  category: infrastructure-devops
  kind: framework
---

# Azure

## Purpose and activation

Outcome: a named Azure scope (tenant, management group, subscription, resource group, region) whose service inventory, identity boundary, network posture and cost owner are recorded, with one owning child selected from evidence.

This is the family entry point. It owns the reasoning that spans its children: the subscription and resource-group model, region and availability-zone choice, the Microsoft Entra ID boundary, service-category selection, and routing to `azure-compute`, `azure-data`, `azure-operations` or a cross-domain skill. It does not re-teach their procedures.

Activate when:

- A request is broad, multi-service or not yet classified: "review our Azure setup", "which subscription should this go in", "is this the right Azure service".
- The subscription, resource group, tenant or region must be established before any design or change.
- A task spans compute, data and operations and must be split before work starts.
- You must decide whether a concern belongs to an Azure child, to `cloud*`, `kubernetes*`, `terraform*` or `security*`.

## When not to use

- **The runtime, scaling or hosting choice is the task.** Use `azure-compute`.
- **A storage, database, cache or data-identity decision is the task.** Use `azure-data`.
- **RBAC, monitoring, cost controls, zones or incident response is the task.** Use `azure-operations`.
- **The question is provider-neutral cloud method.** Use `cloud`, `cloud-architecture`, `cloud-security`, `cloud-reliability` or `cloud-cost`.
- **The change is expressed as Bicep, Terraform or another IaC language and needs plan review.** Use `terraform*` for the Terraform surface and `devops-infrastructure` for the vendor-neutral review.
- **The target is an AKS cluster, its workloads, network policy or releases.** Use `kubernetes*`; cluster provisioning stays with Azure compute and `terraform*`.
- **The task is an identity protocol, an application framework or a database engine migration.** Use `authentication*`, the owning application skill or `database*`.
- **The request is to change a subscription, RBAC, network, resource or quota now.** Discovery is read-only; the user performs the change.

## Project discovery

Azure service names, SKUs, regions and quotas change continuously, so there is no single version anchor. Azure CLI is the one versioned client: the current documented release is 2.94.1 (2026-12-08). Record the installed `az version` rather than assuming it.

| Area | What to establish |
|---|---|
| Tenant | Microsoft Entra tenant ID, the domain, and whether the user is a guest from another tenant. Every Azure subscription trusts exactly one tenant. |
| Hierarchy | Management group path, subscription ID and name, resource groups in scope. Inheritance flows management group -> subscription -> resource group -> resource. |
| Region and zones | Primary and secondary regions, regions that support availability zones for the chosen service and SKU, data-residency constraints, and the subscription's logical-to-physical zone mapping. |
| Services in use | Compute, data, network, identity, integration and observability resources, their SKUs and whether they are GA, preview or deprecated. |
| Identity | Workforce SSO, user-assigned and system-assigned managed identities, service principals, federated credentials, long-lived secrets and the break-glass path. |
| Network | Virtual networks, subnets, private endpoints, DNS, ingress, egress and hybrid links in scope. |
| Cost and quota | Billing scope, tags, top meters, budget owner, and usage against subscription and region quotas. |
| Acceptance | The measurable outcome, the change owner, the change window and what must be true to call the task complete. |

Do not infer the subscription, region or environment from a resource name. If `az account show` cannot be run, record the gap and treat configuration statements as claims to verify.

## Workflow

1. **Freeze the scope.** Record tenant, subscription, resource group and region. Run `az account show` and confirm the active subscription; a familiar name is not proof.
2. **Walk the hierarchy.** Note the management group path and any policy or RBAC inherited from above. Inherited guardrails explain many "unexpected" behaviours.
3. **Draw the Entra boundary.** Separate human identities, workload identities and break-glass access. Decide which are in scope for the change and which must not be touched.
4. **Inventory the services.** List resources by type and SKU. Mark preview or retired services explicitly, and flag anything whose lifecycle is ending.
5. **Classify the request.** Compute, data, operations, or genuinely family-level. Split a request that spans several concerns before starting.
6. **Bound the blast radius.** Name the subscription, region, environment and data classification the change may affect; confirm whether production, shared services or customer data are in scope.
7. **Apply the family baseline once.** Check managed identity, private-by-default networking, encryption, tagging, backup and retention, logging and quota headroom; record exceptions.
8. **Select the owning skill.** Use the table below; load one child for execution and add another only when evidence crosses the boundary.
9. **Hand off with evidence.** Return the discovered model, the decision, the selected skill, risks, unverified items and the next owner.

### Service categories and owners

| Category | Azure examples | Family question | Deeper owner |
|---|---|---|---|
| Compute | VMs, App Service, Container Apps, AKS, Functions | What runtime isolation, scaling and ops burden does the workload need? | `azure-compute` |
| Data | Storage accounts, Azure SQL, PostgreSQL flexible server, Cosmos DB, Redis | What consistency, durability, recovery and engine lock-in are acceptable? | `azure-data` |
| Operations | RBAC, managed identity, Azure Monitor, Log Analytics, Cost Management, zones | Who can act, what is observed, what does it cost, how does it fail? | `azure-operations` |
| Network | Virtual networks, private endpoints, DNS, load balancing | Which paths are public, private or inspected, and where is egress? | `azure-operations`, `networking` |
| Platform | AKS and its workloads | Who owns the cluster and its objects? | `kubernetes*` |
| Delivery | Bicep, Terraform, pipelines | How is the change reviewed and applied? | `terraform*`, `devops*` |

## Regions, zones and the subscription model

- A subscription is a billing and quota boundary; a resource group is a lifecycle container. Deleting a resource group deletes every resource in it, so group by shared lifecycle, not by convenience.
- Resources in a resource group may live in different regions than the group itself; the group's region only stores metadata and routes control-plane calls. Same-region placement reduces failure coupling.
- Availability zones are logical in a subscription: logical zone 1 in one subscription may map to a different physical zone than in another. Compare mappings before assuming "zone 1" is one failure domain across subscriptions.
- Zone-redundant and zonal are different designs. Zone redundancy is provided by the service; zonal isolation leaves replication, routing and failover to you.
- Not every region or SKU supports zones. Verify per service and region; do not assume three zones everywhere.
- Availability zones do not protect against a full-region outage. Pair them with geo-redundancy, backup and a documented recovery objective.

### Selecting a child or cross-domain skill

| Task | Load |
|---|---|
| Choose or operate VMs, App Service, Container Apps, AKS or Functions; scaling, networking, managed identity, cost trade-offs | `azure-compute` |
| Choose or secure storage, SQL, PostgreSQL, Cosmos DB or Redis; redundancy, encryption, backups, consistency | `azure-data` |
| Design RBAC and managed identity, monitoring and logging, cost controls, zone strategy, incident and rollback | `azure-operations` |
| Provider-neutral architecture, security, reliability or cost method | `cloud-architecture`, `cloud-security`, `cloud-reliability`, `cloud-cost` |
| Cluster and workload operation | `kubernetes*` |
| Infrastructure as code, state and plan review | `terraform*`, `devops-infrastructure` |
| Threat framing, secrets, authorization protocol | `security*`, `authentication*` |

## Correctness, security and operations

**Correctness**

- Discovery precedes advice. The subscription, region, SKU and quota position change the answer more than a generic best practice does.
- Distinguish control plane from data plane. `az` commands and RBAC usually govern the control plane; blob, SQL and cache data access can have separate roles and endpoints.
- Resource Manager serialises conflicting writes: a concurrent update returns 409 rather than silently merging. Read the current state before retrying.
- Policy and RBAC are inherited. A failure at resource-group scope is often caused by an assignment higher in the tree.

**Security**

- Read-only by default; the user changes subscriptions, RBAC, networks and resources.
- Prefer user-assigned managed identities over stored secrets, and federated credentials over exported passwords. Managed identity removes credential handling, but you must still grant the identity the least privilege it needs.
- Keep human, workload and break-glass identities separate. Never print tokens, connection strings or key material.
- Private by default: public storage, public database endpoints, unrestricted management ports and open ingress are findings, not deferred options.
- The tenant is the outermost trust boundary. Cross-tenant guest access, B2B collaboration and multi-tenant service principals need explicit review.

**Operations and cost**

- Tag for owner, environment, cost centre and data classification; unlabelled resources have no accountable owner.
- Azure cost is a design property: idle minimums, egress, cross-zone replication, storage tiers and commitments are decided in architecture. Do not quote prices; route billing analysis to `cloud-cost`.
- Keep an inventory and a change record. Console changes that bypass review are drift.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong subscription | A resource appears in an unexpected subscription or tenant | Stop; run `az account show`; identify the owner; plan a controlled move rather than duplicating blindly |
| Wrong region or zone | Latency, data-residency breach, or a design that claims multi-zone but is zonal | Verify region and zone support per service and SKU; re-place or document the single-zone risk |
| Assumed inheritance | A policy or role is expected but not effective | Walk the management group path; check deny assignments and policy exemptions |
| Identity confusion | A workload uses a human account or a long-lived secret | Move to a managed identity or federation, grant least privilege, rotate and remove the old credential |
| Public exposure | Storage, database or admin endpoint is internet-reachable | Treat as a security finding; stop, narrow access, involve `security*` |
| Quota exhaustion | Deployment or scaling fails at a subscription or region limit | Check usage and adjustable limits; request an increase through the owner; design headroom |
| Cost surprise | Egress, idle SKUs, cross-zone traffic or forgotten resources dominate the bill | Trace the cost driver; route analysis to `cloud-cost` and controls to `azure-operations` |
| Unverified claim | "The query showed..." with no subscription, query or date | Withdraw it; state what was inspected, by whom and when, or mark it unverified |

When blocked, report the missing access, subscription, region or owner decision; do not fill the gap with a plausible number.

## Verification and completion criteria

Read-only checks, run only with permission:

- `az account show` and `az account list` - the active tenant and subscription.
- `az account management-group list` - the hierarchy in scope.
- `az group list` and `az resource list --resource-group <name>` - the inventory and regions.
- `az account list-locations --query "[?availabilityZoneMappings]"` - the subscription's zone mapping.
- `az role assignment list --scope <resource-id>` - inherited and direct role assignments.

Complete when:

1. Tenant, management group path, subscription, resource group and region are stated or explicitly unknown.
2. The service inventory and the GA/preview/deprecated status of each service are recorded.
3. The Entra boundary (human, workload, break-glass) is named and no secret was read.
4. One child or cross-domain skill is selected with evidence, or the multi-skill sequence is justified.
5. Compute, data, network, identity, quota and cost baselines have evidence or are listed as unverified.
6. No resource, RBAC, network or subscription change was performed, and the next action has an owner.

## Related first-party skills

- Children: `azure-compute`, `azure-data`, `azure-operations` - select by the table above; do not load all three.
- `cloud`, `cloud-architecture`, `cloud-security`, `cloud-reliability`, `cloud-cost` - provider-neutral cloud method and the cross-provider baseline.
- `kubernetes` and its children - AKS cluster and workload operation once the cluster exists.
- `terraform`, `devops-infrastructure` - infrastructure as code, state and plan review.
- `networking` - DNS, TLS and routing outside the Azure resource model.
- `security`, `security-secrets`, `security-auditing` - threat framing, secret handling and control evidence.
- `authentication`, `authentication-authorization` - identity protocol and authorization design.
- `observability`, `reliability`, `reliability-incident-response`, `reliability-rollback` - telemetry, SLOs, incident command and reversal.

Load only the skill that owns the next layer. If a related skill is unavailable, apply this skill's method, record the gap and do not invent its procedure.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to Azure work. The first-party fallback is this skill and its references. No third-party skill, policy, template or script is bundled; any external Azure artifact is an unpinned dependency that must be reviewed, license-checked and version-pinned before use.

## Sources

Opened 2026-12-08 unless stated otherwise. Page banners and region lists change; re-check in the target subscription.

- Microsoft, *What is Azure Resource Manager?* - management scope levels, resource groups, concurrent operations. https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/overview
- Microsoft, *Organize your resources with management groups* - hierarchy, inheritance, root group, limits. https://learn.microsoft.com/en-us/azure/governance/management-groups/overview
- Microsoft, *What is Microsoft Entra?* - the identity product family and tenant model. https://learn.microsoft.com/en-us/entra/fundamentals/whatis
- Microsoft, *Managed identities for Azure resources* - system-assigned versus user-assigned, lifecycle and federation. https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview
- Microsoft, *What Are Azure Availability Zones?* - zone-redundant versus zonal, logical-to-physical mapping. https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview
- Microsoft, *Choose an Azure Compute Service* - hosting models and service comparison. https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree
- Microsoft, *What is the Azure CLI?* - current documented version 2.94.1. https://learn.microsoft.com/en-us/cli/azure/what-is-azure-cli

## Reference map

| File | Load when |
|---|---|
| [Service selection](references/service-selection.md) | You must classify a workload, choose among the Azure children, or decide whether a cross-domain skill owns the task. |
| [Regions and identity](references/regions-and-identity.md) | You need the subscription hierarchy, zone-mapping rules, Entra boundary or managed-identity model. |
| [Failure modes](references/failure-modes.md) | A subscription, region, inheritance, identity, quota or exposure failure is in front of you. |
| [Sources](references/sources.md) | You need the dated source register and the rule for re-checking a version-specific claim. |
