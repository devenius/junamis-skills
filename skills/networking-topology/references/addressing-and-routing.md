# Addressing and routing

## When to load this reference

Load this when you are planning an address space, reading a routing table, or explaining why a destination takes a particular path.

## 1. CIDR arithmetic

A prefix `a.b.c.d/n` covers `2^(32-n)` IPv4 addresses (or `2^(128-n)` for IPv6). The network address has host bits zero; the broadcast address (IPv4) has them all one.

| Prefix | IPv4 addresses | Typical use |
|---|---|---|
| /8 | 16,777,216 | RFC 1918 `10/8`, huge allocation |
| /16 | 65,536 | Large VPC or site |
| /20 | 4,096 | Environment or region |
| /24 | 256 | Subnet per zone |
| /25, /26 | 128, 64 | Small subnets |
| /30 | 4 | Point-to-point (2 usable in classic IPv4) |
| /31 | 2 | Point-to-point per RFC 3021 |
| /32 | 1 | Single host route |

Cloud subnets reserve addresses (network, gateway, broadcast, often more), so the usable count is lower than the raw size. Check the provider's rules.

### Plan rules

- Allocate by role, not by whim: region → environment → zone → subnet.
- Leave gaps between environments to absorb growth and avoid overlap.
- Never reuse a range in two places that may ever be connected by VPN or mesh.
- Document owner, purpose, gateway and reserved addresses for each subnet.
- Prefer IPv6 ULA (`fc00::/7`) or globally assigned space consistently; do not mix schemes ad hoc.

## 2. Longest-prefix match

A host consults the routing table and picks the route with the longest prefix that contains the destination. A `/24` beats a `/16` regardless of order or metric (metrics compare routes within the same prefix length). The default route is `/0`.

```bash
ip route
ip -6 route
ip route get 203.0.113.10
ip route get 2001:db8::1
```

`ip route get` prints the selected route, source address and interface: the actual decision, not a guess.

## 3. Route types

- **Connected:** derived from an interface address and prefix.
- **Static:** manually configured.
- **Dynamic:** learned by a routing protocol (OSPF, BGP, etc.).
- **Policy routes:** multiple tables or rules based on source, mark or interface. Inspect with `ip rule` and `ip route show table <n>`.
- **Overlay routes:** installed by a mesh or VPN client for peer, subnet-router or exit-node traffic.

Rules of thumb:

- The more specific route wins; a stray `/24` can override the default.
- Multiple default routes may be differentiated by metric; verify which is active.
- Asymmetric routing arises when forward and return paths differ; stateful devices then drop valid traffic.

## 4. ARP/neighbour and layer 2

```bash
ip neigh          # neighbour cache
ip -s link        # counters per interface
```

A neighbour entry in `FAILED` state indicates that the layer-2 destination does not answer. Duplicate IPs and stale ARP entries produce intermittent failures that look like higher-layer problems.

## 5. MTU

The interface MTU caps the largest packet; encapsulation (VPN, tunnels, overlays) reduces usable MTU. Path MTU discovery relies on ICMP "fragmentation needed" messages, which are often filtered. Symptoms are that small exchanges work and large ones hang.

```bash
ip link show      # mtu per interface
ping -M do -s 1472 203.0.113.10    # 1472 + 28 = 1500 (IPv4)
```

Change MTU only after evidence, and on both ends of a tunnel where applicable.

## 6. IPv6 specifics

- Every host is expected to have a link-local address (`fe80::/10`); it is not routable off-link.
- SLAAC, DHCPv6 and static assignment coexist. Record which is in use.
- Firewalls must be written for IPv6 too; permitting IPv4 only is a common gap.
- Happy-eyeballs makes a broken IPv6 path look slow rather than failed.

## 7. Evidence template

```text
Host / zone:
Command:
Output summary (destination, selected route, source, interface, gateway):
Expected path:
Actual path:
First divergence:
Unverified:
```
