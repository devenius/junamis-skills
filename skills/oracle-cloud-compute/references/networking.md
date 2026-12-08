# Networking and firewalls

Load when you place an instance, design a subnet, or debug why traffic is or is not allowed.

## VCN building blocks

- **VCN**: regional private network, one or more IPv4/IPv6 CIDR blocks, /16 to /30.
- **Subnet**: AD-specific or regional (regional recommended). Each has exactly one route table, one or more security lists, and one DHCP option set.
- **VNIC**: attached to the instance; primary VNIC is created at launch and cannot be removed.
- **Gateways**: internet gateway (public in/out), NAT gateway (out only), service gateway (private to Oracle services), DRG (on-prem and cross-VCN), LPG/RPC (VCN peering).
- **Route table**: decides where traffic goes; a gateway with no route does nothing.
- **Security list / NSG**: decides what is allowed.

## Firewall model

| Model | Applies to | Use when |
|---|---|---|
| Security list | Every VNIC in a subnet | A whole subnet shares one posture |
| Network security group | Selected VNICs, up to five per VNIC | Least privilege by role; recommended in most cases |

Both use ingress and egress rules. A packet is allowed if any applicable rule allows it. Stateful rules track return traffic; do not mix stateful and stateless rules for the same flow.

Default security list facts (2026-12-08): stateful SSH ingress on port 22 from any source, ICMP path-MTU rules, and all egress. It has no RDP or ping rule. Treat that SSH rule as a finding to narrow, not a safe default.

Some resource types do not yet support NSGs; check the NSG support list before removing a security list.

## Private-by-default pattern

1. Back-end instances in a private subnet (no public IP).
2. Service gateway plus route for Object Storage and other Oracle services.
3. NAT gateway plus route for outbound patching.
4. Bastion or instance principal for admin access, not a public SSH port.
5. NSG per tier: load balancer, application, database.
6. Ingress only from the source NSG or the narrowest CIDR.

## Useful reads

```bash
oci network vcn get --vcn-id <vcn>
oci network subnet get --subnet-id <subnet>
oci network route-table get --rt-id <rt>
oci network security-list get --security-list-id <sl>
oci network nsg rules list --nsg-id <nsg>
oci network vnic get --vnic-id <vnic>
```

## Debugging order

1. Is the instance running and the VNIC attached?
2. Does the subnet have the right route table?
3. Is there a gateway in that route, and is it enabled?
4. Does the security list or NSG allow the flow in the required direction?
5. Is the instance's own OS firewall allowing it?
6. Is there a public IP (or NAT/service path) for the destination?
7. Is the destination reachable from this source at all (peering, DRG, DNS)?

Fix one layer at a time and re-test; changing several at once hides the cause.
