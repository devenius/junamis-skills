# Topology and trust zones

## When to load this reference

Load this when the question is "can traffic get from A to B, and should it?" rather than "which protocol field is wrong?". It gives the family-level model; `networking-topology` owns the full procedure for CIDR, routing tables, NAT and segmentation, while `networking-mesh-vpn` owns overlay identity, policy, subnet routers and exit nodes.

## 1. Addresses, networks and routes

- An address identifies an interface; a prefix (`192.0.2.0/24`) identifies a network. A host decides "on-link or gateway" by comparing the destination with each route's prefix using longest-prefix match.
- The default route (`0.0.0.0/0`, `::/0`) is the fallback. More specific routes win regardless of order in the table.
- Private ranges (RFC 1918: `10/8`, `172.16/12`, `192.168/16`; IPv6 unique-local `fc00::/7`) are not globally routable. Overlapping ranges between networks are a common cause of "it works from the office but not the VPN".
- Asymmetric routing (different forward and return paths) breaks stateful firewalls and NAT that only see one direction.

## 2. NAT

| Type | What it changes | Consequence |
|---|---|---|
| SNAT / masquerade | Rewrites source address on egress | Return traffic must pass the same stateful device; connection tracking is a capacity limit. |
| DNAT / port forwarding | Rewrites destination | The service sees the proxy or gateway as the client unless headers are preserved. |
| Double NAT | Two translation layers | Hard to reason about, breaks some protocols and inbound services. |
| CGNAT | Provider-level translation | No stable inbound reachability; shared address space. |

NAT is not a security boundary by itself. A stateful firewall that happens to be doing NAT is; do not treat "it is behind NAT" as isolation.

## 3. VPN and mesh

- **Site-to-site VPN** joins two networks through a gateway. Routes must be advertised and accepted on both sides; a missing return route is the classic failure.
- **Client VPN** puts a device inside a network, often with split tunnelling. "Inside" is defined by routes and DNS pushed to the client, not by the connection being up.
- **Mesh overlays (Tailscale-style)** give each node an address inside an encrypted overlay and connect peers directly where possible. Key concepts: tailnet, node, MagicDNS, subnet router (advertises a private CIDR), exit node (routes internet traffic), and access policy (ACLs/grants). A subnet router is a gateway, so its own firewall and IP forwarding state matter.
- Overlay addresses are private to the tailnet. A name resolving to an overlay address is unreachable without the overlay client.
- Access policy is the authorization boundary. Reachability through the overlay does not imply permission.

## 4. Zones and segmentation

A trust zone groups systems with the same sensitivity and the same allowed peers. Typical zones: public edge, application, data, management, build, user devices, partner.

For each pair of zones record: allowed direction, port and protocol, who authorizes, and how it is enforced (security group, network policy, firewall, ACL). Default deny plus explicit allow is easier to audit than exceptions to an allow-all.

- Ingress is traffic entering a network; egress is traffic leaving. Egress filtering is often neglected and matters for exfiltration.
- East-west traffic (inside the network) is where lateral movement happens. Segmentation is a security control, not only a topology choice.
- A load balancer sits between a client-facing zone and one or more backend zones. Its placement decides where TLS terminates and which addresses backends see.

## 5. Private services and exposure

Before calling a service private, verify:

1. It has no public address or public DNS record (check `A`, `AAAA`, `HTTPS`, and wildcard records).
2. The only path is a documented gateway (VPN, mesh, bastion, private link).
3. The gateway's policy restricts who can reach it, not just whether the overlay is up.
4. The service's own bind address is not `0.0.0.0` on a host that has a public interface.
5. Egress from the service cannot reach more than it needs.

"Private" is a property of the whole path, not of one DNS record.

## 6. Discovery commands (read-only)

```bash
ip -br addr                 # addresses per interface
ip route                    # routing table, default gateway
ip route get 203.0.113.10    # which route would be used
ip neigh                    # neighbour/ARP cache
resolvectl status           # per-interface DNS when systemd-resolved is present
tailscale status            # mesh peers when Tailscale is installed
tailscale ip -4             # this node's overlay address
```

Cloud and cluster equivalents belong to `cloud`, `cloud-security` and `kubernetes-networking`; run the provider's read-only describe commands there.

## 7. Handoff signals

- Need to explain a record type or handshake: `networking-protocols`.
- Need to prove which hop fails with packets: `networking-diagnostics`.
- Need to configure a proxy or TLS termination: `reverse-proxy-*`.
- Need host-level firewall or interface changes: `linux-networking`.
- Need identity, policy or secrets: `security`, `security-secrets`.
