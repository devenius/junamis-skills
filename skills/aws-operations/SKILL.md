---
name: aws-operations
description: "Operate AWS safely: IAM least privilege and guardrails, CloudWatch observability, service quotas and cost controls, multi-AZ resilience, and incident response with rollback. Use when diagnosing AccessDenied, designing alarms and dashboards, investigating a cost spike or quota limit, planning for failure, or running and reversing a production change. Read-only by default; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aws
  category: infrastructure-devops
  kind: capability
---

# AWS operations

## Purpose and activation

Outcome: an operations decision with a stated identity and least-privilege policy, an observability plan that can detect the failure you care about, a quota and cost position, a resilience target with named failure domains, and an incident path with a rollback.

This capability owns IAM least privilege and guardrails, CloudWatch metrics/alarms/logs, service quotas, cost controls, multi-AZ and multi-region resilience, and incident and rollback procedure, for AWS workloads. It does not own compute sizing (`aws-compute`), data-store design (`aws-data`), network topology (`aws-networking`), or generic incident command (`reliability-incident-response`).

Activate when:

- "Why is this role getting AccessDenied?"
- "Design least-privilege IAM for this workload."
- "We need alarms, dashboards and logs for this service."
- "The bill spiked" or "we hit a quota."
- "Plan for an AZ failure" or "what is our RTO/RPO?"
- "A change is going out; how do we roll back?"

## When not to use

- **The task is account, region or organization structure.** Use `aws`.
- **The task is compute model, scaling or target health.** Use `aws-compute`.
- **The task is a data store, backup or key.** Use `aws-data`.
- **The task is VPC, security-group, DNS or edge design.** Use `aws-networking`.
- **The task is a Kubernetes deployment, RBAC or rollout.** Use `kubernetes-security` or `kubernetes-operations`.
- **The task is application code or CI/CD pipeline design.** Use the owning application or `devops-*` skill.
- **The task is the Terraform change itself.** Use `terraform-changes` and `terraform-state`.
- **The request is to change IAM, delete resources or scale production now without approval.** Stop at a reviewed plan and require explicit confirmation.

## Project discovery

AWS APIs, IAM policy language, quotas and prices change continuously; the AWS CLI version 2 is the current major CLI. IAM itself is eventually consistent: a new role or policy may take time to propagate, so verify rather than retry destructively. Establish the following first.

| Area | What to establish |
|---|---|
| Identity | The principal in use (role/user), its policies, groups, boundary and session context; the account and region. |
| Organization guardrails | SCPs, RCPs, delegated administrators, and whether the management account is involved. |
| Workload identity | Execution/task/instance roles and what each can do. |
| Observability | Which metrics, alarms, dashboards, log groups, traces and SLOs exist, and their retention. |
| Audit | CloudTrail trails and data events, Config, GuardDuty, Security Hub where present. |
| Quotas | Usage against account and region quotas for the services in scope; adjustable limits. |
| Cost | Billing account, cost-allocation tags, budgets, anomalies, commitments, top meters. |
| Resilience | AZs in use, Multi-AZ or replica configuration, backup and restore evidence, RTO/RPO. |
| Change context | Environment, freeze window, approver, rollback target, data-loss boundary. |

If access is unavailable, record the gap and mark claims as unverified.

## Workflow

1. **Freeze the target.** Account, region, environment, service and exact resource identifiers.
2. **Establish identity and guardrails.** Confirm who you are, what limits you, and whether the management account is involved.
3. **Read before writing.** Gather metrics, logs, recent events and CloudTrail history for the failure or change.
4. **Classify the concern**: identity, observability, quota, cost, resilience, or incident.
5. **Design least privilege.** Start from the exact actions and resources, add conditions, and validate with Access Analyzer.
6. **Design detection.** Alarm on symptoms (error rate, latency, queue age, saturation) and on security signals, not only CPU.
7. **Check headroom.** Compare usage to quotas; plan an increase before it blocks you.
8. **Check cost drivers.** Trace the meter before optimizing; do not quote prices.
9. **Name failure domains.** AZ, region, dependency, and data loss. State RTO/RPO and the evidence for them.
10. **Plan the change and rollback.** Approver, window, stop condition, rollback target, data-loss boundary.
11. **Hand off execution.** The user applies. Do not claim a change, alarm test or failover ran.
12. **Verify and report.** Evidence, remaining risk, unverified items, owner.

### Identity and guardrails

| Layer | Purpose | Gotcha |
|---|---|---|
| Identity-based policy | Grants to user/role | Needs resource and action |
| Resource-based policy | Grants to resource | Separate trust; check principal |
| Permissions boundary | Caps an identity's max | Does not grant by itself |
| SCP | Caps principals in member accounts | Does not apply to the management account |
| RCP | Caps resource access across org | Resource-centric |
| Session policy | Narrows an assumed session | Intersects with the others |

Effective permission is the intersection of the applicable allow layers minus explicit denies. Diagnose in that order.

### Observability

- Metrics, alarms, dashboards; logs in log groups with retention; Logs Insights for queries.
- Application Signals, Synthetics canaries, RUM, SLOs and cross-account observability where the CloudWatch feature set supports them.
- CloudWatch agent for EC2 memory/disk; Container/Lambda/Database Insights for managed compute.
- OpenTelemetry is supported via OTLP endpoints; use it for vendor-neutral instrumentation.
- Alarm on user-visible symptoms and burn rate, and route to the incident owner.

### Cost and quotas

- Cost Explorer, cost-allocation tags, budgets, anomaly detection, Savings Plans and Reservations, Cost Optimization Hub.
- Quotas are regional by default unless documented otherwise; some are adjustable and increases are not instant.
- The usual AWS cost drivers: egress, NAT, cross-AZ transfer, idle capacity, snapshots/backups, and commitments.

### Resilience

- Multi-AZ protects against an AZ failure; multi-region protects against a region failure and adds replication lag and failover complexity.
- Know whether the resource is zonal, regional or global.
- Backups are not DR until restore is tested and timed.

`references/resilience-and-incident.md` expands failure-domain and rollback design.

## Correctness, security and operations

**Security**

- Least privilege, temporary credentials, federation for humans, MFA for privileged access, no root for daily work.
- Never attach AdministratorAccess to unblock a workload; scope the exact actions.
- Protect root with MFA and no access keys; lock away break-glass.
- Do not print credentials, account secrets or sensitive identifiers.

**Correctness**

- IAM is eventually consistent; verify propagation before depending on it.
- Alarm on the right metric; an alarm on a proxy can be green during an outage.
- Distinguish zonal from regional resources when claiming multi-AZ.

**Operations and cost**

- Tag for owner, environment, cost and classification.
- Test alarms and runbooks, not only create them.
- Prefer reversible changes; keep a rollback target for every production change.
- Do not quote prices.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| AccessDenied | Workload or user denied | Read principal and action; check identity policy, resource policy, boundary, SCP, RCP, session policy in order. |
| Over-privileged role | Wildcards in policy | Narrow with Access Analyzer generation; remove admin. |
| Alarm blind spot | No alarm during outage | Add symptom-based alarms and test them. |
| Alarm fatigue | Too many noisy alarms | Raise thresholds, use composite/burn-rate alarms. |
| Quota exhaustion | Deploy or scale fails | Check usage; request increase; design headroom. |
| Cost spike | Bill jumps | Trace meter by service/tag; fix the driver. |
| Single-AZ | AZ failure takes service down | Multi-AZ design; test failover. |
| Untested backup | Restore fails | Restore now to a scratch target. |
| Bad deploy | Regression | Roll back to the known target; verify. |
| Key/secret exposure | Credential leak | Rotate, revoke, audit use. |

When blocked, report the exact error, what was verified, and who can unblock.

## Verification and completion criteria

Evidence: CloudTrail events, CloudWatch metrics and alarm history, Access Analyzer findings, Quotas console output, Cost Explorer exports, failover and restore records. Record account, region, resource, time and who checked. Never present an unrun check as passed.

Complete when:

1. The effective identity and guardrails are documented, and the policy is least privilege or marked unverified.
2. Detection covers the failure modes named, with alarms and log retention.
3. Quota headroom and cost drivers are stated without invented numbers.
4. The resilience target names failure domains, RTO/RPO and the evidence for each.
5. The change has an approver, rollback target and data-loss boundary.
6. Incident ownership and escalation are named.
7. No change was applied, and the next action has an owner.

## Related first-party skills

- `aws`: family entry for account, region and cross-service reasoning.
- `aws-compute`, `aws-data`, `aws-networking`: the resources being operated.
- `security`, `security-secrets`, `security-auditing`, `security-secure-design`: control design and evidence.
- `observability`, `observability-logging`, `observability-metrics`: telemetry design beyond CloudWatch.
- `reliability`, `reliability-incident-response`, `reliability-rollback`, `reliability-disaster-recovery` (planned): SLOs, incident command, reversal and DR.
- `devops-cost`, `cloud-cost`: cost method beyond AWS meters.
- `authentication-authorization`: authorization protocol design.
- `kubernetes-operations`, `kubernetes-security`: cluster-level operations.
- `terraform-changes`, `terraform-state`: the IaC change itself.

## External recommendations

None. Operations decisions depend on the account, workload, compliance and team, so a generic external skill cannot carry the context. The first-party fallback is this skill and its references. No third-party skills or scripts are bundled.

## Sources

- AWS, What is IAM: https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html — accessed 2026-12-08.
- AWS, Security best practices in IAM: https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — accessed 2026-12-08.
- AWS, What is Amazon CloudWatch: https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html — accessed 2026-12-08.
- AWS, AWS Billing and Cost Management: https://docs.aws.amazon.com/cost-management/latest/userguide/what-is-costmanagement.html — accessed 2026-12-08.
- AWS, Service quotas: https://docs.aws.amazon.com/general/latest/gr/aws_service_limits.html — accessed 2026-12-08.
- AWS, What is AWS CloudTrail: https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html — accessed 2026-12-08.
- AWS, Well-Architected Framework (last updated 2026-11-16): https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- AWS, What is the AWS CLI (version 2): https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html — accessed 2026-12-08.

Quotas, prices and defaults change continuously. These pages were opened for this revision; no IAM change, failover or restore was executed.

## Reference map

| File | Load when |
|---|---|
| [IAM least privilege](references/iam-least-privilege.md) | You are designing or debugging policies, guardrails or AccessDenied. |
| [Observability](references/observability.md) | You are choosing metrics, alarms, logs or SLOs. |
| [Cost and quotas](references/cost-and-quotas.md) | You are investigating spend or a limit. |
| [Resilience and incident](references/resilience-and-incident.md) | You are planning for failure, a change or a rollback. |
| [Sources](references/sources.md) | You need the source register, CLI anchor or version caveats. |
