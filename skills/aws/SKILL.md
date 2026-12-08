---
name: aws
description: "Select and reason about AWS as a family entry point: account, organization and region model, shared responsibility, IAM boundaries, service categories, and routing to aws-compute, aws-data, aws-networking and aws-operations. Use for a broad or unclassified AWS task, an account or region decision, a cross-service design, or when you must decide which AWS capability or cross-domain skill owns the work. Read-only; the user changes and applies."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aws
  category: infrastructure-devops
  kind: framework
---

# AWS

## Purpose and activation

Outcome: an AWS decision whose account, organization path, region, service set, shared-responsibility split, identity boundary and cost owner are known; whose failure and quota boundaries are named; and whose next step is routed to one AWS child or cross-domain capability.

This is the family entry point. It owns reasoning that spans the four children: the account and organization model, regions and Availability Zones, the shared-responsibility split, IAM boundaries, service categories, and selection among `aws-compute`, `aws-data`, `aws-networking` and `aws-operations`. It does not re-teach their procedures.

Activate when:

- The AWS task is broad, multi-service or not yet classified: "review our AWS estate", "which account should this go in", "is this the right AWS service".
- You must establish the account, organization, region or Availability Zone boundary before any design or change.
- A request mixes compute, data, network and operations concerns and must be split before work starts.
- You must decide whether the work belongs to an AWS child, to `cloud`, `kubernetes`, `terraform`, `docker` or `security`, or to none of them.

## When not to use

- **The task is one AWS capability.** Use `aws-compute` for EC2/ECS/Lambda and scaling, `aws-data` for S3/RDS/Aurora/DynamoDB/ElastiCache and backups, `aws-networking` for VPC, security groups, Route 53, load balancers, CloudFront and private connectivity, `aws-operations` for IAM, CloudWatch, quotas, cost and incident response.
- **The task is provider-neutral cloud method.** Use `cloud` and its children when the question is not AWS-specific.
- **The target is a Kubernetes cluster or its workloads.** Use `kubernetes` and its children; AWS-specific cluster provisioning stays here or with `aws-compute`.
- **The change is expressed as Terraform, OpenTofu, Pulumi or CloudFormation and needs plan review.** Use `terraform-changes` and `terraform-state`, or `devops-infrastructure` for the vendor-neutral review.
- **The task is a container image.** Use `docker-images`; this family consumes image identities.
- **The task is application code, a CI/CD pipeline, or a database engine migration.** Use the owning application, `devops-*` or `database*` skill.
- **Procurement or contract negotiation is the request.** Out of scope.
- **The request is to change IAM, networks, data or resources now.** This skill is read-only; the user performs the change.

## Project discovery

AWS APIs, IAM policy language, quotas, service tiers and pricing change continuously and have no useful global version anchor. The AWS CLI version 2 is the current major version of the AWS CLI; the exact patch release changes frequently, so record `aws --version` rather than asserting one. Record what the account and region documentation say for the service and tier in use, and mark preview behavior explicitly.

| Area | What to establish |
|---|---|
| Account and identity | The account ID, the role or user in use, the organization it belongs to, and the region configured for the session. |
| Organization model | Management account, member accounts, OUs, SCPs and RCPs, delegated administrators and where guardrails sit. |
| Region and zones | Primary and secondary regions, the Availability Zones available to the service, data-residency constraints, and whether the service is zonal, regional or global. |
| Service inventory | Compute, storage, database, network, identity, integration and observability services in use, and whether they are managed or self-hosted. |
| Shared responsibility | Which controls AWS operates, which the customer must configure and evidence, and which are inherited for each service. |
| Identity | Workforce federation, workload roles, break-glass access, long-lived keys, and who owns each. |
| Network | VPCs, CIDR allocation, public and private subnets, NAT and egress, endpoints, DNS, load balancers and hybrid links. |
| Quotas and cost | Usage against account and region quotas, billing account, cost-allocation tags, top meters and commitments. |
| Acceptance | The measurable outcome, the decision owner, the change window and what must be true before work is complete. |

Do not infer the account or region from a resource name. If credentials or console access are unavailable, record the gap and treat configuration statements as claims to verify.

## Workflow

1. **Discover the estate.** Identify the account, organization path, region, services in use, quota position, identity model and cost owner. Prefer read-only console, CLI or API reads; never mutate to "check".
2. **Establish the shared-responsibility split.** For each service model, list AWS controls, customer controls and inherited controls. Separate "security of" the cloud from "security in" the cloud.
3. **Classify the request.** Decide whether it is compute, data, networking, operations, or genuinely family-level. A request that spans several is split before work starts.
4. **Bound the blast radius.** Name the account, region and environment the decision may affect, and confirm whether production, shared services or customer data are in scope.
5. **Apply the baseline once.** Check workload identity, private-by-default networking, encryption, tagging, backup and retention, logging and quota headroom. Record exceptions rather than silently accepting them.
6. **Select the child and cross-domain skills.** Use the tables below; load one child for execution and add another only when evidence crosses the boundary.
7. **Hand off with evidence.** Return the discovered model, the decision, the child selected, the risks, the unverified items and the owner of the next action. Do not claim a query, plan, apply or migration ran.

### Service categories

| Category | AWS examples | Family-level question | Deeper owner |
|---|---|---|---|
| Compute | EC2, ECS with Fargate, Lambda, EC2 Auto Scaling | What runtime isolation is needed, and who patches the OS? | `aws-compute` |
| Storage | S3, EBS, EFS, backup vaults | What access pattern, durability and retrieval time does the data need? | `aws-data` |
| Database and cache | RDS, Aurora, DynamoDB, ElastiCache | What consistency, scale and engine lock-in are acceptable? | `aws-data`, `database*` |
| Network | VPC, subnets, route tables, security groups, Route 53, ELB, CloudFront, PrivateLink | Which paths are public, private or inspected, and where is egress? | `aws-networking`, `networking` |
| Identity and governance | IAM, Organizations, IAM Identity Center, CloudTrail | Who or what is the principal, and how long does its credential live? | `aws-operations`, `security*` |
| Integration | SQS, SNS, EventBridge, API Gateway | Is the contract synchronous, at-least-once or event-driven? | `cloud-architecture`, `aws-compute` |

### Shared responsibility in brief

AWS is responsible for the infrastructure that runs its services; the customer is responsible for data classification, access policy, configuration and the guest layer the service leaves exposed. The split follows the service, not only the model label: a managed database may patch the engine while leaving parameter groups, public access, encryption keys, backup retention and IAM to you. Read the service's own documentation before asserting a boundary; `references/responsibility-and-iam.md` expands this.

### Selecting the child capability

| Task | Load |
|---|---|
| Choose EC2, ECS/Fargate or Lambda; size, scale, balance or attach networking | `aws-compute` |
| Choose S3, RDS, Aurora, DynamoDB or ElastiCache; design backups, encryption, lifecycle or consistency | `aws-data` |
| Design VPC, subnets, routing, security groups, NACLs, endpoints, DNS, load balancers or CloudFront | `aws-networking` |
| Design IAM least privilege, observability, quotas, cost controls, resilience or incident response | `aws-operations` |
| Provider-neutral design, cost, security or reliability model | `cloud-architecture`, `cloud-security`, `cloud-reliability`, `cloud-cost` |
| Cluster and workload operation | `kubernetes*` |
| Reviewable infrastructure change | `terraform*`, `devops-infrastructure` |
| Image build | `docker*` |
| Threat framing, secrets or authorization protocol | `security*`, `authentication*` |

## Correctness, security and operations

**Correctness**

- Discovery precedes advice. The account, region, service tier and quota position change the answer more than a generic best practice does.
- Distinguish zonal, regional and global resources. Multi-AZ is not multi-region, and a global control plane does not make the data plane global.
- Availability Zone support varies by region and service. Verify it; do not assume three zones or identical features everywhere.

**Security**

- Read-only by default. The user changes IAM, networks, data and resources.
- Know the shared-responsibility split before claiming a control is inherited.
- Keep human identity, workload identity and break-glass access separate. Prefer short-lived federated credentials over long-lived keys.
- Private by default: public ingress, public storage, public database endpoints and unrestricted administrative ports are findings, not options to defer silently.
- Never print credentials or sensitive resource identifiers in a report.

**Operations and cost**

- Prefer one account per environment or blast-radius boundary, with central guardrails and delegated administration.
- Tag for owner, environment, cost and data classification; unlabelled resources have no accountable owner.
- Quotas are availability limits: a design that cannot scale past a quota is a capacity finding, not a mystery outage.
- Cloud cost is a design property: egress, NAT, cross-zone traffic, idle minimums and commitment coverage are decided before the bill arrives. Do not quote prices; route billing analysis to `aws-operations` and `cloud-cost`.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong account or region | A resource appears somewhere unexpected | Stop; identify the owning account and region; plan a controlled move rather than duplicating blindly. |
| Assumed shared responsibility | A control is believed inherited but the service leaves it to the customer | Read the service docs, assign the control to an owner and add evidence. |
| Zone assumption | A design claims multi-AZ but the service or tier is zonal | Verify support per region and tier; change placement or document the single-zone risk. |
| Quota exhaustion | Deployment or scaling fails at a limit | Check usage and adjustable quotas; request an increase through the owner; design headroom. |
| Public exposure | Storage, database or admin endpoint is internet-reachable | Treat as a security finding; stop, narrow access, involve `aws-operations` and `security`. |
| Static credentials | Long-lived keys in code, CI or images | Replace with workload roles or federation; rotate and remove the old key. |
| Unverified claim | "The query showed…" with no query, account or date | Withdraw it; state what was inspected, by whom and when, or mark it unverified. |

When blocked, report the missing access, account, region or owner decision; do not fill the gap with a plausible-looking number. `references/failure-modes.md` has the deeper diagnostic table.

## Verification and completion criteria

Verification is read-only evidence: console or API output, exported configuration, AWS documentation, quota pages and billing exports. Record the account, region, service, date and who performed the check. Never present an unrun query as passed.

Complete when:

1. Account, organization path, region, environment and service inventory are stated.
2. The shared-responsibility split is named for the services in scope, and compute, data, network, identity, quota and cost baselines have evidence or are listed as unverified.
3. The request is routed to exactly the AWS child or cross-domain skills it needs, with a reason.
4. Security findings such as public exposure, static credentials or missing encryption are surfaced, not deferred.
5. No IAM, network, data or resource change was performed, and the next action has an owner.
6. Remaining risk, assumptions and missing evidence are written down.

## Related first-party skills

- `aws-compute`, `aws-data`, `aws-networking`, `aws-operations`: the four children. Load one per task and treat them as ready.
- `cloud`, `cloud-architecture`, `cloud-security`, `cloud-reliability`, `cloud-cost`: provider-neutral method when the task is not AWS-specific.
- `kubernetes` and its children: cluster and workload operation once the AWS control plane exists.
- `terraform`, `terraform-state`, `terraform-changes`, `devops-infrastructure`: reviewable infrastructure change.
- `docker`, `docker-images`: image build and identity.
- `security`, `security-secrets`, `security-auditing`: threat framing, secret handling and control evidence.
- `networking`, `reliability`, `reliability-incident-response`, `observability`: deeper network, resilience and telemetry work.

## External recommendations

None. AWS decisions depend on the account, organization, region, service tier, contract and data classification, so a generic external skill or template cannot carry the necessary context. The first-party fallback is this skill and its references. No third-party skills, policies, templates or scripts are bundled. Any AWS sample or template is an unpinned dependency: review its source, license, scope and version before use.

## Sources

- AWS, Global infrastructure (Regions and Availability Zones): https://docs.aws.amazon.com/whitepapers/latest/aws-overview/global-infrastructure.html — accessed 2026-12-08.
- AWS, Shared Responsibility Model: https://aws.amazon.com/compliance/shared-responsibility-model/ — accessed 2026-12-08.
- AWS, Organizations terminology and concepts: https://docs.aws.amazon.com/organizations/latest/userguide/orgs_getting-started_concepts.html — accessed 2026-12-08.
- AWS, What is IAM: https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html — accessed 2026-12-08.
- AWS, Security best practices in IAM: https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — accessed 2026-12-08.
- AWS, What is the AWS CLI (version 2): https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html — accessed 2026-12-08.
- AWS, Well-Architected Framework (last updated 2026-11-16): https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.

AWS services, quotas, tiers and defaults change continuously. These pages were opened for this revision; no AWS query, plan, apply or migration was executed.

## Reference map

| File | Load when |
|---|---|
| [Service selection](references/service-selection.md) | You are classifying an AWS service or comparing managed and self-hosted options. |
| [Responsibility and IAM](references/responsibility-and-iam.md) | You must assign AWS, customer and inherited controls, or reason about identity boundaries. |
| [Child selection](references/child-selection.md) | You know the AWS concern but not which child or cross-domain skill owns it. |
| [Failure modes](references/failure-modes.md) | An account, region, quota, exposure or ownership failure is in front of you. |
| [Sources](references/sources.md) | You need the source register, the CLI version anchor or the version boundaries. |
