# VPC and routing

## Building blocks

- **VPC**: a logically isolated virtual network with a CIDR (IPv4 and optionally IPv6). Resources launch into it.
- **Subnet**: a range of IPs in the VPC, bound to one Availability Zone. "Public" means its route table has a route to an internet gateway, not that it is a special type.
- **Route table**: decides where traffic from the subnet or gateway goes. Each subnet associates with one; the VPC has a main table.
- **Internet gateway**: connects the VPC to the internet.
- **NAT gateway**: lets private subnets initiate egress without inbound internet access. Billed per hour and per byte.
- **Egress-only internet gateway**: the IPv6 equivalent for outbound-only.
- **VPC peering**: one-to-one, non-transitive.
- **Transit gateway**: regional hub connecting VPCs, VPNs and Direct Connect.
- **VPC Flow Logs**: captures IP traffic metadata for audit and diagnosis.
- **Site-to-Site VPN**: connects to on-premises.

## Address planning

- Reserve room per subnet: interface endpoints, load balancers and container/pod IPs consume addresses fast.
- Avoid overlapping CIDRs across VPCs you may peer or attach to a transit gateway; overlap cannot be routed around easily.
- Plan AZs before subnets; a subnet lives in exactly one AZ.
- If dual-stack, plan IPv4 and IPv6 independently.

## Diagnosing reachability

1. What is the source IP and the destination IP/port?
2. Which route table applies at each end, and what is the longest-prefix match?
3. Is there a return route, or is the path asymmetric?
4. Does the destination's security group allow the source?
5. Does a NACL drop the traffic (including ephemeral reply ports)?
6. Does DNS resolve to the address you think it does?
7. Is there a NAT, endpoint or peering limit in the way?

Use Reachability Analyzer for a modeled path, then confirm with flow logs and a real request. A modeled path is not proof; a request is.

## Common designs

- **Single VPC, multiple AZs**: simple, good default for one workload.
- **Hub-and-spoke with transit gateway**: many VPCs/accounts, central inspection.
- **Shared VPC**: central network account, participant workloads.
- **Isolated private subnets plus endpoints**: no NAT, lowest exposure, requires endpoints for every AWS service used.

No quota numbers are asserted here; confirm VPC quotas on the official page.
