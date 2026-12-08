---
name: aws-networking
description: "Design and diagnose AWS networking: VPCs, subnets, route tables, internet and NAT gateways, security groups versus network ACLs, VPC endpoints and PrivateLink, Route 53 DNS, Elastic Load Balancing, and CloudFront. Use for reachability failures, private-versus-public path design, subnet and CIDR planning, DNS and edge decisions, and security-group review. Read-only; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aws
  category: infrastructure-devops
  kind: capability
---

# AWS networking

## Purpose and activation

Outcome: a network design or diagnosis with a stated VPC and CIDR plan, subnet and AZ layout, route for every path, explicit filtering (security groups and NACLs), DNS resolution, endpoint or private-connectivity choice, load-balancing and edge decision, and a verification method.

This capability owns the AWS network constructs. It does not own compute sizing (`aws-compute`), the data stores reached over the network (`aws-data`), IAM policy (`aws-operations`), Kubernetes network policy (`kubernetes-networking`), or protocol-level debugging outside AWS (`networking`).

Activate when:

- "Two resources in the same VPC cannot talk" or "a service cannot reach the internet".
- "Design the VPC, subnets and routing for this workload."
- "Should this be a security group or a NACL?"
- "Keep this traffic private with an endpoint."
- "Set up Route 53, a load balancer or CloudFront."
- "Plan CIDR ranges for multiple VPCs and accounts."

## When not to use

- **The task is account, region or organization structure.** Use `aws`.
- **The task is compute model or scaling.** Use `aws-compute`, even though it attaches to your subnets.
- **The task is a data store's engine, backup or key.** Use `aws-data`.
- **The task is IAM policy, logs, cost governance or incident command.** Use `aws-operations`.
- **The target is Kubernetes network policy, Service routing or CNI.** Use `kubernetes-networking`.
- **The task is application-level HTTP, TLS certificate chain or proxy behavior beyond AWS.** Use `networking` or `reverse-proxy`.
- **You are asked to change routes, security groups or delete a VPC without approval.** Stop at a reviewed plan and require confirmation.

## Project discovery

AWS network APIs are versioned per service; the AWS CLI version 2 is the current major CLI. Establish the actual topology before advising.

| Area | What to establish |
|---|---|
| VPC inventory | VPCs, CIDR blocks (IPv4/IPv6), account and region, shared VPC participants. |
| Subnets | CIDR, AZ, public or private, route table association, available IPs. |
| Routing | Route tables, local routes, internet gateway, NAT gateway, egress-only gateway, peering, transit gateway, VPN. |
| Filtering | Security groups and rules, NACLs and their ordered rules, which are attached where. |
| Endpoints | Gateway endpoints (S3, DynamoDB), interface endpoints, endpoint services, and their security groups. |
| DNS | Route 53 hosted zones (public/private), records, resolver rules, health checks, DHCP options. |
| Edge | CloudFront distribution and origins; ALB/NLB listeners and target groups. |
| Hybrid | Direct Connect, Site-to-Site VPN, Transit Gateway attachments. |
| Observability | VPC Flow Logs, Reachability Analyzer, CloudWatch metrics for NAT and ELB. |
| Change context | Environment, owner, approval, rollback. |

If credentials are unavailable, work from exported configuration and mark live claims as inferred.

## Workflow

1. **Freeze the target.** Account, region, VPC, environment and the exact resources.
2. **Map the path.** Name source, destination, protocol, port, and the direction (inbound/outbound). Reachability is a path question, not a resource question.
3. **Read routing.** For each hop, identify the route table that applies and the matching route. A missing route is the most common failure.
4. **Read filtering.** Check security groups (stateful, allow-only) and NACLs (stateless, allow and deny, ordered) on both ends.
5. **Check naming.** Does DNS resolve to the expected address, and does that address route?
6. **Choose public or private.** Prefer private subnets with endpoints; justify each public entry point.
7. **Design CIDR.** Size subnets for growth and for the services that consume many IPs (interface endpoints, load balancers, pods). Avoid overlap across VPCs you may peer.
8. **Plan the change.** Name the exact route, rule or record, the rollback, and the verification.
9. **Hand off execution.** The user applies. Do not claim a connectivity test ran.
10. **Verify.** Use Reachability Analyzer, flow logs, `dig`, load-balancer target health and a real request. Record evidence.
11. **Report.** Topology found, path analysis, change, evidence, unverified items.

### Filtering: security groups versus NACLs

| Property | Security group | Network ACL |
|---|---|---|
| Level | Resource (ENI) | Subnet |
| State | Stateful | Stateless |
| Rules | Allow only | Allow and deny |
| Evaluation | All rules considered | Ordered, lowest number first, first match wins |
| Association | Multiple per resource | One per subnet |
| Use | Primary least-privilege firewall | Coarse subnet guardrail, explicit deny |

A blocked return path is often a NACL, not a security group. The default NACL allows all; a custom NACL can silently drop ephemeral reply ports.

`references/security-groups-and-nacls.md` has the rule-level detail.

### Public, private and endpoint paths

- **Internet gateway** gives a VPC internet access; a subnet is "public" because its route table points to one.
- **NAT gateway** lets private subnets egress without inbound; it is billed per hour and per byte, and is a common cost surprise. Prefer gateway endpoints for S3 and DynamoDB, and interface endpoints for other AWS services.
- **VPC peering** connects two VPCs; it is non-transitive.
- **Transit gateway** is a regional hub for many VPCs and hybrid links.
- **PrivateLink** exposes services privately without an internet gateway, NAT, public IP, Direct Connect or VPN.

`references/vpc-and-routing.md` and `references/private-connectivity.md` expand these.

## Correctness, security and operations

**Correctness**

- Subnets are zonal; spread resources across the AZs the service supports.
- CIDRs must not overlap if the VPCs will peer or share a transit gateway.
- IPv6 and IPv4 are separate paths; check both if dual-stack.

**Security**

- Private by default. Public ingress, public databases and `0.0.0.0/0` on administrative ports are findings.
- Least-privilege security groups referencing other groups, not wide CIDRs.
- Flow logs for audit; do not log payloads.
- Do not change routes or rules to "make it work" without understanding the exposure you create.
- Never paste credentials or sensitive addresses into a report.

**Operations and cost**

- NAT gateways, inter-AZ transfer, interface endpoints, load balancer hours and CloudFront egress are the usual cost drivers.
- Keep a subnet and IP inventory; endpoint and pod density exhaust CIDRs.
- Alarm on NAT errors, ELB unhealthy hosts, and flow-log rejects where expected traffic disappears.
- Do not quote prices.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Missing route | Timeout, no response | Add the correct route in the right route table; verify both directions. |
| Security-group mismatch | Connection refused or timeout | Allow the exact port and source group; do not open the world. |
| NACL ephemeral ports | Inbound works, reply hangs | Allow the ephemeral range in the outbound/inbound NACL rules. |
| Overlapping CIDR | Peering or transit fails | Re-plan the address space before connecting. |
| DNS misconfiguration | Name resolves wrong or not at all | Check hosted zone, record, and resolver rules. |
| NAT exhaustion or cost | Egress slow or bill high | Add endpoints, reduce egress, right-size NAT. |
| Asymmetric routing | Intermittent drops | Ensure return path matches forward path. |
| Public exposure | Resource reachable from internet | Remove the route or rule, restrict the group, audit logs. |
| Load balancer unhealthy | 5xx or no targets | Check health check, SG, app readiness, AZ enablement. |

For target-health diagnosis behind a load balancer, also see the failure table in `aws-compute`; for protocol-level debugging beyond AWS, use `networking`.

## Verification and completion criteria

Evidence: Reachability Analyzer results, VPC Flow Logs, `dig`/`nslookup`, target health, CloudFront and ELB metrics, and a real request from the intended source. Record source, destination, timestamp and who ran it. Never present an unrun test as passed.

Complete when:

1. The path is stated hop by hop with the route table and filtering at each hop.
2. Subnet/AZ layout and CIDR plan are documented or the existing one is mapped.
3. Public entry points are justified, and private paths use endpoints where appropriate.
4. DNS resolution is traced to an address that routes.
5. The proposed change has a rollback and a verification step.
6. Cost drivers are named without numbers.
7. No change was applied, and the next action has an owner.

## Related first-party skills

- `aws`: family entry for account, region and cross-service reasoning.
- `aws-compute`: the workloads attached to the network.
- `aws-data`: the data stores reached over it.
- `aws-operations`: IAM, flow-log analysis, quotas and cost.
- `networking`, `reverse-proxy`: protocol-level and non-AWS path debugging.
- `kubernetes-networking`: Service routing, CNI and NetworkPolicy on clusters.
- `security`, `security-auditing`: threat framing and control evidence.
- `cloud-architecture`, `cloud-security`, `cloud-reliability`: provider-neutral design.
- `terraform`, `terraform-changes`: expressing the network change as reviewed IaC.

## External recommendations

None. Network design depends on the account, topology, compliance and workload, so a generic external skill cannot carry the context. The first-party fallback is this skill and its references. No third-party skills or scripts are bundled.

## Sources

- AWS, What is Amazon VPC: https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html — accessed 2026-12-08.
- AWS, Security groups: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html — accessed 2026-12-08.
- AWS, Network ACLs: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html — accessed 2026-12-08.
- AWS, What is Amazon Route 53: https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html — accessed 2026-12-08.
- AWS, What is AWS PrivateLink: https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html — accessed 2026-12-08.
- AWS, What is an Application Load Balancer: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html — accessed 2026-12-08.
- AWS, What is Amazon CloudFront: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html — accessed 2026-12-08.
- AWS, What is the AWS CLI (version 2): https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html — accessed 2026-12-08.

Topologies, quotas and prices change continuously. These pages were opened for this revision; no connectivity test or change was executed.

## Reference map

| File | Load when |
|---|---|
| [VPC and routing](references/vpc-and-routing.md) | You are designing or debugging subnets, route tables, gateways, peering or transit. |
| [Security groups and NACLs](references/security-groups-and-nacls.md) | You are reviewing filtering rules or a blocked path. |
| [DNS and edge](references/dns-and-edge.md) | You are working on Route 53, load balancers or CloudFront. |
| [Private connectivity](references/private-connectivity.md) | You need endpoints, PrivateLink, or hybrid links. |
| [Sources](references/sources.md) | You need the source register, CLI anchor or version caveats. |
