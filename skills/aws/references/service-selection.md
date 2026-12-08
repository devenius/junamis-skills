# Service selection for AWS

Use this when you know the workload but not which AWS service family fits. The goal is to choose the smallest set of services that meets the requirement, not the largest set that could.

## Selection order

1. **State the requirement in workload terms**: request shape, state, latency, throughput, durability, consistency, burst, compliance and team skill.
2. **Classify the primitive**: compute, storage, database, network, integration, identity or observability.
3. **Shortlist two or three services** and compare them on the axes below.
4. **Name the constraint** that breaks the tie, and the exit path if it changes.
5. **Route to the child** that owns the chosen service for configuration detail.

## Compute

| Requirement | Lean toward | Reason |
|---|---|---|
| Event or request handler, spiky or low volume, no server management | Lambda | Managed scaling and per-use billing; watch duration and concurrency limits. |
| Long-running container service, team already uses containers | ECS with Fargate | Managed orchestration without managing hosts. |
| Full host control, specialized instance type, GPU, licensed OS | EC2 | You own the guest OS and patching. |
| Steady container load where owned capacity is cheaper | ECS on EC2 | More control and potentially lower unit cost, more operations. |

Detailed trade-offs live in `aws-compute`.

## Storage and data

| Requirement | Lean toward | Reason |
|---|---|---|
| Objects, static assets, backups, data lake | S3 | Durable object storage, lifecycle and versioning. |
| Relational OLTP, familiar engine | RDS or Aurora | Managed engine operations; Aurora for its compatible distributed storage. |
| Key-value or document at scale, predictable single-digit ms | DynamoDB | Serverless NoSQL with on-demand or provisioned capacity. |
| Low-latency cache in front of a database | ElastiCache | In-memory cache, serverless or node-based. |

Detailed trade-offs live in `aws-data`.

## Network

VPC is the isolation boundary; subnets are zonal; route tables choose paths; security groups and NACLs filter; Route 53 resolves; ELB distributes; CloudFront caches at the edge; PrivateLink keeps traffic private. Detailed design lives in `aws-networking`.

## Integration and messaging

Choose synchronous HTTP when the caller needs an answer now; choose a queue when the consumer can lag; choose a topic or event bus when one event has many independent consumers. Integration topology is a `cloud-architecture` concern; the AWS services are configured with `aws-compute` or `aws-data` as appropriate.

## Anti-patterns

- Picking a service because it is newest, before stating the requirement.
- Choosing serverless for a steady, latency-sensitive workload without checking duration and concurrency limits.
- Choosing EC2 for a small team with no patching capacity.
- Treating the default VPC or the root user as a design.
- Copying an architecture diagram without checking region, tier and quota support.

## Sources

See `sources.md`. Service limits, tiers and defaults must be confirmed in the account's console or the official service page; this file intentionally states no numbers.
