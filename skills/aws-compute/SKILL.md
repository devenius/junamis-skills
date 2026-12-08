---
name: aws-compute
description: "Choose and operate AWS compute: EC2 instances, ECS and Fargate containers, and Lambda functions, with Auto Scaling, load balancing, AMIs and container images, VPC and security-group attachment, and cost/operations trade-offs. Use when selecting a compute model, sizing or scaling it, attaching it to a network or load balancer, or diagnosing unhealthy targets, cold starts, capacity limits and scaling churn. Read-only; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aws
  category: infrastructure-devops
  kind: capability
---

# AWS compute

## Purpose and activation

Outcome: a compute decision with a named runtime model, instance or task sizing, scaling policy, load-balancing and network attachment, identity, image source, cost driver and failure plan, backed by read-only evidence.

This capability owns EC2, ECS (including Fargate and ECS Managed Instances), Lambda, EC2 Auto Scaling, Elastic Load Balancing attachment, AMIs and container images, and the VPC/security-group wiring that compute needs. It does not own the broader account model (`aws`), the database tier (`aws-data`), VPC design beyond attachment (`aws-networking`), or IAM policy design beyond the workload role it needs (`aws-operations`).

Activate when:

- "Should this be EC2, ECS/Fargate or Lambda?"
- "Our service is slow or expensive; help me size and scale it."
- "Targets are unhealthy behind the load balancer."
- "Lambda is timing out or throttling."
- "The Auto Scaling group is flapping or not keeping up."
- "We need a new AMI or want to move to containers."

## When not to use

- **The task is account, region or organization structure.** Use `aws`.
- **The task is data stores, backups or lifecycle.** Use `aws-data`.
- **The task is VPC topology, security-group policy design, DNS or the edge.** Use `aws-networking`; this skill consumes the subnet and security-group you attach to.
- **The task is IAM least privilege, cost governance, alarms or incident command.** Use `aws-operations`; this skill names the role and metrics it needs.
- **The target is a Kubernetes cluster.** Use `kubernetes` and its children; EKS workload contracts are theirs.
- **The task is the container image internals.** Use `docker-images`; this skill consumes an image identity.
- **The task is application code.** Use the owning language or framework skill.
- **You are asked to terminate, resize, deploy or scale without approval.** Stop at a reviewed plan and name the exact change.

## Project discovery

AWS compute services are versioned by API, not by a single product version; the AWS CLI version 2 is the current major CLI. Record what actually exists before advising.

| Area | What to establish |
|---|---|
| Compute inventory | EC2 instances, ASGs, ECS clusters and services, Lambda functions, and their regions and environments. |
| Runtime model | Instance type or task size, CPU/memory, architecture, GPU, operating system or container runtime, Lambda runtime and memory. |
| Scaling | ASG min/desired/max, scaling policies, ECS service autoscaling, Lambda concurrency and provisioned concurrency. |
| Load balancing | Target groups, listeners, health checks, algorithm, cross-zone setting, and which AZs are enabled. |
| Network attachment | VPC, subnet(s), route to NAT or endpoints, security groups, and whether the workload is public or private. |
| Identity | Instance profile, ECS task role and execution role, Lambda execution role, and what each is allowed to do. |
| Images | AMI owner and build pipeline; container registry and image tag or digest; Lambda package or image. |
| Observability | CloudWatch metrics, alarms, logs, Container Insights or Lambda Insights, and deploy markers. |
| Cost | Purchase options (On-Demand, Savings Plans, Reserved, Spot), idle capacity, egress, and the dominant meter. |
| Change context | Environment, freeze window, approver, rollback target and data-loss boundary. |

If credentials or console access are unavailable, work from configuration and reported versions and mark every live-state claim as inferred.

## Workflow

1. **Freeze the target.** Record account, region, service, environment, and the exact resource identifiers in scope.
2. **Read the current state.** Describe instances, services, functions, ASGs, target groups and alarms. Do not infer live state from a repository file.
3. **Classify the model.** Decide whether the need is event-driven (Lambda), long-running containers (ECS), or host-level control (EC2). Use the comparison below.
4. **Size from evidence.** Use CPU, memory, latency, concurrency and queue depth from CloudWatch or reported telemetry, not a guess.
5. **Design scaling.** Choose target-tracking, step or scheduled policies; set min/desired/max and cooldowns; define scale-in protection where state matters.
6. **Attach the network and load balancer.** Name subnets, security groups, listener, target group, health check and deregistration delay.
7. **Name identity.** Specify the least role the workload needs, and separate execution role from task role for ECS.
8. **Plan the rollout and rollback.** State the strategy (rolling, blue/green, canary), observation window, stop condition and rollback target.
9. **Hand off execution.** The user applies changes. Do not claim a deploy, scale or probe test ran unless its output was observed.
10. **Verify by evidence.** Ask for service events, target health, alarm state, logs and a real request. A `RUNNING` task or `Active` function is not proof of a working path.
11. **Report.** Return the model chosen, evidence, cost and operations trade-offs, what was not checked, and remaining risk.

### Choosing the compute model

| Requirement | Lean toward | Trade-off |
|---|---|---|
| Event or HTTP handler, spiky or low volume, want zero server management | Lambda | Per-invocation duration and concurrency limits; cold starts; execution environment reuse is not state. |
| Long-running container service, small team | ECS on Fargate | No host patching, but per-task pricing and less host control. |
| Container service where cost or custom hardware matters | ECS on EC2 | You manage cluster capacity and patching; ASG integration needed. |
| Specialized instance, licensed OS, GPU, persistent host | EC2 | You own the guest OS, patching, and scaling. |
| Batch or sporadic job | Lambda for short jobs; ECS or EC2 for long ones | Match maximum duration to the service limit. |

`references/compute-selection.md` expands this with cost and operations axes.

### Scaling and load balancing

- **Target tracking** is the default for steady services: pick a metric that reflects saturation (CPU, request count, queue depth), not a proxy that can be gamed.
- **ASG health checks** must include the load balancer check when traffic matters; EC2-only health can keep an unhealthy instance in service.
- **Balance across AZs** and enable cross-zone load balancing deliberately; cross-zone traffic has a cost.
- **Lambda** scales by concurrency; reserve or provision concurrency to protect downstreams, and use a queue to absorb bursts.
- **Cooldowns and warm-up** prevent flapping but slow reaction; tune with evidence.

`references/scaling-and-load-balancing.md` covers policies, health checks and failure patterns.

## Correctness, security and operations

**Correctness**

- Match instance architecture (x86/ARM) to the AMI and container image.
- Confirm the Lambda runtime is supported and the package matches the runtime.
- Verify the target group's health check path returns success, not merely that the port is open.

**Security**

- Workloads use roles, not embedded keys. Keep ECS execution role (pull/log) separate from task role (application).
- Private subnets by default; a public IP on a compute resource is a finding unless justified.
- Restrict security groups to specific sources; do not widen to `0.0.0.0/0` to fix a failing integration.
- Patch the guest OS on EC2; on Fargate and Lambda the platform is managed but the image and code are yours.
- Never print secrets or sensitive identifiers.

**Operations and cost**

- Right-size before committing: use metrics to choose instance or task size, then purchase commitments.
- Spot is cheap but interruptible; use it for fault-tolerant work and mix purchase options.
- Idle minimums, NAT egress and cross-AZ traffic are common cost drivers; trace them.
- Set alarms on saturation, error rate, throttles and queue age, not only on CPU.
- Do not quote prices; confirm current rates in the console.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Unhealthy targets | Targets fail health checks | Check port, path, security group, and application readiness; do not just lengthen the grace period. |
| Cold starts | Lambda latency spikes | Provision concurrency, trim the package, warm critical paths, or move to a long-running model. |
| Throttling | Lambda concurrency errors or ECS task limits | Reserve concurrency, raise quotas, add a queue, reduce fan-out. |
| Scaling churn | ASG or service scales in and out | Widen cooldowns, use a better metric, add scale-in protection. |
| Image mismatch | Task or instance fails to start | Confirm architecture, tag or digest, and registry permissions. |
| Role misconfiguration | `AccessDenied` from the workload | Read the principal and action; check the exact role and policy. |
| Network gap | Timeouts to a dependency | Check route, NAT, endpoint, security group and DNS. |
| Cost spike | Bill jumps after change | Trace the meter: tasks, NAT, cross-zone, idle instances. |

`references/failure-modes.md` has the deeper diagnostic paths.

## Verification and completion criteria

Verification is read-only evidence: `describe` output, target health, CloudWatch metrics and logs, service events, and a real request. Record the account, region, resource, time and who checked. Never present an unrun check as passed.

Complete when:

1. The compute model is chosen with a named constraint and the alternative is stated.
2. Sizing, scaling policy, load-balancing attachment and network placement are specified or marked unverified.
3. The workload identity is named and is least privilege for what it does.
4. The image or AMI source and architecture are identified.
5. Rollout and rollback are described, including the data-loss boundary.
6. Cost and operations trade-offs are explained without invented numbers.
7. No change was applied, and the next action has an owner.

## Related first-party skills

- `aws`: family entry for account, region and cross-service reasoning.
- `aws-networking`: VPC, subnets, security groups, load balancers and DNS design.
- `aws-data`: the data store the workload reads and writes.
- `aws-operations`: IAM least privilege, CloudWatch, quotas, cost and incident response.
- `aws-compute`'s siblings: `aws-data`, `aws-networking`, `aws-operations`.
- `kubernetes`, `kubernetes-workloads`, `kubernetes-operations`: cluster-based workload operation.
- `docker`, `docker-images`, `docker-security`: image build and trust.
- `cloud-architecture`, `cloud-cost`, `cloud-reliability`: provider-neutral design, cost and resilience.
- `terraform`, `terraform-changes`: expressing the compute change as reviewed IaC.
- `reliability-rollback`, `reliability-incident-response`: rollback and incident command.

## External recommendations

None. Compute choices depend on the workload, account, region, tier and team, so a generic external skill cannot carry the context. The first-party fallback is this skill and its references. No third-party skills or scripts are bundled; any AWS sample is an unpinned dependency to review for source, license and version.

## Sources

- AWS, What is Amazon EC2: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/concepts.html — accessed 2026-12-08.
- AWS, What is Amazon ECS: https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html — accessed 2026-12-08.
- AWS, What is AWS Lambda: https://docs.aws.amazon.com/lambda/latest/dg/welcome.html — accessed 2026-12-08.
- AWS, What is Amazon EC2 Auto Scaling: https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html — accessed 2026-12-08.
- AWS, What is an Application Load Balancer: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html — accessed 2026-12-08.
- AWS, What is the AWS CLI (version 2): https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html — accessed 2026-12-08.

Service limits, defaults and prices change continuously. These pages were opened for this revision; no AWS deploy, scale or probe was executed.

## Reference map

| File | Load when |
|---|---|
| [Compute selection](references/compute-selection.md) | You are choosing EC2, ECS or Lambda and weighing cost and operations. |
| [Scaling and load balancing](references/scaling-and-load-balancing.md) | You are designing or debugging scaling policies, health checks or target groups. |
| [Images and networking](references/images-and-networking.md) | You need AMI, container image, VPC attachment, security group or identity details. |
| [Failure modes](references/failure-modes.md) | A target is unhealthy, a function throttles, or scaling misbehaves. |
| [Sources](references/sources.md) | You need the source register, CLI anchor or version caveats. |
