# Images, networking and identity for AWS compute

## Machine images (EC2)

- An AMI packages the operating system and software for an instance. Record the AMI owner, architecture, creation date and build pipeline.
- Prefer a repeatable image pipeline (for example EC2 Image Builder) over hand-modified instances.
- Patch the guest OS: the AMI is a snapshot, not a maintenance plan.
- Architecture must match instance type (x86 vs ARM) and any compiled dependencies.

## Container images (ECS)

- Reference an immutable digest, not `latest`, for production.
- The ECS **execution role** lets the agent pull from ECR and write logs; the **task role** is what the application uses. Keep them separate and least privilege.
- Scan images and keep the base image patched; Fargate manages the host, not your image.
- Match the image architecture to the task's CPU architecture.

## Lambda packages

- Zip or container image; size and runtime must be supported. Confirm the runtime is not deprecated.
- Keep dependencies minimal to reduce cold-start time.
- Use layers for shared libraries, but beware of version drift.

## VPC attachment

- Place compute in private subnets unless public ingress is the design; use a load balancer or API front door instead of public instances.
- Subnets are zonal. For availability, spread across the AZs the service supports in that region.
- Egress needs a route: NAT gateway, egress-only internet gateway (IPv6), or a VPC endpoint for the AWS service.
- Interface endpoints keep traffic to AWS services private; gateway endpoints serve S3 and DynamoDB.

## Security groups

- Stateful, allow-only, attached to the resource. Reference other security groups as sources instead of wide CIDRs.
- Do not open administrative ports (SSH/RDP) to the internet; use a bastion, SSM Session Manager or a private path.
- One group per role of the resource, not one giant group.

## Identity

- EC2: instance profile with a least-privilege role.
- ECS: task role for the app, execution role for the platform.
- Lambda: execution role.
- Never embed access keys in images, environment files or user data.

## Observability

- EC2: CloudWatch agent for memory and disk, since basic metrics are host-level.
- Containers: Container Insights.
- Lambda: Lambda Insights, structured logs, and X-Ray or OpenTelemetry traces.
- Alarm on error rate, latency, throttles and queue age, not only CPU.
