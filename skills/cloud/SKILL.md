---
name: cloud
description: "Select and operate cloud infrastructure as a family entry point: provider, account, organization and region model, shared responsibility, service categories, compute/storage/network/identity baseline, managed versus self-hosted trade-offs, and when cloud is the wrong choice. Use for a broad or unclassified cloud task, an account or provider decision, or to route work to cloud-architecture, cloud-security, cloud-reliability or cloud-cost. Read-only; the user changes and applies."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cloud
  category: infrastructure-devops
  kind: domain
---

# Cloud

## Purpose and activation

Outcome: a cloud decision whose provider, account or project, organization hierarchy, region, service tier, quota position, identity model and shared-responsibility split are known; whose failure and cost boundaries are named; and whose next step is routed to the capability that owns it.

This is the family entry point. It owns reasoning that spans the four children: provider and account model, shared responsibility, service categories, the compute/storage/network/identity baseline, managed versus self-hosted, when cloud is the wrong choice, and selection among `cloud-architecture`, `cloud-security`, `cloud-reliability` and `cloud-cost`. It does not re-teach their procedures.

Activate when:

- A cloud task is broad, multi-service or not yet classified: "review our cloud setup", "which account should this go in", "is this the right provider".
- You must establish the account, subscription, project, organization, region or availability-zone boundary before any design or change, or assign the shared-responsibility split for a chosen service.
- A managed versus self-hosted decision has no stated constraint, or "cloud is too expensive" needs a structural rather than a billing answer.
- A request mixes architecture, security, reliability and cost concerns and must be split before work starts, including the question of whether the workload belongs in cloud at all.

## When not to use

- **A specific compute, storage, database, network or identity service is being selected, or topology and migration are the task.** Use `cloud-architecture`.
- **IAM policy, tenant isolation, private networking, encryption, key custody, audit or exposure response is the task.** Use `cloud-security`.
- **Failure domains, backups, RTO/RPO, disaster recovery, scaling or quota headroom is the task.** Use `cloud-reliability`.
- **Billing meters, egress, budgets, forecasts, commitments or cost guardrails are the task.** Use `cloud-cost`; general cost discipline is `devops-cost`.
- **The change is expressed as Terraform, OpenTofu, Pulumi, CloudFormation, Bicep or Ansible and needs plan review.** Use `terraform-changes` and `terraform-state` for the Terraform/OpenTofu surface and `devops-infrastructure` for the vendor-neutral review.
- **The target is a Kubernetes cluster, its workloads, network policy or releases.** Use `kubernetes-*`; cluster provisioning stays with `cloud-*` and `terraform-*`.
- **The task is application code, a CI/CD pipeline, a database engine migration, or an identity protocol.** Use the owning application, `devops-*`, `database*`, or `authentication*` skill.
- **Procurement, contract negotiation or a provider commercial decision is the request.** Out of scope; cost is one input, not the decision.
- **The request is to change IAM, networks, encryption, quotas or resources now.** This skill is read-only; the user performs the change.

## Project discovery

Cloud provider APIs, IAM policy languages, quotas, service tiers and billing constructs are continuously changing and have no useful global version anchor. Kubernetes 1.37.3, Helm 4.3.3, Terraform 1.17.3 and OpenTofu 1.13.11 are neighboring anchors only; they do not describe a cloud control plane. Record what the provider and region documentation say for the service and tier in use, and mark preview or beta behavior explicitly.

| Area | What to find |
|---|---|
| Provider and scope | AWS, Azure, Google Cloud, another provider, or a mix; the exact account, subscription or project IDs in scope and the credential or role used to inspect them. |
| Organization model | AWS organization, management account, OUs and SCP/RCP guardrails; Azure Entra tenant, management groups and subscriptions; Google Cloud organization, folders and projects. |
| Region and zones | Primary and secondary regions, zones actually available to the chosen service and tier, data-residency constraints, and whether the service is zonal, regional or global. |
| Service inventory | Compute, storage, database, network, identity, integration and observability services in use; managed versus self-hosted; tier and edition. |
| Shared responsibility | Which controls the provider operates and which the customer must configure, monitor and evidence for each service model. |
| Identity | Workforce SSO, workload identity or service accounts, federated trust, long-lived keys, break-glass path and who owns each. |
| Network | VPC/VNet or VPC network layout, CIDR allocation, public and private subnets, NAT and egress, private endpoints, DNS, load balancers and hybrid links. |
| Quotas and cost | Usage against account and region quotas, adjustable limits, billing account, allocation tags, top meters, egress paths and commitments. |
| Acceptance | The measurable outcome, the decision owner, the change window and what must be true before work is complete. |

Do not infer the account, region or environment from a resource name. If credentials or console access are unavailable, record the gap and treat configuration statements as claims to verify.

## Workflow

1. **Discover the estate.** Identify provider, account or project, organization path, regions, services in use, quotas, identity model and cost ownership. Prefer read-only console, CLI or API reads; never mutate to "check".
2. **Establish the shared-responsibility split.** For each service model, list provider controls, customer controls and inherited controls. Separate "security of" the cloud from "security in" the cloud.
3. **Classify the request.** Decide whether it is architecture, security, reliability, cost, or genuinely family-level. A request that spans several is split before work starts.
4. **Bound the blast radius.** Name the account, subscription, project, region and environment the decision may affect, and confirm whether production, shared services or customer data are in scope.
5. **Apply the baseline once.** Check workload identity, private-by-default networking, encryption, tagging, backup and retention, logging, and quota headroom. Record exceptions rather than silently accepting them.
6. **Decide managed versus self-hosted.** Default to the managed service unless a named constraint (portability, feature gap, residency, cost at scale, latency, licensing) justifies the operational burden. Write the constraint down.
7. **Select the child and cross-domain skills.** Use the table below; load one child for execution and add another only when evidence crosses the boundary. Do not load the whole family.
8. **Hand off with evidence.** Return the discovered model, the decision, the child selected, the risks, the unverified items and the owner of the next action. Do not claim a query, plan, apply or migration ran.

### Service categories

| Category | What it provides | Family-level question | Deeper owner |
|---|---|---|---|
| Compute | Virtual machines, managed containers, serverless functions, batch | What runtime isolation does the workload need, and who patches the OS? | `cloud-architecture` |
| Storage | Block, file, object, archive, backup | What access pattern, durability and retrieval time does the data need? | `cloud-architecture` |
| Database | Relational, key-value, document, cache, warehouse | What consistency, scale and engine lock-in are acceptable? | `cloud-architecture`, `database*` |
| Network | VPC/VNet, subnets, routes, NAT, load balancing, DNS, CDN, private connectivity | Which paths are public, private or inspected, and where is egress? | `cloud-architecture`, `networking` (planned) |
| Identity | Workforce SSO, workload identity, roles, secrets | Who or what is the principal, and how long does its credential live? | `cloud-architecture`, `cloud-security`, `authentication*` |
| Integration | Queues, topics, event buses, API gateways | Is the contract synchronous, at-least-once or event-driven? | `cloud-architecture` |

### Shared responsibility by service model

| Layer | IaaS (for example a VM) | PaaS (for example a managed database or app platform) | SaaS |
|---|---|---|---|
| Physical facilities, hosts, network | Provider | Provider | Provider |
| Hypervisor and platform runtime | Provider | Provider | Provider |
| Guest OS and patching | Customer | Provider (verify the boundary) | Provider |
| Application and its configuration | Customer | Customer | Shared; configuration and access remain customer |
| Data classification, encryption choices, retention | Customer | Customer | Customer |
| Identities, accounts and access policy | Customer | Customer | Customer |
| Network exposure and application-level controls | Customer | Shared; customer configures the service's network controls | Provider baseline; customer configures access |

The split follows the service, not only the model label. A managed database may patch the engine but still leave parameter groups, public access, encryption keys, backup retention and IAM to the customer. Read the service's own documentation before asserting a boundary.

### Managed versus self-hosted

| Criterion | Favors managed | Favors self-hosted |
|---|---|---|
| Team and on-call | Small team, no engine specialist, 24x7 coverage is not staffed | Team already operates the engine and wants control |
| Patching and upgrades | Provider cadence is acceptable and version windows are documented | A specific version, extension or kernel is required |
| Portability | Provider-specific API is acceptable | Exit cost or multi-cloud is a hard requirement |
| Cost at scale | Variable or modest load, fixed minimum is affordable | Steady high utilization where owned capacity is materially cheaper |
| Compliance | Provider's inherited controls and certifications satisfy the requirement | A control must be implemented and evidenced directly |
| Performance | Standard tiers meet latency and throughput | Specialized hardware, tuning or co-location is needed |
| Failure isolation | Provider's multi-zone and backup model meets RTO/RPO | A custom replication or arbitration model is required |

A managed service is not automatically more reliable, secure or cheaper. It shifts work; it does not remove ownership of configuration, identity, data or recovery.

### When cloud is the wrong choice

Cloud is a poor default when a workload has predictable, sustained high utilization of hardware the organization already owns; when a hard residency, sovereignty or air-gap rule forbids the provider; when latency to local devices or specialized hardware cannot be met; when egress or data movement dominates the economics; or when a tiny fixed workload costs more in cloud operations and governance than it returns. Hybrid and on-premises are legitimate outcomes, not failures. Do not argue cost from list prices or benchmark numbers: name the driver, the constraint and the evidence the owner would need.

### Selecting the child capability

| Task | Load |
|---|---|
| Choose compute, storage, database, network or identity services; design topology, account/region/AZ placement, migration or interoperability | `cloud-architecture` |
| Design IAM and least privilege, tenant isolation, private networking, encryption, key and secret boundaries, audit or exposure response | `cloud-security` |
| Set failure domains, zones and regions, backup and restore, RTO/RPO, disaster recovery, scaling, quotas and capacity headroom | `cloud-reliability` |
| Model billing meters, quotas, budgets, forecasts, egress, storage lifecycle, commitments and cost guardrails | `cloud-cost` |
| Review or express the change as infrastructure as code | `terraform*`, `devops-infrastructure` |
| Operate a cluster or its workloads | `kubernetes*` |
| Diagnose a host, network path or database engine | `linux*`, `networking` (planned), `database*` |

## Correctness, security, performance, operations and cost

**Correctness**

- Discovery precedes advice. The account, region, service tier and quota position change the answer more than a generic best practice does.
- Distinguish zonal, regional and global resources. A multi-zone design is not multi-region, and a global control plane does not make the data plane global.
- Availability-zone support varies by region, service and tier. Verify it; do not assume three zones or identical features in every region.
- Azure logical zone numbers can map to different physical zones per subscription. Compare zone mappings before treating "zone 1" as the same failure domain across subscriptions.

**Security**

- Read-only by default. The user changes IAM, networks, encryption, quotas, resources and applies infrastructure.
- Know the shared-responsibility split before claiming a control is inherited. "The provider encrypts it" is not an answer about key ownership, access or retention.
- Keep human identity, workload identity and break-glass access separate. Prefer short-lived federated credentials over long-lived keys.
- Private by default: public ingress, public storage, public database endpoints and unrestricted administrative ports are findings, not options to defer silently.
- Never print credentials, account secrets or sensitive resource identifiers in a report.

**Performance**

- Region and zone placement set the latency floor; cross-zone and cross-region traffic add latency and usually cost.
- Managed-service tiers have different throughput, connection and storage limits. A tier that meets the functional requirement may still fail the performance requirement.
- Quotas are performance and availability limits. A design that cannot scale past a quota is a capacity finding owned with `cloud-reliability`; state what must be measured after the change and over what window.

**Operations**

- Prefer one account, subscription or project per environment or blast-radius boundary, with central guardrails and delegated administration.
- Tag or label for owner, environment, cost and data classification; unlabelled resources have no accountable owner.
- Keep an inventory and a change record. Console changes that bypass review are drift; treat them deliberately.

**Cost**

- Cloud cost is a design property: egress paths, idle minimums, storage lifecycle, cross-zone replication and commitment coverage are decided in architecture.
- Do not quote prices, discounts or savings. Route billing analysis to `cloud-cost` and general cost reasoning to `devops-cost`.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong account or region | A resource appears in an unexpected account, region or environment | Stop; identify the owning account and region; plan a controlled move rather than duplicating blindly. |
| Assumed shared responsibility | A control is believed inherited but the service leaves it to the customer | Read the service documentation, assign the control to an owner and add evidence. |
| Zone or region assumption | A design claims multi-AZ but the service or tier is zonal | Verify support per region and tier; change placement or accept and document the single-zone risk. |
| Quota exhaustion | Scaling or deployment fails at a provider limit | Check usage and adjustable limits; request an increase through the owner; design headroom. |
| Public exposure | Storage, database or administrative endpoint is internet-reachable | Treat as a security finding; stop, narrow access, and involve `cloud-security`. |
| Static credentials | Long-lived keys in code, CI, images or configuration | Replace with workload identity or federation; rotate and remove the old credential. |
| Cost surprise | Egress, NAT, cross-zone traffic or idle minimums dominate the bill | Trace the traffic and fixed-cost path; route analysis to `cloud-cost`. |
| Unverified claim | "The query showed…" with no query, account or date | Withdraw the claim; state what was inspected, by whom and when, or mark it unverified. |

When blocked, report the missing access, account, region or owner decision; do not fill the gap with a plausible-looking number.

## Verification and completion criteria

Verification is read-only evidence: console or API output, exported configuration, provider documentation, quota pages and billing exports. Record the account or project, region, service, date and who performed the check. Never present an unrun query as passed.

Complete when:

1. Provider, account or project, organization path, region and environment are stated, with the service inventory and service models known.
2. The shared-responsibility split is named for the services in scope, and compute, storage, network, identity, quota and cost baselines have evidence or are listed as unverified.
3. The managed versus self-hosted decision has a named constraint and an owner, and the request is routed to exactly the child or cross-domain skills it needs.
4. Security findings such as public exposure, static credentials or missing encryption are surfaced, not deferred silently.
5. No IAM, network, encryption, quota or resource change was performed, and the next action has an owner.
6. Remaining risk, assumptions and the evidence still needed are written down.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `cloud-architecture`: service selection, topology, placement, migration and interoperability. Load for the design itself.
- `cloud-security`: IAM, tenancy, private networking, encryption, audit and response. Load for the control design.
- `cloud-reliability`: failure domains, backup and disaster recovery, scaling and quotas. Load for resilience.
- `cloud-cost`: provider billing units, budgets, egress and commitments. Load for the bill.
- `devops-infrastructure`, `terraform`, `terraform-state`, `terraform-changes`, `terraform-modules`: reviewable infrastructure change, plan safety and the IaC model behind it; `devops`, `devops-environments`: delivery model and account boundaries.
- `kubernetes` and its children: cluster and workload operation once the cloud control plane exists.
- `linux`, `linux-networking`, `linux-security`, `database`, `database-migrations`: host, network path and engine evidence when a cloud workload is suspect.
- `security`, `security-auditing`, `security-secrets`: threat framing, control evidence and secret handling; `reliability`, `reliability-incident-response`, `reliability-rollback`: SLOs, incident command and reversal.
- `observability`, `observability-logging`, `observability-metrics`: telemetry pipeline and retention; `authentication`, `authentication-authorization`, `authentication-oauth-oidc`: identity protocol design.
- `networking` (planned), `reverse-proxy` (planned): deeper network and edge design when available.

## External recommendations

None. Cloud decisions depend on the provider, account hierarchy, region, service tier, contract and data classification, so a generic external skill or template cannot carry the necessary context. The first-party fallback is this skill and its references. No third-party skills, modules, policies, manifests or scripts are bundled. Any provider template is an unpinned dependency: review its source, license, scope and version before use.

## Sources

- AWS, Global infrastructure — Regions and Availability Zones: https://docs.aws.amazon.com/whitepapers/latest/aws-overview/global-infrastructure.html — accessed 2026-12-08.
- AWS, Shared Responsibility Model: https://aws.amazon.com/compliance/shared-responsibility-model/ — accessed 2026-12-08.
- AWS, Organizations terminology and concepts (accounts, OUs, SCPs, RCPs): https://docs.aws.amazon.com/organizations/latest/userguide/orgs_getting-started_concepts.html — accessed 2026-12-08.
- AWS, Well-Architected Framework, last updated 2026-11-16: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- Microsoft, Shared responsibility in the cloud: https://learn.microsoft.com/en-us/azure/security/fundamentals/shared-responsibility — accessed 2026-12-08.
- Microsoft, What are Azure Availability Zones (including per-subscription logical zone mapping): https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview — accessed 2026-12-08.
- Microsoft, Organize your resources with management groups: https://learn.microsoft.com/en-us/azure/governance/management-groups/overview — accessed 2026-12-08.
- Microsoft, Azure Well-Architected Framework: https://learn.microsoft.com/en-us/azure/well-architected/what-is-well-architected-framework — accessed 2026-12-08.
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones — accessed 2026-12-08.
- Google Cloud, Resource hierarchy: https://cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy — accessed 2026-12-08.
- Google Cloud, Well-Architected Framework: https://cloud.google.com/architecture/framework — accessed 2026-12-08.

Provider APIs, quotas, tiers and defaults change continuously. These pages were opened for this revision; no cloud query, plan, apply or migration was executed.

## Reference map

| File | Load when |
|---|---|
| [Provider and account model](references/provider-and-account-model.md) | You need the account/org/region model, guardrail placement or a provider comparison for structure. |
| [Service selection](references/service-selection.md) | You are classifying a service, comparing managed and self-hosted, or deciding whether cloud fits. |
| [Shared responsibility](references/shared-responsibility.md) | You must assign provider, customer and inherited controls for a service model. |
| [Failure modes](references/failure-modes.md) | An account, region, quota, exposure or ownership failure is in front of you. |
| [Sources](references/sources.md) | You need the source-selection guide, the dated register or the version boundaries. |
