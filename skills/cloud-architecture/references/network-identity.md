# Network and identity

The network defines reachability and failure domains; identity defines who can use them. Design both before selecting services, because retrofitting a CIDR plan or a principal model is expensive.

## When to load this reference

Load when designing or reviewing VPC/VNet layout, subnets, egress, private service access, DNS, load balancing, hybrid connectivity, or the workload and human principal model.

## Network layers

| Layer | Decision | Default |
|---|---|---|
| Address space | CIDR blocks per environment, region and account or project | Non-overlapping, sized for growth, documented centrally |
| Subnets | Public ingress, private application, private data, management | Separate tiers; no data subnet with a route to the internet |
| Routing | Local, peering, transit or hub-and-spoke | Explicit routes; no transitive surprise |
| Egress | NAT gateway, egress-only gateway, firewall or proxy | Known public IP set, logged, with a quota and cost owner |
| Ingress | Load balancer, API gateway or edge service | TLS terminates at a named, managed point |
| Private service access | Private endpoint or private link for data and platform services | Preferred over public endpoints |
| DNS | Provider private zones, public zones and resolver rules | One owner per zone; TTL and failover understood |
| Hybrid | Dedicated interconnect or site-to-site VPN | Redundant paths with routing failover |
| Inspection | Firewall, IDS/IPS or egress proxy | Placed on the path, not beside it |

Questions:

1. Which subnets have a route to the internet, and what lives in them?
2. Which services are reached over private endpoints, and which still use public endpoints?
3. Where does egress leave, what public addresses does it use, and who is the cost owner?
4. Which CIDR blocks overlap with partners, acquisitions or on-premises?
5. What happens to the path when one zone, one link or one NAT gateway fails?
6. Who owns each DNS zone and certificate, and when does it expire?

## CIDR planning

- Allocate by environment and region, with room for growth and a reserved block for future peering.
- Do not reuse a range across environments that may later connect.
- Record the allocation in one place, with owner and purpose.
- Overlap discovered late forces NAT, re-addressing or a private-connectivity workaround; all are more expensive than planning.
- Reserve addresses for load balancers, endpoints, gateways and failover.

## Identity model

| Principal | Mechanism | Credential lifetime | Notes |
|---|---|---|---|
| Employee | Workforce SSO federation, group or role assignment, MFA | Session-bound | Joiners, movers and leavers follow the identity provider |
| Application in cloud | Attached workload identity or instance role | Short-lived, rotated by platform | No key in image or config |
| CI/CD pipeline | OIDC federation with issuer, audience and subject restriction | Short-lived per job | Separate plan and apply roles |
| Cross-account service | Role assumption or service-account impersonation | Short-lived | Narrow trust policy and external ID where supported |
| Third party | Time-boxed external role or guest identity | Time-boxed | Audited, scoped and reviewed |
| Break-glass | Separate emergency principal | Time-boxed, alerted | Not used for daily work |

Rules:

- One workload, one identity. Sharing an identity across services destroys attribution and least privilege.
- Prefer federation and role assumption over static keys. A key that must exist has an owner, a rotation date and a detection path.
- Separate human administration from workload runtime identity.
- Do not put secrets in environment variables baked into images, in DNS TXT records or in diagram annotations.
- Identity *selection* ends here; least-privilege policy, tenant isolation, key custody and audit belong to `cloud-security`.

## Topology patterns

| Pattern | Use when | Cost or risk |
|---|---|---|
| Single VPC/VNet, multiple subnets | Small environment with clear subnet boundaries | Blast radius is the whole network |
| Hub-and-spoke with transit | Shared egress, inspection and services across accounts | Transit cost and a shared failure domain |
| Shared VPC/VNet | Central network team, delegated workload projects | Ownership and quota coordination |
| Peered VPCs | A few networks with direct needs | Non-transitive; CIDR overlap blocks it |
| Private endpoint per service | Data services must not traverse the internet | Endpoint cost and per-zone placement |
| Multi-region active-active | A stated latency or DR driver | Data consistency, routing and cost |

## Verification

- Reachability is proven by a path trace or connection test from the actual source, not by reading a route table alone.
- Public exposure is proven by an external check, not by the absence of a rule.
- DNS resolution is proven from the workload's resolver, including search domains and split-horizon behaviour.
- Identity is proven by assuming the role or identity and observing the effective permissions, not by reading the policy alone.
- Certificate expiry and trust chain are checked before cutover.

## Failure points

- Overlapping CIDRs discovered during a merger or hybrid connection.
- A data subnet with an unintended default route to the internet.
- Egress through a single NAT gateway in one zone.
- A public endpoint left enabled beside a private endpoint.
- One shared identity for several workloads.
- A long-lived key created "temporarily" and never removed.
- DNS or certificate ownership unassigned before a cutover.

## Sources

- AWS, Well-Architected Framework: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- AWS, Shared Responsibility Model: https://aws.amazon.com/compliance/shared-responsibility-model/ — accessed 2026-12-08.
- Microsoft, Shared responsibility in the cloud: https://learn.microsoft.com/en-us/azure/security/fundamentals/shared-responsibility — accessed 2026-12-08.
- Microsoft, Azure Well-Architected Framework: https://learn.microsoft.com/en-us/azure/well-architected/what-is-well-architected-framework — accessed 2026-12-08.
- Google Cloud, Resource hierarchy: https://cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy — accessed 2026-12-08.
- Google Cloud, Service account overview: https://cloud.google.com/iam/docs/service-account-overview — accessed 2026-12-08.
