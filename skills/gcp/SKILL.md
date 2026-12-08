---
name: gcp
description: "Navigate Google Cloud as a family entry point: project, folder, organization and region discovery, service selection across compute, data and operations, the IAM boundary, and when to route to gcp-compute, gcp-data, gcp-operations or a cross-domain skill such as cloud, kubernetes, terraform or security. Use for a broad Google Cloud task, a project or region decision, or a cross-cutting review before work starts. Discovery is read-only; the user changes and applies."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: gcp
  category: infrastructure-devops
  kind: framework
---

# Google Cloud

## Purpose and activation

Outcome: a named Google Cloud project whose organization path, region and zone placement, enabled services, IAM boundary, quota position and owning capability are recorded, with one child or cross-domain skill selected from evidence rather than a guess.

This is the family entry point. It owns reasoning that spans `gcp-compute`, `gcp-data` and `gcp-operations`: the resource hierarchy, project discovery, region and zone model, service categories, the identity boundary, selection among children, and when a `cloud*`, `kubernetes*`, `terraform*` or `security*` skill owns the next layer. It does not re-teach their procedures.

Activate when:

- A Google Cloud task is broad, multi-service or not yet classified: "review our GCP setup", "which project should this go in", "is this the right service".
- You must establish the project, folder, organization, region, zone or billing boundary before any design or change.
- A request mixes compute, data and operations concerns and must be split before work starts.
- The user asks which Google Cloud skill applies, or whether a Kubernetes, Terraform or security skill should own part of the task.

## When not to use

- **A specific runtime is being chosen or operated.** Use `gcp-compute` for GKE, Cloud Run, Compute Engine or Cloud Run functions.
- **A data service is being selected, designed or migrated.** Use `gcp-data` for Cloud Storage, Cloud SQL, Spanner, BigQuery, Firestore and Pub/Sub.
- **IAM, monitoring, logging, budgets, reliability or rollback is the task.** Use `gcp-operations`.
- **The task is provider-neutral cloud method.** Use `cloud`, or its children `cloud-architecture`, `cloud-security`, `cloud-reliability` and `cloud-cost`.
- **A Kubernetes cluster or its workloads are the target.** Use `kubernetes-*`; cluster provisioning stays with `gcp-compute` and `terraform-*`.
- **The change is expressed as Terraform and needs plan or state review.** Use `terraform-changes` and `terraform-state`.
- **The concern is a generic control, threat model or secret.** Use `security`, `security-secure-design` or `security-secrets`.
- **You are asked to change IAM, networks, quotas or resources now.** This skill is read-only; stop at a reviewed plan and name the change for the user.

## Project discovery

Google Cloud APIs, IAM policy types, quotas, regions and service tiers change continuously, so there is no single version anchor. Record what the console, CLI or documentation says for the project in use, and mark preview features explicitly. The Google Cloud CLI was at 594.0.1 on 2026-11-21 when this skill was written; confirm the installed version with `gcloud version`.

| Area | What to find |
|---|---|
| Project and hierarchy | Project ID and project number, display name, parent folder or organization, and lifecycle state. Do not confuse the display name with the project ID. |
| Identity and IAM | The authenticated account, its groups, the roles granted at organization, folder and project level, and whether the effective policy is allow-only or includes deny policies or principal access boundaries. |
| Region and zones | The services in scope, the regions they support, whether each resource is global, regional or zonal, data-residency constraints, and the zones actually available for the machine type or service tier. |
| Enabled services | Which APIs are enabled on the project, and whether the service in question is GA, preview or deprecated. |
| Workloads | Compute instances, GKE clusters, Cloud Run services and jobs, functions, and their runtime identities (service accounts). |
| Data | Buckets, Cloud SQL instances, Spanner instances, BigQuery datasets, Firestore databases and Pub/Sub topics and subscriptions, with location and access method. |
| Network | VPC networks, subnets, firewall rules, routes, load balancers, Private Service Connect and Private Google Access, and whether Shared VPC is in use. |
| Quotas and billing | Usage against project and region quotas, the billing account linked to the project, labels, and the top cost meters. |
| Acceptance | The measurable outcome, the change owner, the maintenance or freeze window, and what must be true before work is complete. |

Do not infer the project, region or environment from a resource name. If credentials or console access are unavailable, record the gap and treat configuration claims as unverified.

## Workflow

1. **Freeze project identity.** Record project ID, number, parent folder or organization, the authenticated account and the billing account. Confirm the active project with `gcloud config list` and, when needed, `gcloud projects describe PROJECT_ID`.
2. **Map the hierarchy and IAM boundary.** Read allow policies at each ancestor level, plus deny policies and principal access boundaries where present. Remember that a role granted on a folder is inherited by every project beneath it, and that the IAM API is eventually consistent, so a fresh grant may not take effect immediately.
3. **Establish location.** Determine the region and zone for each resource, whether it is global, regional or zonal, and whether the chosen region and zone actually support the service, machine type or GPU. Quotas can be project-wide or per-region.
4. **Baseline the estate.** Inventory services, runtime identities, data locations, network paths, quotas and cost drivers before proposing a change. Prefer read-only console, CLI or API reads; never mutate to "check".
5. **Classify the request.** Decide whether it is compute, data, operations or genuinely family-level. A request that spans several is split before work starts.
6. **Select one child or cross-domain skill.** Use the table below. Add a second only when new evidence crosses the boundary; never load the whole family for one narrow task.
7. **Bound the blast radius.** Name the project, folder, region and environment the decision may affect, and confirm whether production, shared services or customer data are in scope.
8. **Hand off with evidence.** Return the discovered model, the decision, the selected skill, the risks, the unverified items and the owner of the next action. Do not claim a query, plan, apply or migration ran.

### Service categories

| Category | Google Cloud examples | Family-level question | Deeper owner |
|---|---|---|---|
| Compute | Compute Engine, GKE, Cloud Run, Cloud Run functions | What runtime isolation, scaling and operational burden does the workload need? | `gcp-compute` |
| Data | Cloud Storage, Cloud SQL, Spanner, BigQuery, Firestore, Pub/Sub | What access pattern, consistency, scale and durability does the data need? | `gcp-data` |
| Operations | IAM, VPC, Cloud Monitoring, Cloud Logging, budgets | Who can change what, how is it observed, and what does it cost? | `gcp-operations` |
| Cross-domain | `cloud`, `kubernetes`, `terraform`, `security` | Is the next layer generic cloud method, cluster operation, infrastructure as code or a control? | The named skill |

### Choosing the child or cross-domain skill

| Evidence in the request | Load |
|---|---|
| Choosing between GKE, Cloud Run, Compute Engine and functions; scaling, networking or service accounts for a runtime | `gcp-compute` |
| Choosing or designing storage, relational, analytical or document data; replication, encryption, lifecycle or consistency | `gcp-data` |
| IAM least privilege, VPC, monitoring, logging, budgets, multi-zone reliability, incident or rollback | `gcp-operations` |
| Provider-neutral architecture, account model or shared responsibility | `cloud`, then `cloud-architecture` or `cloud-security` |
| A GKE cluster and its workloads | `kubernetes` and the matching child |
| Resource definitions, plan review or state | `terraform`, `terraform-changes`, `terraform-state` |
| Threat modelling, secure design or a leaked secret | `security`, `security-secure-design`, `security-secrets` |

If evidence spans two areas, state the sequence and why. A runtime decision normally precedes network and IAM hardening; an incident normally needs operations plus observability, not a redesign.

## Correctness, security and operations

**Correctness**

- Discovery precedes advice. The project, region, service tier and quota position change the answer more than a generic best practice does.
- Distinguish global, regional and zonal resources. Zones within a region are independent failure domains; a multi-zone design is not multi-region.
- Availability of a service, machine type or accelerator varies by region and zone. Verify it rather than assuming.
- A successful `create` or `apply` reports that the API accepted the request, not that the workload is healthy.

**Security**

- Read-only by default. The user changes IAM, networks, encryption, quotas and resources.
- Prefer the narrowest predefined role, and separate human identity, workload identity and break-glass access. Avoid user-managed service account keys; prefer attached service accounts or workload identity federation.
- Private by default: public bucket access, public database endpoints and unrestricted administrative ports are findings, not options to defer silently.
- Never print credentials, key material or sensitive resource identifiers in a report.

**Operations**

- Prefer one project per environment or blast-radius boundary, with central guardrails applied at the folder or organization level.
- Label resources for owner, environment, cost and data classification; unlabelled resources have no accountable owner.
- Budget alerts do not cap spend. Treat an alerts-only budget as a signal, and check whether a spend cap is supported for the service before relying on it.
- Keep an inventory and a change record. Console changes that bypass review are drift; treat them deliberately.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong project | A resource appears in an unexpected project or environment | Stop, identify the owning project, and plan a controlled move rather than duplicating blindly. |
| Inherited over-permission | A principal has far more access than intended | Read the effective policy up the hierarchy; narrow the role at the highest level that is safe; never widen to "just check". |
| Region or zone assumption | A service, machine type or GPU is unavailable in the chosen location | Verify per-region availability; change location or accept and document the constraint. |
| Quota exhaustion | Creation or scaling fails at a provider limit | Check usage and adjustable limits; request an increase through the owner; design headroom. |
| Public exposure | A bucket, database or administrative endpoint is internet-reachable | Treat as a security finding; stop, narrow access, and involve `gcp-operations` or `security`. |
| Static credentials | Long-lived service account keys in code, CI or images | Replace with attached identity or federation; rotate and remove the old key. |
| Cost surprise | Egress, idle capacity or replicas dominate the bill | Trace the traffic and fixed-cost path; route analysis to `gcp-operations` or `cloud-cost`. |
| Unverified claim | "The query showed…" with no query, project or date | Withdraw the claim; state what was inspected, by whom and when, or mark it unverified. |

When blocked, report the missing access, project, region or owner decision; do not fill the gap with a plausible-looking number.

## Verification and completion criteria

Verification is read-only evidence: console or API output, exported IAM policy, quota pages, billing exports and provider documentation. Record the project, region, service, date and who performed the check. Never present an unrun query as passed.

Useful read-only checks (run only with permission):

- `gcloud config list` and `gcloud projects describe PROJECT_ID` — active project and its parent.
- `gcloud projects get-iam-policy PROJECT_ID` and `gcloud iam roles list` — effective allow policy and role definitions.
- `gcloud services list --enabled` — enabled APIs.
- `gcloud compute regions describe REGION` and `gcloud compute zones list` — zone availability in a region.
- `gcloud quota` or the console Quotas page — usage against limits.

Complete when:

1. Project ID and number, organization path, region and environment are stated, with the service inventory known.
2. The IAM boundary is named, including inherited roles and any deny policy or access boundary.
3. The request is routed to exactly the child or cross-domain skills it needs, with evidence for the choice.
4. Security findings such as public exposure or static credentials are surfaced, not deferred silently.
5. No IAM, network, quota or resource change was performed, and the next action has an owner.
6. Remaining risk, assumptions and evidence still needed are written down.

## Related first-party skills

- Children: `gcp-compute`, `gcp-data`, `gcp-operations` — select by the table above; do not load all three.
- `cloud`, `cloud-architecture`, `cloud-security`, `cloud-reliability`, `cloud-cost` — provider-neutral method, design, controls, resilience and billing.
- `kubernetes` and its children — cluster and workload operation once the GKE control plane exists.
- `terraform`, `terraform-changes`, `terraform-state`, `terraform-modules` — infrastructure as code, plan safety and state.
- `security`, `security-secure-design`, `security-secrets`, `security-auditing` — threat framing, secure design, secret handling and audit evidence.
- `networking`, `networking-topology` — network design outside the provider control plane.
- `observability`, `observability-logging`, `observability-metrics`; `reliability`, `reliability-incident-response`, `reliability-rollback` — telemetry, SLOs, incident command and reversal.

If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Google Cloud decisions depend on the project hierarchy, region, service tier, contract and data classification, so a generic external skill cannot carry the necessary context. The first-party fallback is this skill, its children and its references. No third-party skills, policies, manifests or scripts are bundled.

## Sources

Opened 2026-12-08 unless stated otherwise. Provider pages change; re-check against the live project.

- Google Cloud, Resource hierarchy (organization, folders, projects): https://cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy
- Google Cloud, IAM overview (principals, roles, allow/deny policies, inheritance): https://cloud.google.com/iam/docs/overview
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones
- Google Cloud, VPC overview: https://cloud.google.com/vpc/docs/overview
- Google Cloud, Cloud Billing budgets: https://cloud.google.com/billing/docs/how-to/budgets
- Google Cloud, Google Cloud CLI release notes — latest 594.0.1 (2026-11-21): https://cloud.google.com/sdk/docs/release-notes

## Reference map

| File | Load when |
|---|---|
| [Service selection](references/service-selection.md) | You must classify a request, choose a child or cross-domain skill, or decide whether Google Cloud is even the right scope. |
| [Project and IAM](references/project-and-iam.md) | You need the resource hierarchy, project discovery or the effective IAM boundary before judging a change. |
| [Compute and data map](references/compute-and-data-map.md) | You need a one-page map of which Google Cloud service belongs to which concern before loading a child. |
| [Failure modes](references/failure-modes.md) | A project, region, quota, exposure or ownership failure is in front of you. |
| [Sources](references/sources.md) | You need the dated source register and the rule for re-checking a version-specific claim. |
