# Child and cross-domain selection

The AWS family has four ready children. Load one for execution; add another only when evidence crosses the boundary.

## Children

| Child | Owns | Typical triggers |
|---|---|---|
| `aws-compute` | EC2, ECS, Fargate, Lambda, Auto Scaling, load balancing, images, instance networking attachment | "which compute", "autoscaling is flapping", "Lambda times out", "ALB target unhealthy" |
| `aws-data` | S3, RDS, Aurora, DynamoDB, ElastiCache, backups, encryption, lifecycle, consistency | "which database", "S3 lifecycle", "Multi-AZ", "point-in-time restore" |
| `aws-networking` | VPC, subnets, route tables, security groups, NACLs, endpoints, Route 53, ELB, CloudFront, private connectivity | "cannot reach", "SG vs NACL", "private endpoint", "DNS", "CDN" |
| `aws-operations` | IAM least privilege, CloudWatch, quotas, cost controls, resilience, incident and rollback | "permission denied", "alarm", "quota", "cost spike", "rollback" |

## Cross-domain

| Concern | Load | Not this family |
|---|---|---|
| Provider-neutral architecture, cost, security or reliability | `cloud-architecture`, `cloud-cost`, `cloud-security`, `cloud-reliability` | Do not duplicate their reasoning here. |
| Kubernetes cluster or workloads | `kubernetes`, `kubernetes-networking`, `kubernetes-security`, `kubernetes-workloads`, `kubernetes-operations` | AWS only provides the control plane and node capacity. |
| Infrastructure as code | `terraform`, `terraform-changes`, `terraform-state`, `terraform-modules`, `devops-infrastructure` | The change is reviewed where it is expressed. |
| Container image | `docker`, `docker-images`, `docker-security` | AWS consumes the image. |
| Threat framing, secrets, authorization protocol | `security`, `security-secrets`, `authentication-authorization` | AWS configures the control, not the concept. |
| Networking path beyond AWS constructs | `networking`, `reverse-proxy` | Use when the hop leaves AWS or is protocol-level. |
| Incident command and rollback | `reliability-incident-response`, `reliability-rollback` | AWS ops supplies the service evidence. |

## Decision rule

If the request names an AWS service, start with the child that owns it. If the request names a goal ("make this cheaper", "make this private"), start with `aws` to classify, then route. If the request names no AWS-specific fact, do not activate this family at all.
