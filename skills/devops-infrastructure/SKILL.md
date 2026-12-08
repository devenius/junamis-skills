---
name: devops-infrastructure
description: "Review infrastructure change as a reviewable artifact before apply: provisioning, networking, identity, state, modules, policy and drift across Terraform/OpenTofu, Pulumi, CloudFormation, Bicep and Ansible. Use for plan review, replacement and destroy analysis, state/locking/import, drift reconciliation, least-privilege OIDC roles, network exposure and blast-radius control. Read-only; the user applies."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: devops
  category: infrastructure-devops
  kind: capability
---

# DevOps infrastructure

## Purpose and activation

Outcome: an infrastructure change that another engineer can review before anything is applied — the tool, version, state backend and target account are named; the effective configuration is traced; every create, update, replace and destroy is explained; identity, network, encryption and policy checks have evidence; and the user has the exact apply command plus a rollback or forward-fix decision.

Activate this skill when:

- You must add, change or remove provisioned infrastructure: networks, compute, storage, databases, queues, DNS, certificates, IAM or managed services.
- A plan or preview must be reviewed for destructive operations, replacement, public exposure, over-broad identity or unrequested resources.
- Terraform or OpenTofu state, locking, import, state move, workspace or stack layout is the concern.
- A scheduled plan reports drift, or someone changed the console and the next plan looks surprising.
- Pipeline identity or OIDC trust, plan-versus-apply roles, break-glass access or least privilege needs review.
- Provider or module pinning, policy guardrails, blast radius, change sequencing or stateful-resource protection is undecided.
- You must decide whether a cost or capacity proposal is safe to express as an infrastructure diff.

## When not to use

- **Applying, destroying, importing or mutating state.** This skill never runs `apply`, `destroy`, `import`, `state rm`, a cloud mutation or an Ansible play against a real host. The user or an approved pipeline executes after review. If a change cannot be expressed, planned and reviewed before apply, stop and require a named resource list and an approved change procedure instead of improvising.
- **Application build, test, artifact or promotion design.** Use `devops-ci-cd`; this skill starts at the infrastructure artifact.
- **Environment configuration, parity, secret references or preview lifecycle.** Use `devops-environments`; provisioning changes stay here.
- **Cost analysis, rightsizing, budgets or commitments.** Use `devops-cost`; this skill implements the approved resource delta after plan review.
- **Kubernetes workload manifests, probes, HPA or cluster add-ons applied inside a cluster.** Use the `kubernetes` family when the target is the cluster, not the cloud control plane.
- **A Terraform/OpenTofu-specific plan, state, module or provider question.** Use `terraform-changes`, `terraform-state` or `terraform-modules`; this skill keeps the vendor-neutral review method.
- **Designing VPC topology, routing, DNS or TLS from scratch.** Use `networking` (planned) or `cloud` first; this skill reviews the infrastructure-as-code implementation.
- **Provider selection, account hierarchy or managed-service tradeoffs.** Use `cloud`; this skill consumes the chosen structure.
- **Active outage, rollback execution or incident command.** Use `reliability-incident-response` or `reliability-rollback`; return here for the forward fix.
- **Writing application code or a live database migration.** Use the owning application or `database-migrations` skill.

## Project discovery

Version rule: record the IaC tool, CLI version, provider versions, backend type, cloud or platform, and whether the scope is a cloud control plane or a Kubernetes cluster. Terraform 1.17.3 is the reference anchor checked 2026-12-08, not an assumption. OpenTofu, Pulumi, CloudFormation, Bicep and Ansible differ in commands, state models and preview semantics; read the installed version's documentation before giving version-specific advice.

| Area | What to find |
|---|---|
| Tool and version | Terraform, OpenTofu, Pulumi, CloudFormation, Bicep/ARM, Ansible, CDK or a cloud-native API; exact CLI and provider versions. |
| State model | Remote or local state, backend type, encryption, locking, versioning, workspace/stack separation, who can read or write state. |
| Target scope | Account, subscription, project, region, environment and cluster; the boundary the change may touch. |
| Configuration | Root modules and environments, variables and locals, module sources and versions, data sources, count/for_each, lifecycle rules, dependency graph. |
| Identity | Pipeline OIDC or workload identity, plan and apply roles, human access, break-glass, long-lived keys and their location. |
| Network | CIDRs and allocation, public/private subnets, routes, NAT, security groups or firewalls, network ACLs, private endpoints, ingress and egress paths. |
| Policy | Policy-as-code, organization guardrails, tagging, encryption, public-access blocks, deletion protection, backup retention, quotas, required approvals. |
| Drift | Scheduled plan cadence, last drift result, known console changes, ownership of manual changes and the current exception list. |
| Blast radius | Resources sharing a state or account with the change, stateful resources, dependency ordering and what a failed apply leaves behind. |
| Recovery | State backup and restore, snapshots, replacement coexistence, rollback or forward-fix path, maintenance window and decision owner. |
| Acceptance | The measurable condition that closes the review and the person who approves the apply and accepts residual risk. |

If credentials or state access are unavailable, review the configuration and state assumptions and mark the plan as not run. Do not infer account, environment or backend from a resource name.

## Workflow

1. **Discover and freeze.** Record tool and version, provider versions, backend, workspace/stack, target account and environment, the commit under review and the command that produced any existing plan.
2. **Bound the change.** List the resources created, changed and destroyed, the data and availability impact, and what is explicitly out of scope. Separate infrastructure delivery from application delivery.
3. **Read the effective configuration.** Trace variables, locals, module defaults, data sources, provider configuration and `count`/`for_each` to the values that will actually be used, and check whether environment, account or region is hidden in a shared module default. Look for hard-coded account IDs, credentials, public CIDRs, default VPCs and resources outside the declared environment.
4. **Format and validate.** Use the project's native formatter and validator, or ask the user to run them. Record the command, version and result; a validation failure stops the review.
5. **Plan without applying.** Review the non-destructive plan or preview produced by the user or pipeline. If none exists, specify the exact command for the user to run and the fields to capture; do not run apply. Save or request the artifact when the tool supports it and record whether it is speculative or a saved plan.
6. **Review against intent.** Confirm the plan contains only intended resources; explain every replace and destroy and its cause; treat "known after apply" as unknown, not as confirmation. Check for identity widening, network widening, stateful replacement, secret exposure in output and resources that belong to another environment.
7. **Check policy and access.** Review least-privilege identity, encryption, public-access settings, backup and retention, tagging and the apply role's scope. Run the project's policy tests or plan JSON checks where they exist.
8. **Design drift handling.** For existing resources, choose import, state move, targeted reconciliation, configuration alignment or a documented exception. Never destroy and recreate a data-bearing resource to silence drift.
9. **Sequence and recover.** Define apply order, maintenance or traffic plan, expand/contract or coexistence of old and new during replacement, rollback or forward-fix, and the owner who approves. Mark what cannot be rolled back.
10. **Stop and hand off.** Return the configuration diff, plan summary, resource delta, risks, evidence, unverified items and the exact apply command. The user or approved pipeline applies; never present a plan as applied.

### Reading a plan

| Signal | Meaning | Review action |
|---|---|---|
| Create (`+`) | The object does not exist and will be added. | Confirm it belongs to this environment and has ownership, tags, encryption and network placement. |
| Update in place (`~`) | The object changes without replacement. | Check whether the changed attribute is security- or availability-relevant and whether the provider normalizes it. |
| Destroy (`-`) | The object will be deleted. | Require an owner, a data-retention answer and a recovery path; block stateful or shared destruction. |
| Replace (`-/+`, `-replace`, taint or tool equivalent) | The provider destroys and recreates, or creates then destroys. | Stop for stateful resources. Design migration, snapshot, rename, import or coexistence first. |
| "Forces replacement" / "must be replaced" | An immutable attribute changed. | Identify the attribute and whether old and new can coexist; do not accept downtime by accident. |
| "Known after apply" / unknown | The value is not available at plan time. | Do not claim the final value. Plan in stages or re-plan after the prerequisite exists. |
| No changes | Configuration matches refreshed state. | Still confirm the correct account, workspace and provider version were used. |

Read the legend the tool prints; do not infer an operation from color, indentation or a summary count. A saved plan file contains the full configuration and planned values, including sensitive data, and must be treated as a sensitive artifact.

### Preview by tool

| Tool | Review artifact | Notes to verify in the installed version |
|---|---|---|
| Terraform 1.17.x | `terraform plan`, optionally saved and shown again | Plan modes, replacement symbols, `-target` caveats and saved-plan sensitivity are documented; a speculative plan can go stale before apply. |
| OpenTofu 1.13.x | `tofu plan` | Command family resembles Terraform but release and feature parity differ; verify the installed release and state/encryption options. |
| Pulumi | `pulumi preview` | Preview shows proposed operations; `--diff`, `--json`, `--expect-no-changes` and policy packs exist, but resource options and provider behavior still need review. |
| CloudFormation | Change set | Shows add/modify/delete and before/after properties; it does not guarantee the update will succeed. Drift-aware change sets and drift detection are separate operations. |
| Bicep/ARM | What-if | Previews changes at a scope; "ignore" and "nochange" results need interpretation, and what-if is not an apply guarantee. |
| Ansible | `--check` and `--diff` | Modules that do not support check mode report nothing and do nothing; tasks conditional on registered results are not simulated. Treat it as partial evidence. |
| Cloud-native API | Provider dry-run or diff, if offered | If the API has no preview, stop and require an explicit resource list and change procedure. |

## Correctness, security, performance, operations and cost

**Correctness**

- Plan from committed configuration and pinned providers. Re-plan after any configuration, variable, provider or state change; an earlier plan is evidence about an earlier moment.
- State is a mapping between configuration and real objects, not proof that configuration is correct. Refresh before judging drift, and distinguish provider normalization from a real difference.
- Read the effective values, not only the diff. A module default, data source or conditional can change a resource the diff does not show clearly.
- A partial apply leaves state and infrastructure out of step. Re-plan and inspect state before retrying; do not assume a failed apply made no changes.
- `-target` is for exceptional recovery, not routine change. It can hide dependencies and create undetected drift; prefer smaller root modules.

**Security**

- Prefer workload identity or OIDC federation with short-lived credentials. Restrict issuer, audience and subject; separate a read-only plan role from a restricted apply role; keep break-glass time-boxed and audited.
- Remove long-lived access keys from CI, variables, state and images. Least privilege means specific actions, resources and conditions, not `*`; use the provider's policy analysis tools where available.
- State and saved plans are sensitive. Encrypt the backend, restrict read access, enable versioning or backup, and never print secret values from state, plan output or logs.
- Review network exposure explicitly: `0.0.0.0/0` or `::/0` on administrative ports, public buckets or databases, public load balancers, missing private endpoints, and egress paths that bypass inspection.
- Treat policy-as-code as a gate with tests, not a substitute for review. Cover tagging, encryption, public access, deletion protection, backup retention, quotas and required approvals.

**Performance**

- Plan and apply duration grows with resource count, provider rate limits and graph parallelism. A long plan can time out or hit throttling; split state by lifecycle, not by convenience.
- Replacement changes latency and availability during the overlap. Model connection draining, DNS TTL, warm-up and data replication before choosing create-before-destroy.
- Network and storage changes can alter throughput, IOPS and cross-zone traffic. Record the expected effect and who measures it after apply.

**Operations**

- Separate environments and accounts, with separate state and account-scoped approval. One root module spanning production and non-production is a blast-radius finding.
- Protect stateful resources with deletion protection, snapshots, retention and an explicit migration plan. A protection flag is not a backup.
- Schedule drift detection and assign ownership of manual changes. Reconcile deliberately; document accepted exceptions instead of letting them accumulate.
- Name the observation window, the stop condition and the rollback or forward-fix owner before apply. Record what cannot be rolled back.

**Cost**

- State the expected resource delta and its cost owner. Hand pricing and utilization questions to `devops-cost`; do not claim a saving from a plan or a deletion.
- Removing resources is not automatically a saving: retention, backup, egress and replacement cost may rise. Include one-time migration effort in the change record.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Apply before review | A plan is skipped or `-auto-approve` hides a destructive change | Stop; require a saved plan and a named approver; re-plan from the reviewed commit. |
| State loss or corruption | Local state, deleted backend, concurrent writers or a moved workspace | Restore from backup or versioned backend; enable locking; never hand-edit state without a plan. |
| Stateful replacement | A changed attribute forces replacement of a database, disk or bucket | Stop; design snapshot, migration, rename, import or coexistence before any apply. |
| Public exposure | A security group, bucket, database or load balancer becomes internet-accessible | Treat as a security finding; block the apply; narrow the rule and add a policy check. |
| Over-broad identity | `*` actions, wildcard resources, long-lived keys or a cross-account apply role | Reduce scope, separate plan and apply, remove static keys, and review the trust policy conditions. |
| Secret leakage | Credentials appear in variables, state, plan output, logs or module defaults | Stop, redact, rotate the exposed value, restrict state and plan access, and record the incident. |
| Provider or module drift | An unpinned provider changes behavior between runs | Pin versions, commit the dependency lock file, review the module source, and test upgrades separately. |
| Console drift | The next plan proposes unrelated or destructive changes | Refresh and inspect first; reconcile, import or record an exception; do not destroy to silence it. |
| Partial apply | Some resources exist, others failed, and state is inconsistent | Stop, inspect state and real objects, fix the cause, then re-plan; do not blindly retry or delete. |
| Blast radius | One root module controls multiple environments or accounts | Split by environment and state; require account-scoped approval; reduce the change set. |

When blocked, report what could not be inspected, why, the risk that remains and which access or decision would unblock it. Never present an unrun plan, policy check or apply as passed.

## Verification and completion criteria

The examples below are commands for the user or pipeline to run; this skill does not execute them. Record which command ran, against which environment and account, and by whom.

```bash
terraform fmt -check
terraform validate
terraform plan -out=tfplan
terraform show tfplan
tofu plan
pulumi preview --diff
ansible-playbook site.yml --check --diff
```

For CloudFormation, review the change set and its before/after properties; for Bicep, review the what-if output at the correct scope. Policy tests may consume plan JSON where the project supports it. Do not run a command that writes state or cloud resources.

Complete when:

1. The IaC tool, versions, provider versions, state backend, workspace or stack and target account are named.
2. The effective configuration was traced, not just the diff, and hard-coded accounts, credentials and public CIDRs were checked.
3. Format and validation ran, or are explicitly marked not run with the reason.
4. A plan or preview was reviewed; every replacement and destroy is explained with its cause and data impact.
5. Identity, network exposure, encryption, backup and retention, tagging and policy checks have evidence or are listed as unverified.
6. Provider and module pins, drift handling and the apply role's scope are documented.
7. No apply, import, state mutation or cloud change was performed, and the exact apply command and approver are recorded.
8. Rollback or forward-fix, the observation window and residual risk are stated.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `devops`: parent delivery model and change classification.
- `devops-environments`: environment inventory, parity and account or subscription boundaries.
- `devops-ci-cd`: plan-stage wiring, OIDC identity and promotion gates.
- `devops-deployment`: post-apply rollout verification and release health.
- `devops-release`: version and compatibility when the change includes a platform upgrade.
- `devops-cost`: cost and capacity impact of the proposed resource delta; the approved delta returns here.
- `security` and `security-auditing`: threat framing, exposure review and control evidence.
- `security-secrets`: state encryption, credential storage and rotation.
- `security-supply-chain`: provider, module and artifact provenance.
- `reliability` and `reliability-rollback`: availability design, disaster recovery and rollback execution.
- `observability` and `observability-metrics`: drift alerts, plan outcomes and change markers.
- `performance-budgets`: latency, throughput and capacity effect of a network or storage change.
- `database`: engine-level backup, replication and migration semantics for stateful resources.
- `linux`, `linux-networking`, `linux-security`: host-level diagnosis when a provisioned host or network path is suspect.
- `cloud`, `kubernetes`: provider breadth, topology design and in-cluster workload ownership; `networking` (planned): deeper network design. Load only when the change crosses that boundary.
- `terraform`, `terraform-changes`, `terraform-state`, `terraform-modules`: deeper Terraform/OpenTofu procedures when available; this skill remains the vendor-neutral review method.
- `git` and `github-actions`: review, approval and plan artifacts in the pipeline.

## External recommendations

None. Infrastructure providers, module registries and policy engines change frequently, and a generic external skill cannot carry the account, state and approval context. The first-party fallback is this skill and its references. No external modules, policies, playbooks or provider configurations are bundled. Any third-party module is an unpinned dependency: review its source, pin its version, check its license and test it before use.

## Sources

- HashiCorp, Terraform CLI `plan`, remote state, state locking, sensitive data, `moved`, `removed`, lifecycle, provider requirements, import and `state mv` documentation, v1.17.x (latest at access): https://developer.hashicorp.com/terraform/docs — accessed 2026-12-08.
- OpenTofu, `tofu plan` and state documentation, v1.13.x (latest at access): https://opentofu.org/docs/ — accessed 2026-12-08.
- Pulumi, `pulumi preview` command reference and state/backends concepts: https://www.pulumi.com/docs/ — accessed 2026-12-08.
- AWS, CloudFormation change sets and drift detection: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-updating-stacks-changesets.html and https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/detect-drift-stack.html — accessed 2026-12-08.
- Microsoft, Bicep what-if: https://learn.microsoft.com/azure/azure-resource-manager/bicep/deploy-what-if — accessed 2026-12-08.
- AWS, IAM security best practices and OIDC identity providers: https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html and https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_create_oidc.html — accessed 2026-12-08.
- Microsoft, workload identity federation, and Google Cloud, Workload Identity Federation: https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation and https://cloud.google.com/iam/docs/workload-identity-federation — accessed 2026-12-08.
- Ansible, check mode and diff mode: https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_checkmode.html — accessed 2026-12-08.
- Open Policy Agent documentation: https://www.openpolicyagent.org/docs/ — accessed 2026-12-08.
- SLSA specification v1.2: https://slsa.dev/spec/v1.2/ — accessed 2026-12-08.
- NIST, SP 800-218, Secure Software Development Framework (SSDF) Version 1.1: https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.

Tool behavior, provider defaults and command flags change between versions. Confirm the installed version's documentation before making a version-dependent claim. These pages were opened for this revision; no plan, apply or cloud query was executed.

## Reference map

| File | Load when |
|---|---|
| [Plan review](references/plan-review.md) | You are reading plan or preview output, classifying replacements and destroys, or defining approval evidence. |
| [State and drift](references/state-and-drift.md) | You need backend design, locking, import, state moves, drift reconciliation or state recovery. |
| [Access and network](references/access-and-network.md) | You are reviewing OIDC, least-privilege roles, network exposure, encryption or policy guardrails. |
| [Failure modes](references/failure-modes.md) | A state, replacement, exposure, identity, provider or partial-apply incident is in front of you. |
| [Sources](references/sources.md) | You need the source-selection guide, the dated register or the version boundaries. |
