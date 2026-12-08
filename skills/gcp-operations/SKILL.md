---
name: gcp-operations
description: "Operate Google Cloud safely: IAM least privilege, VPC boundaries, Cloud Monitoring and Logging, cost controls with budgets, multi-zone reliability, and incident response with rollback. Use when reviewing access, designing alerts or log routing, controlling spend, planning for a zone or region failure, or responding to a Google Cloud incident. Discovery and diagnosis are read-only; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: gcp
  category: infrastructure-devops
  kind: capability
---

# Google Cloud operations

## Purpose and activation

Outcome: a Google Cloud project whose access is least-privilege, whose network boundary is explicit, whose telemetry and budget signals are wired to an owner, and whose failure and rollback plan is written before an incident.

Activate when:

- IAM roles, service accounts, keys or organization policy are being reviewed or changed.
- VPC design, firewall rules, Shared VPC or private access is the task.
- Monitoring, alerting, log routing, retention or audit is being designed.
- Budgets, cost anomalies or spend controls need to be set.
- Reliability, multi-zone or multi-region posture, incident response or rollback is the task.

## When not to use

- **A runtime or its scaling is the task.** Use `gcp-compute`.
- **A data service's consistency, encryption or lifecycle is the task.** Use `gcp-data`.
- **The broad project or service question is unanswered.** Start with `gcp`.
- **The Kubernetes workload or cluster policy is the task.** Use `kubernetes-*`.
- **Terraform plan or state is the task.** Use `terraform-changes` and `terraform-state`.
- **The concern is a generic control or threat model.** Use `security`, `security-secure-design`, `security-secrets`.
- **You are asked to change IAM, firewall, quota, logging or billing now.** This skill is read-only for discovery; stop at a reviewed plan and name the change for the user.

## Project discovery

Record what was inspected and what remains unknown. IAM, quotas and org policy change continuously; verify against the live project.

| Area | What to establish |
|---|---|
| Project and hierarchy | Project ID, number, parent folder or organization, labels, and lifecycle state. |
| Identity | Human accounts and groups, federated workforce pools, service accounts, and break-glass access. |
| Effective IAM | Allow policies at every ancestor level, plus deny policies and principal access boundaries if present. |
| Keys and secrets | Exported service account keys, their age and use, and where secrets live. |
| Network | VPC networks, subnets, firewall rules, routes, Shared VPC host and service projects, Private Service Connect and Private Google Access. |
| Telemetry | Which metrics, dashboards, alert policies, notification channels and uptime checks exist; log sinks, buckets and retention. |
| Audit | Cloud Audit Logs configuration (admin, data access) and where they are retained. |
| Cost | Billing account, linked project, budgets, thresholds, labels and top cost meters. |
| Reliability | SLOs, zonal vs regional vs multi-region placement, backups and the last restore test. |
| Acceptance | The measurable outcome, the owner of each control, and the change window. |

The Google Cloud CLI was at 594.0.1 on 2026-11-21; confirm with `gcloud version`.

## Workflow

1. **Freeze scope.** Record project, hierarchy path, billing account and the account used for inspection.
2. **Read the effective access.** Walk allow policies from organization to project; check deny policies and access boundaries; list service accounts and exported keys.
3. **Map the network boundary.** Identify which paths are public, private or inspected, and where egress leaves the project.
4. **Inventory signals.** List existing alert policies, notification channels, uptime checks, log sinks and retention. Identify what has no owner.
5. **Inventory cost controls.** List budgets, thresholds, scope and whether they are alerts-only or spend caps.
6. **Classify the request.** Access, network, observability, cost, reliability or incident. Split if it spans several.
7. **Propose the smallest safe change.** Prefer the narrowest predefined role, an existing guardrail, or a policy at the highest safe level over per-resource grants.
8. **State the failure plan.** For reliability and incident work, name the failure domain, detection signal, rollback target and data-loss boundary.
9. **Hand off.** The user applies. Provide the reviewed change and the verification command.

### IAM least privilege

- Grant the narrowest predefined role on the smallest resource that satisfies the task; create a custom role only when a predefined one is genuinely too broad.
- Prefer groups over individuals, and one dedicated service account per workload.
- Avoid basic roles (Owner, Editor, Viewer) in production.
- Avoid user-managed service account keys; prefer attached service accounts, Workload Identity Federation for GKE, or workforce/workload identity pools. If a key is unavoidable, set expiry, restrict creation with organization policy and rotate.
- Conditions, deny policies and principal access boundaries can tighten access; use them deliberately and verify the effective policy.
- The IAM API is eventually consistent: a new grant may not take effect immediately. Do not widen access to "make it work".

### Monitoring, logging and audit

- Alert on symptoms that matter (error rate, latency, saturation, unavailability), not only on raw CPU.
- Every alert policy needs a notification channel and a named owner; an alert nobody receives is not a control.
- Uptime checks and synthetic monitors prove reachability from outside, not application correctness.
- A multi-project metrics scope lets one scoping project see many projects; it does not change the underlying data.
- Route logs deliberately: keep what audit and debugging need in the log bucket, and export to BigQuery, Cloud Storage or Pub/Sub only with a retention plan. Every sink is a cost and a data-handling decision.
- Enable the audit log levels you actually need; data-access logs are high volume.

### Cost controls

- Budgets are scoped to a billing account, folders, projects, services or a label. Label resources so the budget can track them.
- An alerts-only budget does not cap spend. It sends threshold alerts (default 50, 90 and 100 percent of the amount) and can trigger Pub/Sub automation. A spend cap is only available for supported services; verify before promising one.
- Budget data lags usage; set the amount below the real limit you care about.
- Treat egress, idle minimums, cross-zone traffic and provisioned capacity as design costs, not billing surprises.

### Multi-zone reliability

- A zone is an independent failure domain; a region is a larger one. Decide which failure the workload must survive and place resources accordingly.
- Regional managed services (regional GKE, Cloud SQL HA, Spanner multi-region, multi-region buckets) differ in what they survive. Verify the service's guarantee rather than assuming.
- State the RTO/RPO and test restore. A backup that has never been restored is unproven.
- Keep a runbook with detection, mitigation, rollback and communication steps.

## Correctness, security and operations

- Discovery is read-only. Never grant a role or open a firewall to diagnose.
- Never print key material, tokens or sensitive identifiers; record names and metadata.
- An inherited role can silently over-permit. Read the whole ancestor chain.
- A firewall rule, log sink or budget that exists is not proof it works. Verify with a test request, a log query or a budget status.
- Distinguish actual cost from forecasted cost, and actual spend from budget alerts.
- Mark preview features (for example Unified Access Policies) explicitly.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Inherited over-permission | A principal can do far more than intended | Read the effective policy up the hierarchy; narrow at the highest safe level. |
| Key leakage | A service account key appears in code, CI or an image | Treat as disclosed; disable and rotate first, then move to attached identity. |
| Firewall mistake | A port is exposed or a needed path breaks | Diff the rules against the intended paths; prefer narrow source ranges and IAP or private access. |
| Alert blind spot | An outage happens with no notification | Add symptom-based policies, channels and owners; test the channel. |
| Log cost spike | Ingestion or retention dominates the bill | Filter at the sink, set exclusions and retention; export only what is used. |
| Budget false comfort | Overspend despite a budget | Remember alerts-only does not cap; add automation or spend caps where supported. |
| Zone assumption | A "highly available" design fails in one zone | Verify placement and regional support; redesign or document the risk. |
| Unproven restore | Restore exceeds the RTO or fails | Run a drill, fix the gap, and update the RTO/RPO claim. |
| Incident without rollback | A bad change cannot be reversed quickly | Keep the previous revision, its compatibility and the exact rollback command. |

When blocked, report the project, the control, what could not be inspected, the remaining risk and which access or decision would unblock it. Never present an unrun command or test as passed.

## Verification and completion criteria

Read-only checks, run only with permission:

- `gcloud projects get-iam-policy PROJECT_ID` and `gcloud iam service-accounts keys list --iam-account SA` — access and key inventory.
- `gcloud compute firewall-rules list` and `gcloud compute networks subnets list` — network boundary.
- `gcloud logging sinks list` and `gcloud logging buckets list` — log routing and retention.
- `gcloud monitoring policies list` (or the Monitoring API / console) and `gcloud monitoring uptime list-configs` — alerts and checks.
- `gcloud billing budgets list --billing-account ACCOUNT` — budget scope and thresholds.
- `gcloud compute zones list` and `gcloud compute regions describe REGION` — failure-domain placement.

Complete when:

1. Effective IAM is recorded across the ancestor chain, with keys and break-glass access identified.
2. The network boundary and egress path are stated.
3. Each alert, log sink and budget has an owner and a purpose, or is flagged for removal.
4. Reliability posture (zone, region, backup, RTO/RPO) is stated and the restore is tested or marked unverified.
5. The incident and rollback plan names detection, mitigation, rollback target and data-loss boundary.
6. No change was performed, and the change is left to the user.

## Related first-party skills

- `gcp` — project and service context.
- `gcp-compute` and `gcp-data` — the workloads and stores these controls protect.
- `cloud-security`, `cloud-reliability`, `cloud-cost`, `cloud-architecture` — provider-neutral control, resilience, billing and design.
- `security`, `security-secure-design`, `security-secrets`, `security-auditing` — threat framing, design, secrets and audit evidence.
- `networking`, `networking-topology`; `observability`, `observability-logging`, `observability-metrics`; `reliability`, `reliability-incident-response`, `reliability-rollback`, `reliability-disaster-recovery` (planned) — network, telemetry, incident command and recovery.
- `kubernetes-security`, `kubernetes-operations`; `terraform`, `terraform-changes`, `terraform-state`; `devops-deployment`, `devops-environments` — cluster controls, IaC, delivery and environments.

Load only the skill that owns the next layer. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Access, monitoring and cost controls depend on the organization, project and contract, and no verified external skill in the catalog applies to Google Cloud operations. The first-party fallback is this skill and its references. No third-party policies, dashboards or scripts are bundled.

## Sources

Opened 2026-12-08. Roles, quotas and pricing change; re-check against the live project.

- Google Cloud, IAM overview (principals, roles, allow/deny policies, inheritance, consistency): https://cloud.google.com/iam/docs/overview
- Google Cloud, Best practices for managing service account keys: https://cloud.google.com/iam/docs/best-practices-for-managing-service-account-keys
- Google Cloud, Resource hierarchy: https://cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy
- Google Cloud, VPC overview: https://cloud.google.com/vpc/docs/overview
- Google Cloud, Cloud Monitoring overview: https://cloud.google.com/monitoring/docs/monitoring-overview
- Google Cloud, Cloud Logging overview: https://cloud.google.com/logging/docs/overview
- Google Cloud, Cloud Billing budgets: https://cloud.google.com/billing/docs/how-to/budgets
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones
- Google Cloud, Google Cloud CLI release notes — latest 594.0.1 (2026-11-21): https://cloud.google.com/sdk/docs/release-notes

## Reference map

| File | Load when |
|---|---|
| [IAM and network boundary](references/iam-and-network.md) | You are reviewing access, keys, organization policy, VPC or private access. |
| [Observability](references/observability.md) | You are designing alerts, dashboards, log routing, retention or audit. |
| [Cost and reliability](references/cost-and-reliability.md) | You are setting budgets, planning for zone or region failure, or writing the rollback plan. |
| [Failure modes](references/failure-modes.md) | An access, exposure, alerting, cost or reliability failure is in front of you. |
| [Sources](references/sources.md) | You need the dated source register and version caveats. |
