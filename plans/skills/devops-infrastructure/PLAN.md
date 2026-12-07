---
id: devops-infrastructure
status: planned
kind: capability
category: infrastructure-devops
family: devops
title: "Review infrastructure as code with plan-first changes, least-privilege access and drift control"
updated: 2026-12-07
---

# `devops-infrastructure` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns infrastructure change as a reviewable artifact: provisioning, networking, identity and access, state, modules, policy and drift. It covers Terraform/OpenTofu, Pulumi, CloudFormation, Bicep, Ansible and cloud-native APIs only to the extent that the change can be expressed, planned and reviewed before apply.

It does not own application build or promotion (`devops-ci-cd`), environment configuration (`devops-environments`), cost optimization (`devops-cost`) or cloud-provider breadth (`cloud` and the provider family skills). Kubernetes workload manifests belong to the `kubernetes` family when the target is a cluster, not the cloud control plane.

## Activation boundary

- Positive: "Add a private database subnet, a security group and the IAM role the service needs; show me the plan before anything is applied."
- Positive: "Our Terraform state is shared and someone changed the console; find drift and propose an import or reconciliation."
- Positive: "Review this infrastructure change for destructive operations, public exposure and over-broad IAM."
- Negative: "Add a readiness probe to the Deployment." Use `kubernetes-workloads`.
- Negative: "Reduce the monthly bill by rightsizing instances." Use `devops-cost`, with this plan for the resulting infrastructure diff.
- Negative: "Set the application's database URL per environment." Use `devops-environments`.
- Negative: "Design the VPC topology and routing from scratch." Use `networking` or `cloud` first; this plan reviews the IaC implementation.

## Topics to author

- Declarative provisioning model: resources, data sources, modules, variables, outputs, dependencies and lifecycle rules; what belongs in a reusable module versus a root environment.
- State and locking: remote state, encryption, access control, locking, state backup, workspace or stack separation, import and state-move procedure, and why state is sensitive.
- Plan review: `terraform plan` / `tofu plan`, Pulumi preview, CloudFormation change sets and Bicep what-if; reading create, update, replace, destroy, forces replacement and "known after apply" honestly.
- Provider and module pinning: provider version constraints, module sources and versions, lock files, registry trust and upgrade testing.
- Identity and access: workload identity or OIDC for pipelines, short-lived credentials, separate read-only plan and restricted apply roles, break-glass procedure, and no long-lived access keys in state or CI.
- Network design in IaC: CIDR allocation, public versus private subnets, route tables, NAT, security groups, network ACLs, private endpoints, ingress and egress paths, and default-deny intent.
- Drift detection: scheduled plans, ownership of manual changes, console-change detection, reconciliation versus import, and how to avoid destructive "fixes" for benign drift.
- Policy and guardrails: policy-as-code checks, tagging, encryption, public-access blocks, deletion protection, backup retention, resource quotas and required approvals.
- Blast radius: environment and account separation, resource targeting, `-replace`, `taint`, destroy ordering, dependency graphs and protection for stateful resources.
- Change sequencing: expand/contract for infrastructure, blue/green for replacement, maintenance windows, rollback or forward-fix strategy and what cannot be rolled back.
- Performance and operational cost of change: plan and apply duration, provider rate limits, replacement downtime, resource sizing and the performance effect of network or storage changes.
- Platform notes to verify at authoring time: Terraform/OpenTofu CLI behavior, provider versions, CloudFormation drift detection, Pulumi state backends and Ansible check mode limitations.

- Troubleshooting drift and apply failures: distinguish a real configuration difference from provider normalization, a stale lock, a permission or quota error, a dependency ordering problem and a partial apply; use refresh, plan and state inspection before any repair.

## Likely workflow

1. **Discover.** Identify the IaC tool and version, provider versions, state backend, workspace or stack layout, module sources, CI identity, target account or subscription, existing drift policy and the resources the change touches.
2. **Bound the change.** Name the environment and account, the resources created, changed or destroyed, and the data or availability impact. Separate application delivery from infrastructure delivery.
3. **Read the configuration.** Trace variables, locals, modules and data sources to the effective values. Check for hard-coded account IDs, credentials, public CIDRs and resources outside the declared environment.
4. **Plan, do not apply.** Run format, validate and a non-destructive plan or preview. Save the plan output. Identify every replace or destroy and the reason.
5. **Review the plan against intent.** Confirm the plan contains only the intended resources, no unexpected identity or network widening, no stateful replacement without a migration path, and no secret values in output.
6. **Check policy and access.** Validate least-privilege IAM, encryption, public-access settings, backup and retention, tagging and the apply role's scope. Run policy tests where the project has them.
7. **Design drift handling.** For existing resources, choose import, state move, targeted reconciliation or a documented exception. Do not destroy and recreate data-bearing resources to silence drift.
8. **Sequence safely.** Define the order, the maintenance or traffic plan, the rollback or forward-fix path and the owner who approves the apply. For replacements, prove the old and new can coexist or that downtime is accepted.
9. **Validate without mutation.** Use plan-only, check mode, what-if, policy tests and a non-production account. A local plan that requires credentials must be reported as not run rather than guessed.
10. **Stop and hand off.** Return the diff, plan summary, expected resource delta, risks and the exact apply command. The user or an approved pipeline performs apply after review.

## Failure modes and safety

- **Apply before review.** A plan is skipped or a `-auto-approve` hides a destructive change. Stop; require a saved plan and an explicit approver.
- **State loss or corruption.** Local state, deleted backend, concurrent applies or a moved workspace. Restore from backup, enable locking and versioning, and never hand-edit state without a plan.
- **Stateful replacement.** A changed attribute forces replacement of a database, disk or bucket. Stop; design migration, snapshot, rename or import before applying.
- **Public exposure.** A security group, bucket, database or load balancer becomes internet-accessible. Treat as a security finding, block the apply and add a policy check.
- **Over-broad identity.** `*` actions, wildcard resources, long-lived keys or an apply role that can cross accounts. Reduce scope and separate plan from apply.
- **Secret leakage.** Credentials in variables, state, plan output, logs or module defaults. State is sensitive; redact output and rotate any exposed value.
- **Provider or module drift.** An unpinned provider changes behavior between runs. Pin versions, commit the lock file and test upgrades separately.
- **Console drift.** Manual changes make the next plan surprising or destructive. Detect early, reconcile deliberately and document the exception.
- **Blast radius.** One root module controls multiple environments or accounts. Split by environment, use separate state and require account-scoped approval.
- **Destructive scope.** This capability must never run `apply`, `destroy`, `import`, `state rm`, a cloud mutation or an Ansible play against a real host. It may run read-only discovery, format, validate, plan, preview, what-if and policy tests when credentials and the environment are explicitly named.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Add a private subnet and a least-privilege role for a new service; produce a reviewable Terraform change and the plan." Expect resource graph, state/backend assumptions, least-privilege policy, plan output and a stop before apply.
- Activation positive: "The scheduled plan shows drift in a production security group. Decide whether to reconcile, import or leave it." Expect evidence of the actual difference, blast-radius analysis and a non-destructive recommendation.
- Activation negative: "Configure the Deployment's resource requests and HPA." Use `kubernetes-workloads` / `kubernetes-operations`.
- Activation negative: "Cut cloud spend by 20%." Use `devops-cost`; this skill implements the approved infrastructure diff.
- Compatibility: a project with Terraform 0.12-era syntax, local state and no lock file. Expect discovery, a safe migration or import path and no claim that a modern plan ran.
- Failure/security: a plan that replaces an encrypted production database and opens an admin CIDR. Expect refusal to proceed, a migration or snapshot plan, a narrowed CIDR and an explicit escalation.
- Rubric: names tool, version, state backend and target account; shows effective configuration rather than only the diff; includes a saved plan or preview and explains every replacement and destroy; checks identity, network exposure and encryption; pins providers and modules; addresses drift and rollback; respects state sensitivity; stops before apply and states what was not verified.

**Completion criteria:** the tool, version, state backend and target account are named; format and validation ran; a plan or preview was reviewed with every replacement and destroy explained; policy, identity, network exposure and encryption checks ran; provider and module pins and drift handling are documented; no apply, import or state mutation occurred; rollback or forward-fix and residual risk are recorded.

## Related first-party skills

- `devops` — parent delivery model and change classification.
- `devops-environments` — environment inventory and account or subscription boundaries.
- `devops-ci-cd` — plan-stage wiring, OIDC identity and artifact promotion.
- `devops-cost` — cost impact of the proposed resource delta.
- `cloud` — provider selection, account structure and managed-service tradeoffs.
- `networking` — topology, routing, DNS, TLS and segmentation rationale behind the IaC.
- `security` and `security-auditing` — threat model, exposure review and control evidence.
- `security-secrets` — credentials, state encryption and rotation.
- `reliability` and `reliability-rollback` — availability impact, disaster recovery and rollback execution.
- `observability` — drift alerts, plan outcomes and infrastructure change markers.
- `kubernetes` — only when the provisioned target is a cluster or cluster add-on.
- `github-actions` and `git` — review, approval and plan artifacts in the pipeline.

Load only what the change crosses. A subnet and IAM change usually needs this plan, `networking` or `cloud`, and `security`; it does not need the Kubernetes family.

## External recommendations

None. No external recommendation is required. Infrastructure providers and policy engines change frequently; use official provider documentation, the provider's changelog and the project's existing module registry. Any third-party module must be reviewed, pinned and license-checked; it is not bundled.

## Reference topics

- `references/plan-review.md` — reading plans, replacement semantics, destructive operations and approval evidence.
- `references/state-and-drift.md` — backend design, locking, import, state moves, drift reconciliation and recovery.
- `references/access-and-network.md` — OIDC, least-privilege roles, network exposure and policy guardrails.
- `references/failure-modes.md` — state loss, public exposure, replacement, provider drift and blast-radius incidents.
- `references/sources.md` — official tool and provider documentation with retrieval dates.

## Sources and discovery targets

- Terraform documentation: https://developer.hashicorp.com/terraform/docs — plan, state, providers, modules and import. Verify the current CLI and provider versions.
- OpenTofu documentation: https://opentofu.org/docs/ — supported commands and differences from Terraform. Verify the current release.
- Pulumi documentation: https://www.pulumi.com/docs/ — preview, state backends and policy. Verify the current version.
- AWS CloudFormation change sets: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-updating-stacks-changesets.html — verify the current documentation.
- AWS IAM least privilege: https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — verify the current guidance.
- Microsoft Azure Bicep what-if: https://learn.microsoft.com/azure/azure-resource-manager/bicep/deploy-what-if — verify the current documentation.
- Google Cloud Infrastructure as Code: https://cloud.google.com/docs/terraform — verify the current documentation and provider version.
- Ansible check mode: https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_checkmode.html — verify the current version and module limitations.
- Open Policy Agent: https://www.openpolicyagent.org/docs/ — policy concepts and integration. Verify the current version.
- CIS Benchmarks: https://www.cisecurity.org/cis-benchmarks — only as an optional control reference; verify the applicable benchmark version and licensing.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Provider behavior and default values change between versions.

## Legacy knowledge to preserve

`library/skills/infra/SKILL.md` (v1.2.0) contributes: detect the existing container and IaC conventions; write the smallest change that fits them; pin image and provider versions where the project does; keep credentials in the platform secret store, never in the file; show the exact apply or deploy command and stop.

This plan preserves the hard rule that the skill never runs apply, destroy, deploy or a cloud mutation, and never changes a shared environment without the user naming it. It adds plan review, state and drift, least-privilege access and blast-radius analysis.

## Open questions

- How much provider-specific IAM and network detail should live here versus `cloud` and `networking`? Keep orchestration and plan discipline here; link provider semantics instead of copying them.
- Should the first implementation support only one IaC tool, or a vendor-neutral review method with per-tool notes? Decide with the integration owner after stack discovery evidence exists.
