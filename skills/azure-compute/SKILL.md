---
name: azure-compute
description: "Choose and operate the right Azure compute hosting model among App Service, Container Apps, AKS, Functions and virtual machines, then design scaling, virtual-network integration, managed identity, deployment slots and the cost and operational trade-offs of that choice. Use for hosting-model comparisons, scale-limit reviews, cold-start and VNet questions, and compute cost or operations reviews. Discovery is read-only; the user deploys and changes resources."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: azure
  category: infrastructure-devops
  kind: capability
---

# Azure compute

## Purpose and activation

Outcome: a hosting model justified by the workload's runtime, scaling, network and operations needs, with the scaling limits, identity, deployment mechanism and cost drivers named and the operational burden owned.

Activate for:

- "App Service, Container Apps, AKS, Functions or VMs for this workload?"
- A scaling problem: instances not growing, cold starts, scale-to-zero surprises, or a limit hit.
- A networking question for a compute service: VNet integration, private endpoints, ingress or egress.
- A managed-identity or secret question on a compute resource.
- A cost or operations review that compares hosting models.

## When not to use

- **The task is the storage, database, cache or data-plane identity.** Use `azure-data`. This skill consumes a connection contract; it does not design the data tier.
- **The task is RBAC design, monitoring pipelines, budgets, zones or incident response across resources.** Use `azure-operations`.
- **The task is a Kubernetes workload, manifest, policy or release.** Use `kubernetes*`. AKS provisioning is in scope here; the cluster's workloads are not.
- **The task is provider-neutral architecture or cost method.** Use `cloud-architecture` or `cloud-cost`.
- **The task is the container image or application code.** Use `docker*` or the owning language/framework skill.
- **You are asked to deploy, scale, delete or reconfigure without approval.** Stop at a reviewed plan and name the command the user may run.

## Project discovery

Azure compute SKUs and limits change; there is no fixed version anchor. Record the subscription, region, resource group and the installed Azure CLI (`az version`; 2.94.1 was current on 2026-12-08).

| Area | What to establish |
|---|---|
| Scope | Subscription, region, resource group, environment and whether production data is in scope. |
| Workload shape | HTTP API, background job, event-driven function, long-running worker, batch, stateful service or container microservice. |
| Runtime needs | Language stack, container versus code, OS dependency, GPU, custom kernel or licensed engine. |
| Traffic | Request rate, concurrency, duration, burstiness, idle periods and latency budget. |
| State | Stateless, sticky sessions, local disk, shared database or durable workflow. |
| Scaling | Expected minimum and maximum, scale trigger, scale-to-zero tolerance and quota headroom. |
| Network | Public ingress, private ingress, VNet integration for egress, private endpoints, DNS and hybrid connectivity. |
| Identity | Managed identity type, target resources, required roles, secret dependencies and certificate needs. |
| Delivery | Deployment slots, revisions, rolling update, blue/green, rollback mechanism and infrastructure as code. |
| Team | Kubernetes expertise, on-call capacity and appetite for patching the OS. |
| Cost | Fixed versus consumption billing, idle minimum, scale-out ceiling and egress. |
| Acceptance | The load test or metric that proves the choice, and the error budget. |

## Workflow

1. **Establish the workload shape.** Decide whether it is request-serving, event-driven, long-running or batch. The shape rules out more options than any feature table.
2. **Record the constraints.** OS, GPU, custom runtime, state, session affinity, VNet, compliance and team skill. A constraint that forces a model must be written down.
3. **Eliminate by hard requirement.** Remove any model that cannot meet a non-negotiable constraint before comparing cost or convenience.
4. **Compare the survivors on the axes that matter.** Scaling behaviour, cold start, network integration, identity, deployment model, operations burden and cost structure.
5. **Choose the simplest model that fits.** Default to the most managed option that meets the requirement; justify every step toward more control.
6. **Design scaling from evidence.** Name the metric, the minimum and maximum, the scale-to-zero policy and the quota that could block scale-out. Do not copy limits from a sample.
7. **Design the network path.** Decide public or private ingress, VNet integration for egress, private endpoints and DNS. Verify the chosen plan supports them.
8. **Design identity and secrets.** Prefer a user-assigned managed identity with least-privilege role assignments; keep secrets out of app settings where a managed identity or Key Vault reference works.
9. **Design the delivery and rollback.** Slots or revisions, deployment order, health check, observation window and the exact rollback.
10. **Plan validation.** Configuration checks, a staging slot or revision, a load test in a disposable environment, and the metrics that prove the outcome.
11. **Hand off execution.** The user deploys, scales and changes resources. Never claim a deployment or load test ran.
12. **Report.** Return the discovered constraints, the chosen model with the rejected alternatives, scaling and network design, identity, cost drivers, checks run and remaining risk.

### Hosting model selection

| Model | Best for | Scaling | Minimum footprint | Operations burden |
|---|---|---|---|---|
| App Service | Web apps, APIs, mobile back ends, WebJobs; code or container | Built-in autoscale by plan tier | At least one plan instance | Low; platform patches the runtime |
| Container Apps | Containerized APIs, background jobs, event-driven microservices | KEDA rules, HTTP, CPU/memory; most apps can scale to zero | Serverless | Low; Kubernetes abstracted |
| AKS | Teams that need the Kubernetes API, controllers and full orchestration | Pod and cluster autoscaling | Production clusters need multiple nodes | High; cluster upgrades, security, networking |
| Functions | Event-driven code, bindings, durable workflows | Plan-dependent event-driven scaling | Serverless on Flex Consumption | Very low to low |
| Virtual machines | Full OS control, legacy apps, custom kernels, HPC, lift-and-shift | VM Scale Sets | One VM | High; you patch and secure the OS |

All of these are regional application platforms: multi-region designs need external routing such as Traffic Manager or Front Door. None is inherently multi-region.

### Scaling limits to verify, not assume

Documented examples from the compute decision guide (check the current page and your region):

- App Service: 30 instances per Premium v2/v3/v4 plan; 100 per Isolated v2 plan (more on request).
- Functions: plan-dependent, for example up to 1,000 on-demand instances per function group on Flex Consumption, 100 instances per Premium plan on Windows (Linux Premium is 20–100).
- AKS: 5,000 nodes with Standard or Premium tier.
- Container Apps: 1,000 replicas per revision, 15 environments per region.
- VM Scale Sets: 1,000 nodes for platform images, 600 for custom images.

These are orientation only. Quotas are per subscription and region and can differ from the documentation; confirm with the subscription's quota page before designing to a number.

### Functions hosting plans

Flex Consumption is the GA serverless default for new apps; Premium adds pre-warmed instances and VNet integration; Dedicated runs on an App Service plan; Container Apps hosting is container-only on Linux. The Consumption plan is legacy, and the Linux Consumption option is retiring on 30 September 2028, so do not propose it for new work. HTTP-triggered functions are bounded by the front end regardless of the plan's configured timeout.

## Correctness, security, performance and operations

**Correctness**

- Match the billing and scaling model to the traffic shape. A scale-to-zero service is wrong for latency-critical steady traffic; a fixed plan is wasteful for spiky batch.
- Scale-to-zero and cold start are different from slow execution. Measure both before changing a plan.
- Deployment slots and revisions are not the same as a rollback. Confirm the previous revision still works with the current data.
- VNet integration for egress is not private ingress. They are separate settings, and support differs by model and plan.

**Security**

- Prefer user-assigned managed identities and federated credentials over secrets; grant the narrowest role at the resource scope.
- Private ingress, restricted outbound access and disabled public endpoints are the default for internal services.
- Keep secrets in Key Vault references, not app settings or images. Never print connection strings.
- AKS shifts cluster security to you: API server exposure, pod security, network policy and image trust must be designed.
- Do not widen a role to "just make it start".

**Performance**

- Judge by request latency, throughput, cold-start rate, scale-out reaction and throttling, not by deployment success.
- Name the observation window and the load profile.
- Quotas are capacity limits. A design that cannot scale past a quota is a finding, not an incident to discover in production.
- Do not quote benchmark or savings numbers that were not measured here.

**Operations and cost**

- Fixed plans bill while idle; consumption plans bill per use but can surprise under load. Model both at expected and peak traffic.
- Reserved capacity and savings plans help only steady usage; do not commit before the baseline is measured.
- Slots, staging revisions and multiple environments multiply the bill.
- Name the on-call owner and the rollback before production.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong hosting model | Simple API on AKS with no cluster team, or a stateful worker on Functions | Re-evaluate constraints; migrate deliberately with a cutover plan |
| Scale limit | Scale-out stops before demand is met | Check quota and plan limit; request increase; cap and shed load; redesign |
| Cold start | First requests after idle are slow | Keep a minimum instance, use a pre-warmed plan, or reduce startup work |
| VNet confusion | Private ingress expected but the service is public, or egress bypasses the firewall | Separate ingress, egress and DNS; verify each setting |
| Identity overreach | App has Contributor or Owner instead of a data role | Replace with a narrow role at the target scope; audit assignments |
| Secret sprawl | Credentials in settings, images or logs | Treat as disclosed; rotate; move to managed identity or Key Vault |
| Slot/revision surprise | Swap or rollback changes behavior or breaks on new schema | Test in a staging slot; make schema backward compatible; observe before swap |
| Cost blowout | Idle plan instances or runaway scale-out | Trace the driver; right-size; set autoscale maximums and budgets |
| Unverified deployment | "It is deployed and scaled" without output | Withdraw the claim; record what was inspected and what remains |

When blocked, report the subscription, region, resource, what could not be inspected and which access or decision would unblock it.

## Verification and completion criteria

Read-only or disposable checks, only with permission:

- `az version` and `az account show` - client and active subscription.
- `az appservice plan list`, `az webapp list`, `az containerapp list`, `az functionapp list`, `az vm list`, `az aks list` - inventory by resource group.
- `az ... show` for the chosen resource - SKU, plan, identity and network settings.
- `az resource list --resource-group <name> --output table` - cross-check the inventory.
- Metrics and logs in the chosen staging slot or revision - cold start, latency, scale events and errors.

Complete when:

1. The workload shape and hard constraints are recorded.
2. The chosen hosting model is justified and the rejected alternatives are named with the reason.
3. Scaling metric, minimum, maximum, scale-to-zero policy and quota headroom are stated.
4. Ingress, egress, private endpoints and DNS are decided, and the model's support for each is confirmed.
5. Identity, role assignment and secret handling are designed.
6. Deployment, observation and rollback are planned.
7. Checks actually run are separated from inferred claims; no production deployment was performed.

## Related first-party skills

- `azure` - parent family for subscription, region and child selection.
- `azure-data` - storage, database and cache behind the compute.
- `azure-operations` - RBAC, monitoring, cost controls, zones, incident and rollback.
- `kubernetes` and its children - AKS cluster and workload operation once provisioned.
- `docker`, `docker-images` - container build and image identity consumed by App Service, Container Apps and AKS.
- `devops-deployment`, `devops-release` - release verification and environment parity.
- `terraform`, `devops-infrastructure` - infrastructure as code for compute resources.
- `cloud-architecture`, `cloud-cost` - provider-neutral design and cost method.
- `observability`, `reliability`, `reliability-rollback` - telemetry, SLOs and rollback.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to Azure compute work. The first-party fallback is this skill and its references.

## Sources

Opened 2026-12-08 unless stated otherwise.

- Microsoft, *Choose an Azure Compute Service* - hosting models, networking, scaling, operations and cost comparison. https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree
- Microsoft, *Azure Functions Scale and Hosting* - plans, limits, cold start, networking and billing. https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale
- Microsoft, *Azure Container Apps overview* - serverless containers, KEDA scaling and features. https://learn.microsoft.com/en-us/azure/container-apps/overview
- Microsoft, *Managed identities for Azure resources* - identity types. https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview
- Microsoft, *What Are Azure Availability Zones?* - zonal versus zone-redundant. https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview
- Microsoft, *What is the Azure CLI?* - current documented version 2.94.1. https://learn.microsoft.com/en-us/cli/azure/what-is-azure-cli

## Reference map

| File | Load when |
|---|---|
| [Hosting selection](references/hosting-selection.md) | You must choose among App Service, Container Apps, AKS, Functions and VMs, or compare hosting models. |
| [Scaling and networking](references/scaling-and-networking.md) | You are designing scale rules, quota headroom, ingress, VNet integration or private endpoints. |
| [Identity and operations](references/identity-and-operations.md) | You need managed identity, secrets, slots or revisions, rollback, cost and on-call trade-offs. |
| [Failure modes](references/failure-modes.md) | A compute resource is slow, not scaling, mis-networked, over-permissioned or unexpectedly expensive. |
| [Sources](references/sources.md) | You need the dated register and the rule for re-checking a compute limit or feature. |
