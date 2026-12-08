---
name: azure-operations
description: "Operate an Azure estate: design least-privilege RBAC and managed identity, instrument it with Azure Monitor and Log Analytics, control cost with budgets and tagging, plan availability-zone resilience, and run incident response and rollback. Use for access reviews, observability design, spend and quota control, zone strategy, and post-incident recovery. Discovery is read-only; the user assigns roles, changes settings and executes rollback."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: azure
  category: infrastructure-devops
  kind: capability
---

# Azure operations

## Purpose and activation

Outcome: an Azure estate whose access, telemetry, spend and failure domains are known and controlled, with an incident path and a tested rollback.

Activate for:

- "Who can do what in this subscription, and is it least privilege?"
- "We have no visibility into errors, latency or cost."
- "Design monitoring and alerts for this service."
- "Our bill is growing or we keep hitting quota."
- "How do we survive an availability-zone failure?"
- "Something is down; help me diagnose and roll back."

## When not to use

- **The task is choosing or scaling a compute service.** Use `azure-compute`.
- **The task is a storage, database, consistency or backup decision.** Use `azure-data`.
- **The task is provider-neutral reliability or incident method.** Use `reliability`, `reliability-incident-response` or `reliability-rollback`; this skill adds the Azure mechanics.
- **The task is application instrumentation code.** Use the application skill and `observability`; this skill covers the Azure pipeline and resource configuration.
- **The task spans a Kubernetes cluster's own RBAC, policy or monitoring.** Use `kubernetes-security` and `kubernetes-operations`.
- **The task is infrastructure as code, plan review or state.** Use `terraform*` and `devops-infrastructure`.
- **You are asked to assign a role, delete a resource, change a budget or roll back production without approval.** Stop at a reviewed plan; the user executes it.

## Project discovery

Azure roles, monitoring features and pricing change continuously. Record the subscription, management group path, region and CLI (`az version`; 2.94.1 was current on 2026-12-08).

| Area | What to establish |
|---|---|
| Scope | Tenant, management group, subscription, resource group, region and environment. |
| Access model | Existing role assignments, custom roles, deny assignments, PIM/just-in-time, guest accounts and break-glass. |
| Workload identity | Managed identities in use, their target resources, federated credentials and any stored secrets. |
| Telemetry | Diagnostic settings, Log Analytics workspaces, Azure Monitor workspaces, Application Insights, retention and sampling. |
| Alerts | Metric and log alert rules, action groups, severity, on-call route and noise level. |
| Cost | Billing scope, tags, budgets, top meters, reservations and savings plans, idle resources. |
| Quota | Usage against subscription and region quotas for the services in scope. |
| Resilience | Zones supported and used, backup, restore, failover, and the RPO/RTO. |
| Change and rollback | Deployment mechanism, resource locks, previous known-good state and who can reverse. |
| Acceptance | The SLO, error budget and recovery time that define success. |

## Workflow

1. **Freeze the scope.** Confirm subscription, hierarchy and region; run `az account show`.
2. **Map access.** List effective role assignments at each scope. Identify owners, contributors, privileged roles and guests before changing anything.
3. **Separate identity classes.** Human administrators, workload identities and break-glass accounts must be distinct, with different controls and monitoring.
4. **Establish the signal set.** For each workload, decide what proves health: availability, latency, error rate, saturation, queue depth and business outcome.
5. **Design telemetry.** Choose metrics versus logs, the workspace, retention, sampling and the KQL or PromQL queries that will answer real questions.
6. **Design alerts and response.** Alert on symptoms users feel, not every metric; route to an action group and name the runbook.
7. **Establish cost ownership.** Tag for owner, environment, cost centre and data class; set budgets and alerts; review the top meters.
8. **Review quota and zones.** Check headroom and zone support for every service in the critical path.
9. **Define rollback.** Name the mechanism (deployment history, slot swap, revision, restore, resource lock) and the data-loss boundary.
10. **Plan and, where approved, test.** A monitor can be noisy, a budget can be mis-scoped, and a rollback can be untested; verify in a non-production scope.
11. **Hand off execution.** The user assigns roles, changes settings and rolls back.
12. **Report.** Return the access map, telemetry and alert design, cost drivers, zone posture, rollback plan, checks run and remaining risk.

### RBAC model

| Element | Question | Practical rule |
|---|---|---|
| Principal | Who or what acts? | User, group, service principal or managed identity; prefer groups over individuals |
| Role definition | What may they do? | Built-in first; custom only with a written gap; check data actions |
| Scope | Where? | Management group, subscription, resource group or resource; narrowest that works |
| Assignment | Binding of the three | Additive across assignments, minus deny assignments |

- Control-plane roles do not grant data-plane access. Storage, SQL and cache have separate data roles.
- Owner includes access management; Contributor does not. Do not grant Owner when a narrower role works.
- Role assignment data is global and replicated, so a change takes effect across regions; allow for propagation before concluding a change failed.
- Privileged roles should be just-in-time, time-bound and audited where the tenant supports it.

### Monitoring model

| Signal | Source | Use for |
|---|---|---|
| Platform metrics | Resource metrics | Dashboards, autoscale, fast threshold alerts |
| Resource logs | Diagnostic settings to Log Analytics | Investigation, audit, trend |
| Application traces | Application Insights (OpenTelemetry) | Dependency and request latency, exceptions |
| Activity log | Subscription control plane | Who changed what, when |
| Cost data | Cost Management | Budgets and spend analysis |

Log Analytics workspaces hold logs and traces queried with KQL. Azure Monitor workspaces hold Prometheus and OpenTelemetry metrics queried with PromQL. They are separate resource types: do not assume one query language covers both.

### Cost controls

- Tag for allocation, then set budgets with alerts at a useful percentage, not only at 100%.
- Review the top meters monthly: compute hours, storage growth, egress, and idle PaaS instances.
- Right-size before committing; reservations and savings plans pay off only on a measured baseline.
- Quotas are not budgets and budgets are not quotas: a budget alerts, while a quota blocks.
- Delete or deallocate idle resources, and use lifecycle policies for storage.
- Do not quote prices or discounts; use the pricing pages for the region.

### Zones, incident and rollback

- Match the failure to survive: zone redundancy for a zone outage, geo-redundancy and failover for a region.
- Compare logical-to-physical zone mappings across subscriptions before assuming co-location.
- An incident path needs: detection (alert), triage (scope and impact), mitigation (failover, scale, disable a feature), communication, and recovery.
- Rollback options: ARM/Bicep deployment history and redeploy of a previous version, App Service slot swap, Container Apps revision, database restore, or reverting an IaC change. Choose one and test it.
- Resource locks prevent accidental deletion but also block legitimate automation; scope them deliberately.
- Record the deploy marker so telemetry can be read against the change.

## Correctness, security, performance and operations

**Correctness**

- Effective permission is the union of assignments minus denies. Read the effective set, not one assignment.
- Alerts need an owner and an action. An alert nobody receives is a false sense of coverage.
- A metric showing "healthy" can be the wrong metric. Validate against a real request.
- Retention and sampling change what you can later investigate. Decide before the incident.

**Security**

- Least privilege, time-bound privileged access, and separate break-glass accounts.
- Never print tokens, keys, connection strings or full role assignments with principals in a customer report.
- Audit access changes through the activity log; a role assignment is a security event.
- Diagnostic logs can contain sensitive fields; restrict workspace access.
- Private endpoints and network restrictions apply to monitoring and key services too.

**Performance**

- High-cardinality metrics and verbose logs are expensive; sample and filter deliberately.
- Alert evaluation frequency and query cost trade against detection time.
- Log Analytics ingestion and retention dominate monitoring cost; set retention per table.

**Operations**

- Every alert has a runbook entry and an owner.
- Name the environment in every claim; a staging signal is not a production guarantee.
- Keep the previous known-good deployment and its data compatibility until the new one passes.
- Review post-incident: timeline, contributing factors, what telemetry missed, and the follow-up actions.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Over-privileged identity | Owner/Contributor where a data role would do | Replace with the narrowest role; audit assignments; rotate secrets |
| Orphaned assignment | Departed user or unused service principal retains access | Review effective access; remove; prefer groups |
| Alert fatigue | Too many noisy alerts, real ones missed | Alert on symptoms, tune thresholds, add severity and routing |
| Blind spot | No logs or metrics when the incident happens | Add diagnostic settings and retention before it matters |
| Wrong budget scope | Budget does not cover the spending subscription | Re-scope; add tag-based views; alert on actual meters |
| Quota hit | Scale or deploy fails despite budget | Track quota separately; request increases; design headroom |
| Zone assumption | Design claims zone resilience but resource is zonal | Verify support per service/SKU/region; fix or document |
| Untested rollback | Rollback fails or loses data during an incident | Rehearse; pick a mechanism; define the data-loss boundary |
| Unverified recovery | "Restored" or "failed over" with no evidence | Withdraw; record what was observed and what remains |

When blocked, report the subscription, scope, resource, what could not be inspected, and which access or decision would unblock it.

## Verification and completion criteria

Read-only checks, with permission:

- `az role assignment list --scope <id> --include-inherited` - effective assignments.
- `az monitor diagnostic-settings list --resource <id>` - telemetry wiring.
- `az monitor log-analytics workspace show` and `az monitor metrics list` - workspace and metric availability.
- `az consumption budget list` or the Cost Management export - budget coverage.
- `az account list-locations --query "[?availabilityZoneMappings]"` - zone mapping.
- `az deployment group list` / `az deployment sub list` - deployment history for rollback candidates.
- Activity log query - recent control-plane changes.

Complete when:

1. The access map and the privileged identities are recorded, with guests and break-glass separated.
2. Each critical workload has named health signals, alerts, an action group and a runbook.
3. Telemetry destinations, retention and cost implications are stated.
4. Budgets, tags and quota headroom are defined or the gap is listed.
5. Zone and region posture is matched to the failure to survive, with the RPO/RTO.
6. A rollback mechanism and its data-loss boundary are named and, where possible, tested.
7. Checks run are separated from inferred claims; no production change was made.

## Related first-party skills

- `azure` - parent family for scope and selection.
- `azure-compute`, `azure-data` - the workloads being operated.
- `reliability`, `reliability-incident-response`, `reliability-rollback` - SLOs, incident command and rollback method.
- `observability`, `observability-logging`, `observability-metrics` - telemetry design.
- `security`, `security-auditing`, `security-secrets` - control evidence, audit and secret handling.
- `authentication`, `authentication-authorization` - identity and authorization design.
- `cloud-security`, `cloud-reliability`, `cloud-cost` - provider-neutral method.
- `kubernetes-security`, `kubernetes-operations` - cluster-level RBAC, policy and monitoring.
- `terraform`, `devops-infrastructure`, `devops-deployment` - change review and deployment verification.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to Azure operations. The first-party fallback is this skill and its references.

## Sources

Opened 2026-12-08 unless stated otherwise.

- Microsoft, *What is Azure role-based access control (Azure RBAC)?* - assignment model and evaluation. https://learn.microsoft.com/en-us/azure/role-based-access-control/overview
- Microsoft, *Azure Monitor overview* - signals, workspaces and alerts. https://learn.microsoft.com/en-us/azure/azure-monitor/overview
- Microsoft, *Overview of Log Analytics in Azure Monitor* - KQL workspace and query scope. https://learn.microsoft.com/en-us/azure/azure-monitor/logs/log-analytics-overview
- Microsoft, *Overview of Billing - Microsoft Cost Management* - budgets, cost analysis and allocation. https://learn.microsoft.com/en-us/azure/cost-management-billing/cost-management-billing-overview
- Microsoft, *What Are Azure Availability Zones?* - zone types and mapping. https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview
- Microsoft, *Organize your resources with management groups* - inheritance and auditing. https://learn.microsoft.com/en-us/azure/governance/management-groups/overview
- Microsoft, *Managed identities for Azure resources* - identity types. https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview
- Microsoft, *What is the Azure CLI?* - current documented version 2.94.1. https://learn.microsoft.com/en-us/cli/azure/what-is-azure-cli

## Reference map

| File | Load when |
|---|---|
| [Identity and access](references/identity-and-access.md) | You are reviewing RBAC, managed identity, privileged access or data-plane roles. |
| [Monitoring](references/monitoring.md) | You are designing telemetry, alerts, workspaces or retention. |
| [Cost and resilience](references/cost-and-resilience.md) | You are controlling spend, checking quota, planning zones or defining rollback. |
| [Failure modes](references/failure-modes.md) | An access, alerting, cost, quota, zone or recovery failure is in front of you. |
| [Sources](references/sources.md) | You need the dated register and the rule for re-checking an operations claim. |
