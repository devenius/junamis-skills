---
name: oracle-cloud-operations
description: "Operate OCI safely: design least-privilege IAM policies, set budgets and compartment quotas, use Monitoring and Logging, reason about availability domains and fault domains, verify terminations, and handle incident and rollback. Use for access reviews, cost controls, observability, availability design and destructive-action safety on Oracle Cloud Infrastructure. Read-only advice; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: oracle-cloud
  category: infrastructure-devops
  kind: capability
---

# OCI operations

## Purpose and activation

Outcome: an OCI operational decision whose IAM grants, cost guardrails, telemetry, availability-domain placement and rollback path are explicit, with destructive actions verified rather than assumed. This capability owns compartments, IAM, budgets, quotas and termination verification for OCI.

Activate when:

- You must write, review or debug an IAM policy, group, dynamic group or identity-domain boundary.
- You must set a budget, a compartment quota or a cost alert.
- You must design monitoring, alarms or logging for OCI resources.
- You must reason about availability domains versus fault domains for resilience.
- You must verify that a termination or deletion actually completed and released what it should.
- An incident, rollback or access review involves OCI.

## When not to use

- **The task is a shape, VCN or instance change.** Use `oracle-cloud-compute`.
- **The task is storage, database or vault-key selection.** Use `oracle-cloud-data`.
- **The broad tenancy or region question is unresolved.** Start with `oracle-cloud`.
- **The incident is Kubernetes-specific.** Use `kubernetes*` with `reliability-incident-response`.
- **The change is Terraform.** Use `terraform*` for plan safety.
- **The task is a generic threat model or secret handling.** Use `security*` or `security-secrets`.
- **You are asked to apply a production IAM or deletion change now.** This skill is read-only; the user applies it.

## Project discovery

OCI IAM, limits and telemetry change continuously. OCI CLI 3.98.x is the reference CLI (CHANGELOG 3.98.0, 2026-12-08); confirm `oci --version`. Establish:

| Area | What to find |
|---|---|
| Tenancy and domain | Tenancy OCID, realm, identity domain(s) in use, and where the acting group lives. |
| Caller | The user, group, dynamic group or instance principal; the CLI profile and config. |
| Effective policy | Statements that grant the action, inherited from parent compartments, and any conditions. |
| Compartment tree | Depth, ownership, and whether the target is a security zone or shared-services compartment. |
| Region and AD | Home region, target region, AD count and the tenancy's AD names. |
| Limits and quota | Service-limit usage, compartment quota statements, and current headroom. |
| Cost | Budget targets, tags used for allocation, and the top services consuming spend. |
| Telemetry | Metrics namespaces in use, alarms, log groups, service logs, audit retention. |
| Acceptance | The measurable outcome and the change window. |

Do not assume the intended policy equals the effective policy, or that a delete request means the resource is gone.

## Workflow

1. **Discover.** Record tenancy, domain, caller, effective policy, compartment, region and AD scope.
2. **Classify** as IAM, cost, observability, availability or lifecycle/termination.
3. **Bound the blast radius.** Name the compartment, region, environment and whether production is in scope.
4. **Design the least-privilege grant** or the guardrail, and state what it deliberately does not allow.
5. **Add telemetry** for the outcome: a metric, an alarm and a log before relying on the change.
6. **Define rollback** and the evidence that would trigger it.
7. **Verify read-only**, then hand off. Do not apply production changes.

## IAM policy model

```
Allow group <group> to <verb> <resource-type> in compartment <path>
Allow dynamic-group <dg> to <verb> <resource-type> in compartment <path>
```

- Verbs: `inspect` < `read` < `use` < `manage`.
- Policies only allow; there is an implicit deny.
- Compartments inherit parent policies.
- Attachment controls who may edit a policy.
- `manage all-resources in tenancy` is effectively administrator; avoid it for humans and workloads.

For least privilege: identify the exact API operations, pick the narrowest resource-type and compartment, add a condition only if you can verify it, separate human/workload/break-glass principals, and test a denied-then-allowed path.

```bash
oci iam policy list --compartment-id <c>
oci iam group list --compartment-id <tenancy>
oci iam dynamic-group list --compartment-id <tenancy>
```

## Cost controls

- **Budgets** set soft limits on a compartment or tag and send alerts when actual or forecast spend crosses a threshold. They are evaluated periodically (documented as every 24 hours) and do **not** stop spending. Budgets are created in the root compartment.
- **Compartment quotas** are hard limits written as `set`, `unset` or `zero` statements in a quota policy. They can block creation, so check them before a launch and review them before assuming a capacity error.
- **Service limits** are Oracle-set and can be raised; compartment quotas are admin-set.
- Tag resources so budgets and cost reports can attribute spend.

```bash
oci budgets budget list --compartment-id <tenancy>
oci limits quota list --compartment-id <c>
oci usage-api usage-summary request-summarized-usages --tenant-id <tenancy> ...
```

## Monitoring and logging

- **Monitoring** stores metrics and evaluates alarms. Alarms use MQL expressions over metric streams and fire notifications through Notifications topics.
- **Logging** collects service logs, audit logs and custom logs into log groups. The Audit service records API activity in every compartment.
- Design at least: one alarm on the user-facing symptom, one on saturation, one on errors, and an audit trail for destructive actions. An alarm without an owner is noise; assign a responder.

```bash
oci monitoring alarm list --compartment-id <c>
oci logging log-group list --compartment-id <c>
oci logging log list --compartment-id <c> --log-group-id <g>
```

## Availability domains and fault domains

- A **region** has one or more **availability domains**; AD count varies (one to three).
- Each AD has three **fault domains** for anti-affinity inside the AD.
- Multi-AD designs survive an AD failure; in a one-AD region, use fault domains and accept the regional risk.
- AD names are tenancy-prefixed, so "AD-1" is not the same data center across tenancies.
- Instances, volumes and DB systems are AD-specific; plan data placement with the instance.
- Some services are regional and survive an AD failure automatically; verify per service.

## Termination verification

A termination request is not a completed termination. Verify:

1. The work request reached `SUCCEEDED` (not `IN_PROGRESS` or `FAILED`): `oci work-request get`.
2. The instance shows `TERMINATED` and no longer lists; the VNIC is detached and public IP released or reserved as intended.
3. The boot volume was deleted or preserved as intended, and attached block volumes were detached (not silently deleted).
4. Backups exist and were listed before the delete if the data mattered.
5. The compartment is clean of orphans that will keep billing, and the action is in the audit log.

```bash
oci compute instance get --instance-id <id>
oci work-request get --work-request-id <id>
oci bv boot-volume list --compartment-id <c>
oci network public-ip list --scope REGION --compartment-id <c>
```

## Incident and rollback

- Stabilize first: stop the change, capture state, preserve logs before they rotate.
- Identify the last known good state and the smallest reversible step.
- Roll back by reversing the change, not by making a second unrelated change.
- For IAM, keep the previous policy text so you can restore it.
- For data, restore from a verified backup; do not assume one exists.
- Write the timeline: detection, action, evidence, owner, and residual risk.

## Correctness, security and operations

**Correctness**: effective policy, not intended policy; AD-specific resources must be co-located; a work request can fail after the API call returns success.

**Security**: least privilege; separate human, workload and break-glass; audit destructive actions; never print keys, tokens or sensitive OCIDs.

**Operations**: budget alerts have owners; quotas are checked before launches; every alarm has a runbook and responder; deletions are verified, not assumed.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Policy inheritance surprise | Access broader than intended | Trace parent statements; narrow at the source |
| `NotAuthorizedOrNotFound` | Action denied | Check compartment path, resource-type, condition, domain |
| Budget treated as hard limit | Spend continues past budget | Explain soft limit; add quota for a hard cap |
| Quota blocks launch | Limit error despite capacity | Review quota statements; adjust with the owner |
| Alarm with no owner | Incident detected late | Assign responder and runbook |
| Delete assumed complete | Orphan volume or IP still billing | Check work request and list orphans |
| Single-AD assumption | Failover design fails | Re-read AD list; use fault domains or another region |
| Rollback without saved state | Cannot restore | Keep prior policy or backup before change |

## Verification and completion criteria

```bash
oci iam policy list --compartment-id <c>
oci limits quota list --compartment-id <c>
oci monitoring alarm list --compartment-id <c>
oci logging log-group list --compartment-id <c>
oci work-request get --work-request-id <id>
```

Complete when:

1. Caller, effective policy and compartment scope are recorded with evidence.
2. Any IAM change is least-privilege and has a saved previous state for rollback.
3. Cost guardrails (budget and quota) are set, with their soft-versus-hard distinction stated.
4. Telemetry covers symptom, saturation, errors and destructive-action audit, each with an owner.
5. Availability placement is explicit about AD count and fault domains.
6. Terminations and deletions are verified by work request and resource listing, not assumed.
7. No production change was applied by this skill, and residual risk is recorded.

## Related first-party skills

- `oracle-cloud`: family entry for tenancy, region and selection.
- `oracle-cloud-compute`: the resources being governed and monitored.
- `oracle-cloud-data`: storage, databases and vault keys under protection.
- `security`, `security-auditing`, `security-secrets`: threat framing, control evidence and secret handling.
- `reliability`, `reliability-incident-response`, `reliability-rollback`: SLOs, incident command and reversal.
- `observability`, `observability-logging`, `observability-metrics`: telemetry depth.
- `terraform`, `terraform-state`: expressing IAM and guardrails as code.

## External recommendations

None. IAM, cost and telemetry decisions depend on the tenancy, domain layout, region, contract and data classification, so no generic external skill applies. The first-party fallback is this skill and its references. No third-party policies or scripts are bundled.

## Sources

- Oracle, How Policies Work: https://docs.oracle.com/en-us/iaas/Content/Identity/Concepts/policies.htm — opened 2026-12-08.
- Oracle, Managing Compartments: https://docs.oracle.com/en-us/iaas/Content/Identity/Tasks/managingcompartments.htm — opened 2026-12-08.
- Oracle, Budgets: https://docs.oracle.com/en-us/iaas/Content/Billing/Concepts/budgetsoverview.htm — opened 2026-12-08.
- Oracle, Compartment Quotas: https://docs.oracle.com/en-us/iaas/Content/Quotas/Concepts/resourcequotas.htm — opened 2026-12-08.
- Oracle, Monitoring: https://docs.oracle.com/en-us/iaas/Content/Monitoring/home.htm — opened 2026-12-08.
- Oracle, Logging: https://docs.oracle.com/en-us/iaas/Content/Logging/home.htm — opened 2026-12-08.
- Oracle, Regions and Availability Domains: https://docs.oracle.com/en-us/iaas/Content/General/Concepts/regions.htm — opened 2026-12-08.

Limits, defaults and policies change continuously. These pages were opened for this revision; no IAM, budget, quota or deletion change was made.

## Reference map

| File | Load when |
|---|---|
| [IAM and least privilege](references/iam-and-least-privilege.md) | You are writing or reviewing a policy, group or dynamic group. |
| [Observability](references/observability.md) | You are designing metrics, alarms, logs or an audit trail. |
| [Cost and quota](references/cost-and-quota.md) | You are setting budgets, quotas or investigating spend. |
| [Failure modes](references/failure-modes.md) | An access, cost, telemetry or deletion failure is in front of you. |
| [Sources](references/sources.md) | You need the dated source register or version boundaries. |
