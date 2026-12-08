---
name: oracle-cloud
description: "Family entry point for Oracle Cloud Infrastructure (OCI): discover tenancy, compartments, regions, availability domains and the IAM boundary, select the right OCI service, and route a task to oracle-cloud-compute, oracle-cloud-data or oracle-cloud-operations plus cross-domain skills such as cloud, kubernetes, terraform and security. Use for a broad or unclassified OCI task, a tenancy or region question, or when you must decide which OCI capability owns the work. Read-only; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: oracle-cloud
  category: infrastructure-devops
  kind: framework
---

# Oracle Cloud Infrastructure

## Purpose and activation

Outcome: an OCI task whose tenancy, compartment, region, identity and policy boundary are known; whose service and child capability are selected; and whose next action has an owner. This is the family entry point for OCI. It owns discovery, service selection and routing. It does not re-teach the procedures of its children.

Activate when:

- A task is broad, multi-service or not yet classified: "review our OCI setup", "which OCI service should this use", "why is this instance in the wrong compartment".
- You must establish the tenancy, compartment hierarchy, home region, subscribed regions or availability-domain boundary before any design or change.
- You need the IAM boundary: which user, group, dynamic group or identity domain is acting, and which policy statement grants the action.
- A request mixes compute, data and operations concerns and must be split before work starts.
- You must choose among the children or decide whether a cross-domain skill (`cloud`, `kubernetes`, `terraform`, `security`) is the better owner.

## When not to use

- **The task is a specific compute, shape, boot-volume, VCN or security-list change.** Use `oracle-cloud-compute`.
- **The task is block or object storage, a database choice, backup, vault or encryption.** Use `oracle-cloud-data`.
- **The task is IAM policy design, budgets, quotas, monitoring, logging or an incident.** Use `oracle-cloud-operations`.
- **The cluster or its workloads are the subject.** Use `kubernetes*`; OCI-specific cluster provisioning stays in `oracle-cloud-compute`.
- **The change is expressed as Terraform and needs plan review.** Use `terraform*`; the OCI provider resource model is OCI-specific but plan safety is shared.
- **The question is provider-neutral cloud reasoning.** Use `cloud*`.
- **The request is a threat model, tenant isolation or exposure response.** Use `security*`.
- **The task is application code, a database engine query or an identity protocol.** Use the owning application, `database*` or `authentication*` skill.
- **You are asked to change production resources now.** This skill is read-only; the user performs the change.

## Project discovery

OCI service behavior, shapes, limits and IAM resource-types change continuously, so there is no single version anchor. OCI CLI 3.98.x is the CLI around which this family was written (CHANGELOG 3.98.0, 2026-12-08); confirm the installed `oci --version` before quoting flags. Establish:

| Area | What to find |
|---|---|
| Tenancy | Tenancy OCID, tenancy name, realm (commercial, government, dedicated), and the identity domain(s) in use. |
| Region | Home region, subscribed regions, and the region targeted. Availability-domain count differs by region (one to three). |
| Compartments | Root tenancy, the compartment tree, which compartment holds the resources, and whether the hierarchy is near its depth limit. |
| Caller identity | The user, group, instance principal, resource principal or dynamic group acting; the CLI profile and config file in use. |
| Access | Effective policy statements, the resource-types they cover, and whether a network source or request condition narrows them. |
| Resources | Compute, network, storage, database and container inventory in the target compartment, with shape, tier and lifecycle state. |
| Limits | Service-limit usage, compartment quotas, budget targets and the tags used for cost allocation. |
| Acceptance | The measurable outcome, the change window, the owner and what must be true before the task is complete. |

Do not infer the compartment, region or environment from a resource name. If credentials or console access are missing, record the gap and treat configuration statements as claims to verify.

## Workflow

1. **Discover tenancy and scope.** Read the CLI config (`oci iam region-subscribed list`, `oci iam availability-domain list`) and record tenancy, region and AD names. Never mutate to "check".
2. **Map the compartment tree.** `oci iam compartment list --compartment-id <tenancy>` and note where the target lives. Compartments are tenancy-wide across regions.
3. **Establish the IAM boundary.** Identify the acting principal and the effective policy. State what the caller can and cannot do before proposing work.
4. **Baseline the resource inventory.** List the relevant resource types in the target compartment. Record lifecycle states rather than assuming they exist.
5. **Classify and select the service.** Use the tables below to choose compute, data or operations, and the specific OCI service.
6. **Select children and cross-domain skills.** Load one child for execution; add another only when evidence crosses the boundary. Do not load the whole family.
7. **Bound the blast radius.** Name the compartment, region, environment and whether production or shared services are in scope.
8. **Verify read-only and report.** Return the discovered model, the selected service, the child chosen, the risks, the unverified items and the next owner. Do not claim a change ran.

## OCI scope model

- **Tenancy** is the root compartment and the top-level account. IAM resources such as users, groups, compartments, dynamic groups and policies are tenancy-wide.
- **Compartment** organizes resources; policies attach to a compartment or to the tenancy and inherit down the tree. The documented limits are 6,000 compartments per tenancy and 6 nested levels; deleted compartments are retained for 90 days before permanent deletion.
- **Region** is a localized geographic area. Most resources are regional. Volumes, compute instances, DB systems and container instances are availability-domain specific.
- **Availability domain (AD)** is one or more data centers inside a region. AD names are prefixed per tenancy, so `PHX-AD-1` can map to different physical data centers for two tenancies.
- **Fault domain (FD)** is a grouping of hardware inside an AD; each AD has three fault domains. Use them for anti-affinity within one AD.
- **Realm** groups regions; a tenancy belongs to one realm and can only subscribe to regions in it.

A VCN lives in one region. A subnet is either AD-specific or regional, and Oracle recommends regional subnets.

## IAM boundary

An OCI policy is a set of statements of the form:

```
Allow group <group> to <verb> <resource-type> in compartment <compartment>
```

- Policies only **allow**; there is an implicit deny.
- Verbs, from least to most access: `inspect`, `read`, `use`, `manage`.
- Statements can target the tenancy (`in tenancy`) rather than a compartment.
- Compartments inherit their parents' policies, and attachment controls who may edit a policy.
- Dynamic groups match instances and other principals by rule, which is how workloads get instance principals without long-lived keys.

Read the effective policy, not only the intended one. A group may gain access from a parent compartment's statement, and `manage all-resources` can include the ability to write policies.

## Selecting the child capability

| Task | Load |
|---|---|
| Shapes, boot volumes, VCN, subnets, security lists or NSGs, Compute vs OKE vs Functions, scaling | `oracle-cloud-compute` |
| Block or Object Storage, backups, vaults and keys, Autonomous Database, MySQL HeatWave, NoSQL, replication, consistency | `oracle-cloud-data` |
| Compartments, IAM policies, budgets, quotas, monitoring, logging, AD/FD availability, incident and rollback | `oracle-cloud-operations` |
| Provider-neutral cloud reasoning or comparison across clouds | `cloud*` |
| Cluster and workload operation | `kubernetes*` |
| Infrastructure as code and plan safety | `terraform*` |
| Threat model, tenant isolation, exposure response, secrets | `security*` |

## Cross-domain composition

- Load `cloud` when the question compares OCI with another provider or needs a provider-neutral model. Do not duplicate its shared-responsibility tables.
- Load `kubernetes` for workload, RBAC and network-policy questions once OKE exists.
- Load `terraform` for reviewable change and state; OCI Resource Manager is the managed Terraform surface but plan safety belongs there.
- Load `security` for identity threat modeling, exposure, and secret handling; `security-secrets` owns secret material.
- Load `networking` for deep routing, DNS and hybrid design beyond OCI's VCN model.

## Correctness, security and operations

**Correctness**

- Discovery precedes advice. The tenancy, region and compartment change the answer more than a generic best practice.
- Distinguish global, regional and AD-specific resources. A backup is regional even when the source volume is AD-specific.
- AD counts differ by region (one to three). Do not assume three ADs or identical service availability.
- Shapes and services are not equally available in every region or AD; confirm against `oci compute shape list` and the console.

**Security**

- Read-only by default. The user changes IAM, networks, keys and resources.
- Least privilege: prefer a scoped group and specific resource-types over `manage all-resources` in tenancy.
- Prefer dynamic groups and instance principals to long-lived API keys committed to code.
- Do not print API keys, private key contents or customer OCIDs in a report.

**Operations**

- Tag for owner, environment, cost and data classification; untagged resources have no accountable owner.
- Budgets are soft limits evaluated periodically; they do not stop spend. Quotas can block creation and must be checked before a change.
- Keep an inventory and a change record; console changes that bypass review are drift.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong region or compartment | A resource is missing or appears twice | Re-list with the correct region and compartment; remember AD-specific resources. |
| Wrong AD mapping | "AD-1" is assumed to be one data center across tenancies | Re-read the tenancy's AD names; place related AD-specific resources in the same AD. |
| Policy gap | `NotAuthorizedOrNotFound` despite an intended grant | Check effective policy, compartment path, resource-type and any request condition; ask the tenancy admin. |
| Over-broad policy | A group can manage more than intended | Narrow the statement; review `manage all-resources` and policy-write access. |
| Quota or limit hit | Creation fails at a service limit | Check limits and compartment quotas; request an increase through the owner. |
| Single-AD design | A region has only one AD but the design assumes three | Use fault domains within the AD, or another region, and document the residual risk. |
| Unverified claim | "The CLI showed..." with no command or date | Withdraw it; state what was inspected, by whom and when, or mark it unverified. |

When blocked, report the missing access, region, compartment or owner decision. Do not fill the gap with a plausible-looking OCID or limit.

## Verification and completion criteria

Verification is read-only evidence: CLI output, console export, policy text, limit and quota pages. Record tenancy, region, compartment, date and who ran the command. Never present an unrun command as passed.

Complete when:

1. Tenancy, compartment, region and AD scope are stated, with the caller identity and effective policy boundary known.
2. The resource inventory and lifecycle states are recorded, or the gap is listed as unverified.
3. The task is classified and exactly the needed child and cross-domain skills are named.
4. Security findings such as over-broad policy, public exposure or static credentials are surfaced, not deferred silently.
5. No IAM, network, key or resource change was performed, and the next action has an owner.
6. Remaining risk, assumptions and evidence still needed are written down.

## Related first-party skills

If a named related skill is unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `oracle-cloud-compute`, `oracle-cloud-data`, `oracle-cloud-operations`: the three capabilities of this family. Select by task, never load all three by default.
- `cloud`, `cloud-architecture`, `cloud-security`, `cloud-reliability`, `cloud-cost`: provider-neutral reasoning and cross-provider comparison.
- `kubernetes` and its children: OKE workload operation after the cluster exists.
- `terraform`, `terraform-state`, `terraform-changes`: infrastructure as code and plan safety.
- `security`, `security-secrets`, `security-auditing`: threat framing, secret handling and control evidence.
- `networking`, `linux`, `database`, `observability`: deeper evidence when a symptom crosses into those domains.
- `devops-infrastructure`, `reliability`, `reliability-incident-response`, `reliability-rollback`: delivery model, SLOs, incident command and reversal.

## External recommendations

None. OCI decisions depend on the tenancy, region, compartment, service tier, contract and data classification, so a generic external skill cannot carry the needed context. The first-party fallback is this skill and its references. No third-party skills, modules, policies or scripts are bundled; any OCI policy sample or Terraform module is an unpinned dependency to review for source, license and scope before use.

## Sources

- Oracle, OCI Regions and Availability Domains: https://docs.oracle.com/en-us/iaas/Content/General/Concepts/regions.htm — opened 2026-12-08.
- Oracle, Managing Compartments: https://docs.oracle.com/en-us/iaas/Content/Identity/Tasks/managingcompartments.htm — opened 2026-12-08.
- Oracle, How Policies Work: https://docs.oracle.com/en-us/iaas/Content/Identity/Concepts/policies.htm — opened 2026-12-08.
- Oracle, Networking Overview (VCN and regional subnets): https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/overview.htm — opened 2026-12-08.
- Oracle, OCI CLI CHANGELOG (3.98.0, 2026-12-08): https://github.com/oracle/oci-cli/blob/master/CHANGELOG.rst — opened 2026-12-08.

Provider APIs, shapes, limits and defaults change continuously. These pages were opened for this revision; no OCI command that changes state was run.

## Reference map

| File | Load when |
|---|---|
| [Service selection](references/service-selection.md) | You are classifying an OCI request or choosing among compute, data and operations services. |
| [Tenancy, region and IAM](references/tenancy-region-iam.md) | You need the scope model, policy syntax, compartment design or identity-domain boundaries. |
| [Failure modes](references/failure-modes.md) | A scope, policy, region or verification failure is in front of you. |
| [Sources](references/sources.md) | You need the dated source register or version boundaries for this family. |
