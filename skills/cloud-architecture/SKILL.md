---
name: cloud-architecture
description: "Select and place cloud compute, storage, database, network and identity services: topology, account/region/availability-zone placement, managed-service trade-offs, migration strategies and interoperability. Use for a new workload design, a service or tier decision, a multi-region or migration plan, or a review of an existing cloud topology. Read-only; the user provisions and migrates."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cloud
  category: infrastructure-devops
  kind: capability
---

# Cloud architecture

## Purpose and activation

Outcome: a workload placed on named cloud services, in a named account or project, region and zone set, with the network path, identity model, data flow, failure behaviour, quota position and migration or exit path written down. Every choice has a reason, a rejected alternative and a cost owner.

This capability owns compute, storage, database, network and identity **selection**, topology, account/region/availability-zone placement, managed-service trade-offs, migration and interoperability. It does not own IAM policy design, encryption controls, backup and DR execution, billing analysis or infrastructure-as-code mechanics.

Activate when a new workload needs a service and topology design; a service, tier or engine is being chosen; a workload must be placed across accounts, projects, regions or zones; a migration, coexistence or cutover is being planned; portability or lock-in is a stated requirement; or an existing topology needs review for a single point of failure, a hidden public path or a boundary-crossing dependency.

## When not to use

- **The question is whether cloud fits at all, or which child capability applies.** Use `cloud`.
- **IAM least privilege, tenant isolation, private networking controls, encryption, key custody, audit or exposure response.** Use `cloud-security`.
- **Failure domains, backup and restore, RTO/RPO, disaster recovery, scaling or quota headroom as the primary task.** Use `cloud-reliability`; this skill consumes their constraints.
- **Billing meters, budgets, forecasts, commitments or egress cost analysis.** Use `cloud-cost`.
- **Applying the design as Terraform, OpenTofu, Pulumi, CloudFormation, Bicep or Ansible.** Use `terraform-changes` and `terraform-state` for the Terraform/OpenTofu surface, and `devops-infrastructure` for the vendor-neutral review.
- **Kubernetes workload, service, ingress or policy mechanics.** Use `kubernetes-*`; this skill selects the cloud substrate, not in-cluster objects.
- **Application code, API contract, database schema or query tuning.** Use the owning application, `api-design*` or `database*` skill.
- **Provisioning, migrating or changing resources now.** This skill is read-only; the user executes.

## Project discovery

Cloud service catalogs, tiers, regional availability and quotas change continuously. There is no global cloud version anchor; Kubernetes 1.37.3, Helm 4.3.3, Terraform 1.17.3 and OpenTofu 1.13.11 are neighboring anchors only. Record the provider documentation for the exact service, region and tier, and mark preview or beta features.

| Area | What to find |
|---|---|
| Workload contract | Request rate, latency, throughput, data volume and growth, consistency, availability, RPO/RTO, retention, tenancy and data classification. |
| Provider, account and current topology | Provider, account/subscription/project, organization path, environment, landing zone; compute, storage, database, network and identity services with versions and tiers. |
| Network and identity | CIDR plan, public and private subnets, NAT and egress, private endpoints, DNS, load balancers, hybrid links; workforce SSO, workload identity and credential lifetime. |
| Placement, dependencies and operations | Candidate regions and zones, service availability, residency, latency, DR distance; synchronous and asynchronous calls; per-account and per-region quotas; patching, observability, backup, support and on-call. |
| Migration and acceptance | Source environment, discovery evidence, strategy, coexistence, cutover, rollback, transfer volume, one-time cost, measurable review outcome and decision owner. |

If current-state access is unavailable, state that the design is based on supplied configuration and mark current state unverified.

## Workflow

1. **State the contract and discover the estate.** Convert the request into measurable load, latency, consistency, availability, recovery, retention, residency and growth requirements, then identify provider, account or project, region, existing services and constraints. A design without a contract is a preference.
2. **Map the data and traffic path.** Follow a request and a byte of data from user to storage and back; name every hop, trust boundary, egress point and synchronous dependency.
3. **Select services category by category.** Use the tables below, recording the rejected alternative and the constraint that decided it.
4. **Place and size the workload.** Choose account or project, region, zone set and tier. Verify service availability, quota, latency, residency and failure independence before committing.
5. **Choose managed or self-hosted per component and design for failure and change.** Prefer managed unless a named constraint wins; name the failure domain each component tolerates, the degraded behaviour, the recovery path and the exit route; check security, reliability, cost and operability with the owning skills. Do not provision.

### Compute selection

| Option | Choose when | Avoid when | Main trade-off |
|---|---|---|---|
| Virtual machines | Full OS control, licensed or legacy software, specialised kernel or agent | A stateless service fits a managed runtime | You own patching, scaling and host hardening |
| Managed containers | A container image is the unit and the team wants orchestration without owning the control plane | The provider's model conflicts with portability or policy | Less cluster control; provider version cadence |
| Self-managed Kubernetes | A specific distribution, add-on or multi-cloud control plane is required | The team cannot staff cluster operations | Highest operational surface; upgrades and availability are yours |
| Serverless functions | Event-driven, bursty or low-duty-cycle work with short execution | Long-running, stateful or cold-start-sensitive work | Runtime limits, concurrency quotas, less environment control |

### Storage selection

| Option | Choose when | Watch |
|---|---|---|
| Block volume | A filesystem or database needs low-latency attached storage | Zone-bound; snapshot and resize behaviour; IOPS and throughput limits |
| Shared file system | Multiple instances need a common POSIX namespace | Protocol support, mount performance, multi-zone access |
| Object storage | Durable unstructured data, backups, static assets, data lakes | Consistency, request cost, lifecycle transitions, egress |
| Managed backup | Central policy across resources | Coverage gaps, cross-region copies, restore testing |

### Database selection

| Option | Choose when | Watch |
|---|---|---|
| Managed relational | Transactions, joins, mature tooling, clear schema | Connection limits, failover, engine version, extensions |
| Managed key-value or document | Known access patterns at scale, flexible schema | Query limits, consistency, secondary-index cost |
| Managed cache | Low-latency reads, session or rate-limit state | Eviction, persistence, cache-stampede behaviour |
| Data warehouse | Analytical scans over large datasets | Load latency, concurrency, separation from transactional traffic |

Choose the engine after the access pattern and consistency requirement are known. Every additional engine adds an operational and consistency boundary.

### Network topology

| Decision | Default | Alternative when required |
|---|---|---|
| Address plan | Non-overlapping CIDR per environment and region, sized for growth and peering | Overlap only with a deliberate NAT or private-connectivity design |
| Subnet tiers | Public ingress, private application, private data | Flatten only when there is no meaningful boundary to protect |
| Egress | Explicit NAT or egress gateway with a known public IP set | Provider egress service or inspection appliance when policy requires |
| Service access | Private endpoint for data and platform services | Public endpoint with restrictive policy only when private access is unavailable |
| Ingress and DNS | Load balancer or edge with TLS termination at a named point; provider private zones plus deliberate public-zone ownership | Direct public IP or split-horizon DNS only as a documented exception |

### Identity and access model

| Principal | Preferred mechanism | Avoid |
|---|---|---|
| Human workforce | SSO federation, role or group assignment, MFA | Per-user long-lived access keys |
| Workload inside the cloud | Attached workload identity or instance role | Keys in images or configuration |
| External CI/CD | OIDC federation with issuer, audience and subject conditions | Long-lived deploy keys in CI variables |
| Cross-account service | Role assumption or service-account impersonation with narrow trust | One privileged identity shared across environments |

Identity *selection* ends at the principal and credential mechanism. Least-privilege policy, tenant isolation, key custody and audit belong to `cloud-security`.

### Placement: account, region and zone

- **Account or project:** one per environment or blast-radius boundary; shared network, security, logging and identity in dedicated accounts or projects.
- **Region:** satisfy residency and latency first, then service availability, quota, DR distance and cost. A region lacking the required tier is not a candidate.
- **Zone set:** at least two zones for a production component that must survive a zone failure; three where quorum or replication needs it. Verify the service and tier support zones in that region.
- **Multi-region:** only with a stated driver, explicit replication, traffic routing, consistency and a tested failover. Multi-zone is not multi-region.

### Managed-service trade-offs

| Benefit | Cost or risk |
|---|---|
| Provider patches and operates the platform | Less control of version, extension and maintenance window |
| Built-in multi-zone and backup options | The options may not match your RPO/RTO without extra configuration |
| Faster start and lower staffing | Tier limits, quotas and per-request pricing can surprise at scale |
| Inherited compliance controls | Customer data, access, configuration and evidence remain yours |

Write the trade-off as a sentence the owner can accept: "managed because the team has no engine on-call and the tier's RPO meets the requirement; the accepted lock-in is the provider's backup format."

### Migration and interoperability

| Strategy | Use when | Main risk |
|---|---|---|
| Retire | The workload has no remaining business value | Deleting data still needed for legal or recovery reasons |
| Retain | Residency, latency, specialised hardware or a dependency blocks migration | The retained estate becomes unowned and unpatched |
| Rehost | Speed matters and the application is portable as-is | Lifting technical debt and a poor managed-service fit |
| Relocate | A platform-native workload can move to another account, VPC or region | Cutover sequencing and dependency DNS |
| Replatform | A managed service removes real operational burden with limited change | Hidden incompatibility in extensions or behaviour |
| Repurchase or refactor | A SaaS product replaces the app, or a measured driver justifies redesign | Data export and contract exit; cost, schedule and new failure modes |

For a migration, define coexistence, cutover, rollback and data reconciliation before the window. For interoperability, test data export, API compatibility and exit cost before committing to the service.

## Correctness, security, performance, operations and cost

**Correctness**

- Every service choice traces to a requirement; record the rejected alternative and why it lost.
- Verify regional availability and tier support for each selected service, and model consistency and idempotency across queues, caches and replication.
- Keep the CIDR plan non-overlapping and documented; treat quota as a design input, because a service that cannot be provisioned at the required scale is not selected.

**Security**

- Read-only design work. The user changes IAM, networks, encryption and resources.
- Keep trust boundaries explicit — public ingress, application, data, management and third party — and prefer private service access and workload identity over long-lived keys or public data endpoints.
- Keep secrets out of diagrams, examples and configuration snippets. Hand policy, tenancy, encryption and audit to `cloud-security`.

**Performance**

- Region and zone placement set the latency floor; cross-zone and cross-region calls add latency and usually cost.
- Name the synchronous critical path and its p95 budget; match storage and database tiers to measured IOPS, throughput and connection needs.
- State the load test or observation that will validate the design; do not invent benchmark numbers.

**Operations**

- Separate components by lifecycle and team ownership, and name who patches, backs up, scales and pages for each one.
- Keep an architecture decision record with context, decision, alternatives and consequences.
- Prefer reversible change: feature flags, blue/green or canary, expand/contract data changes.

**Cost**

- Cost follows topology: egress, NAT, cross-zone replication, idle minimums, storage lifecycle and support. Route the bill to `cloud-cost`.
- Do not quote prices or savings; state the cost driver and its owner. A design that removes a required control or recovery path is rejected, not optimized.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Contract missing | The design cannot be tested against a requirement | Stop; write measurable requirements with the owner before selecting services. |
| Service unavailable in region | The chosen tier or feature does not exist where the data must live | Re-select service, tier or region; record the constraint. |
| Single-zone production | One zone failure takes the workload down | Add a second zone where supported; verify failover and quota. |
| Multi-zone called multi-region | A regional outage defeats the design | Add a region with replication, routing and tested failover, or state the accepted risk. |
| CIDR overlap | Peering, hybrid or acquisition connectivity fails | Re-plan address space; use NAT or a new range rather than ad-hoc exceptions. |
| Hidden public path | A data or management endpoint is internet-reachable | Treat as a security finding; move to private access and narrow policy. |
| Synchronous chain | Latency or one dependency outage stalls the request | Remove or asynchronize non-critical calls; add timeout, retry and fallback. |
| Migration without rollback | Cutover fails and the old path is already gone | Stop; restore the old path or data, then re-plan the wave with tested rollback. |
| Quota at cutover | Provisioning fails during the migration window | Check quotas and request increases before the window; stage capacity. |

When blocked, report the missing contract, access, region support or owner decision; never fill it with a plausible number.

## Verification and completion criteria

Review evidence is read-only: provider documentation, console or API output, quota pages, architecture diagrams, load estimates and a tabletop failure walkthrough. Record the account or project, region, service, tier, date and reviewer. Do not claim a provisioning, migration or failover test ran.

Complete when:

1. The workload contract is measurable and each service choice traces to it, with a rejected alternative and a deciding constraint.
2. Account or project, region and zone placement are named, with service availability and quota verified or marked unverified, and every trust boundary, egress point and synchronous dependency shown.
3. The failure domain tolerated, degraded behaviour and recovery path are stated per component, with patching, backup, scaling and on-call ownership explicit.
4. Migration or exit strategy, coexistence, cutover and rollback are defined where a move is in scope; security, reliability and cost reviews are routed to the owning skills; no resource was provisioned or migrated.
5. Remaining risk, assumptions and the evidence still needed are written down.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `cloud`, `cloud-security`, `cloud-reliability`, `cloud-cost`: family model and the three sibling controls this design must satisfy.
- `devops-infrastructure`, `terraform`, `terraform-state`, `terraform-changes`, `terraform-modules`: reviewable change and the IaC model; `database`, `database-migrations`: engine and schema detail.
- `kubernetes` and its children, `networking` (planned), `linux-networking`: cluster substrate and deeper routing, DNS or host-path design.
- `observability`, `observability-metrics`, `observability-tracing`: telemetry design; `security`, `security-threat-modeling`, `security-secrets`: threat model, control review and secret handling.
- `reliability`, `reliability-incident-response`, `reliability-rollback`: SLOs and reversal; `authentication`, `authentication-authorization`: identity protocol and authorization; `performance`, `performance-budgets`: latency and throughput validation.

## External recommendations

None. Architecture depends on the provider, account, region, service tier, contract and data classification; a generic external skill or reference architecture cannot carry that context. The first-party fallback is this skill and its references. No third-party skills, modules, charts, policies or templates are bundled. Any provider reference architecture is an unpinned input: verify its date, scope, region and assumptions before adopting it.

## Sources

- AWS, Well-Architected Framework, last updated 2026-11-16: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- AWS, About the migration strategies (the 7 Rs): https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html — accessed 2026-12-08.
- Microsoft, Azure Well-Architected Framework: https://learn.microsoft.com/en-us/azure/well-architected/what-is-well-architected-framework — accessed 2026-12-08.
- Microsoft, Azure Availability Zones overview: https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview — accessed 2026-12-08.
- Microsoft, Migration readiness and discovery, Cloud Adoption Framework: https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/migrate/ — accessed 2026-12-08.
- Google Cloud, Well-Architected Framework: https://cloud.google.com/architecture/framework — accessed 2026-12-08.
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones — accessed 2026-12-08.

Service catalogs, tiers, quotas and regional availability change continuously. These pages were opened for this revision; no design was provisioned, no migration was run and no latency or cost measurement was performed.

## Reference map

| File | Load when |
|---|---|
| [Compute and storage](references/compute-storage.md) | You are choosing a runtime, volume, object tier or database engine. |
| [Network and identity](references/network-identity.md) | You are designing subnets, egress, private access, DNS, load balancing or the principal model. |
| [Migration and selection](references/migration-and-selection.md) | A move, cutover, multi-region decision, portability question or service trade-off is in scope. |
| [Failure modes](references/failure-modes.md) | A placement, dependency, quota, migration or single-point-of-failure problem is in front of you. |
| [Sources](references/sources.md) | You need the source-selection guide, the dated register or the version boundaries. |
