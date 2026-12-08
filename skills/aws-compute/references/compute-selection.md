# Choosing an AWS compute model

## Decision table

| Axis | EC2 | ECS (Fargate) | Lambda |
|---|---|---|---|
| Unit of work | Virtual server | Container task/service | Function invocation |
| OS management | You patch the guest | Platform manages host | Managed |
| Scaling | ASG policies | Service autoscaling | Automatic concurrency |
| Idle cost | Pay while running | Pay per task while running | Pay per invocation |
| Long-running work | Unlimited | Unlimited | Bounded by invocation limits |
| Custom kernel, GPU, licensed OS | Yes | Limited | No |
| Operational burden | Highest | Medium | Lowest |
| Best fit | Specialized hosts, steady load, full control | Standard container services | Event and HTTP handlers, spiky load |

## Cost reasoning (no prices)

Do not quote rates. Reason about the drivers:

- **Idle minimums**: EC2 and Fargate pay while capacity exists; Lambda scales to zero. A steady low-traffic service can be cheaper on Lambda, a saturated service cheaper on owned capacity.
- **Utilization**: high sustained utilization favors committed EC2 capacity; bursty demand favors per-use models.
- **Egress and NAT**: all three pay for data leaving the network; Lambda and Fargate avoid some host overhead but not NAT.
- **Operations labor**: patching, AMIs and cluster capacity are real costs even when the compute bill is small.

## Operations reasoning

- Lambda minimizes patching but hides cold starts and concurrency limits; instrument it.
- Fargate removes host patching but still requires image hygiene, task sizing and service autoscaling.
- EC2 gives control and requires OS patching, AMI pipelines and capacity management; use Auto Scaling and instance refresh.

## Containers: ECS capacity options

- **Fargate** – serverless, no host management.
- **EC2** – you manage the cluster's instances via ASG.
- **ECS Managed Instances** – AWS handles provisioning, patching and scaling of the underlying instances while you keep instance-type choice.
- **ECS Anywhere** – register external/on-premises instances.

## Lambda primitives

Lambda documents Event Functions (request/event handlers), Web Functions (HTTP servers on a port) and MicroVMs (longer-lived isolated environments). Choose by workload shape and check the current duration and concurrency limits on the official page rather than assuming them.

## Anti-patterns

- Choosing Lambda for a long-running, steady, memory-heavy process.
- Choosing EC2 for a small team with no patching capacity.
- Sizing by intuition instead of metrics.
- Buying commitments before right-sizing.
