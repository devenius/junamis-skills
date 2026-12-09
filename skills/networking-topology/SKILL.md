---
name: networking-topology
description: "Design and reason about network topology for applications. Use when planning CIDR ranges and subnets, reading routing tables, placing NAT, setting up a VPN or Tailscale-style mesh with subnet routers and exit nodes, exposing private services, defining ingress and egress, segmenting trust zones, or deciding where a load balancer sits."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: networking
  category: infrastructure-devops
  kind: capability
---

# Networking topology

## Purpose and activation

Outcome: an explicit map of addresses, routes, translation points, gateways and trust zones, with each allowed path justified and each private claim verified. This capability owns where traffic can go and who can reach what; it does not own record semantics, handshake detail or packet-level diagnosis.

Activate when:

- "Plan our VPC/VLAN addressing without overlaps across environments."
- "Why can the tailnet reach this subnet but not that host?"
- "Where should the load balancer and TLS termination sit?"
- "Is this service actually private, or only named privately?"
- "We need egress control and a way to reach management from outside."
- "How should we segment build, app, data and management traffic?"

## When not to use

- **The question is a DNS record, HTTP version, TLS extension or TCP state.** Use `networking-protocols`.
- **Something is broken now and you need packet evidence.** Use `networking-diagnostics`.
- **The subject is a proxy's routing rules or TLS configuration.** Use `reverse-proxy-routing` or `reverse-proxy-security`.
- **The subject is a host's interfaces, routes, sockets or local firewall.** Use `linux-networking`.
- **The subject is a cloud VPC, security group or provider mesh in detail.** Use `cloud` or `cloud-security`; use `networking-mesh-vpn` for Tailscale/Headscale/WireGuard setup, ACLs and control-plane detail, and `cloudflare-network` for Cloudflare edge networking.
- **The subject is pod/service/ingress networking.** Use `kubernetes-networking`.
- **The task is identity, policy or secrets rather than reachability.** Use `security`, `security-secrets` or `security-threat-modeling`.
- **You only need a broad path overview.** Use the `networking` family entry point.

## Project discovery

Establish before proposing an address plan or route.

| Area | What to find |
|---|---|
| Address space | IPv4/IPv6 ranges in use, RFC 1918 and ULA ranges, overlaps between cloud, office, VPN and lab. |
| Subnets | Prefix per environment/zone, growth headroom, gateway addresses, reserved addresses. |
| Routes | Static and dynamic routes, default gateways, multiple NICs, policy routing. |
| Translation | SNAT/DNAT points, load balancers, double NAT, CGNAT. |
| Gateways | VPN concentrators, mesh nodes, subnet routers, exit nodes, bastions, transit gateways. |
| Services | Which services are public, private or management-only; who must reach them. |
| Zones | Sensitivity levels and allowed peer relationships. |
| DNS | Private zones, split horizon, names that resolve to overlay addresses. |
| Constraints | Cloud quotas, provider limits, MTU on tunnels, change control, rollback. |

Record the command or file behind each fact. An address plan copied from another environment is an assumption.

## Workflow

1. **Inventory what exists.** Addresses, routes, gateways, translation and service exposure. Use read-only commands (`ip addr`, `ip route`, `ip route get`, `resolvectl status`, `tailscale status`, provider describe calls).
2. **Draw the current topology.** Zones as boxes, subnets inside them, gateways on the edges, and arrows for allowed flows with direction and port.
3. **Mark trust boundaries.** Every place traffic is filtered, translated, decrypted or authorized is a boundary. Say who enforces it.
4. **State the goal as reachability statements.** "Build runners may reach the package mirror on 443; the data subnet accepts app 5432 only." Avoid "better networking".
5. **Check for overlap and ambiguity first.** Overlapping CIDRs break VPN and mesh routing more often than any firewall rule.
6. **Choose the smallest structure.** Address plan, routes, one gateway per path, explicit ingress and egress. Prefer default-deny with named allows.
7. **Place the load balancer deliberately.** Decide which zone it lives in, which zone backends live in, where TLS terminates, and what the backend sees as the source address.
8. **Validate before changing.** Read the route to a destination, confirm the advertising node has forwarding enabled and a firewall that allows the forward, and dry-run where the tool supports it.
9. **Apply with rollback.** Route and firewall changes can cut access. Keep a second path, save the old configuration and agree a timed rollback.
10. **Verify from each zone.** Repeat the same reachability test from every side that matters. Record what was not tested.

### Choosing a connection pattern

| Need | Pattern | Watch |
|---|---|---|
| Reach a few services | Subnet router or bastion | Gateway firewall and forwarding; route approval |
| Reach many services, no client install | Subnet router advertising a CIDR | Overlap, MTU, HA of the gateway |
| Route all internet traffic | Exit node / VPN default route | Egress policy, DNS, performance |
| Isolate tenants or envs | Separate subnets/zones + default deny | Shared services and DNS |
| Central inspection | Transit gateway / hub-and-spoke | Asymmetry, cost, single point |
| Expose one service publicly | Edge load balancer → private backend | TLS termination point, header trust |
| Give developers access | Mesh overlay with ACLs | Identity, device posture, exit use |

## Correctness, security and operations

**Correctness**

- Longest-prefix match decides the route; the order in the table is not authoritative.
- Overlapping ranges make the same address mean different hosts in different contexts. Detect before designing.
- A gateway must have IP forwarding enabled and a firewall that permits the forwarded traffic. A route alone is not a path.
- Return routes matter as much as forward routes, especially through NAT and stateful firewalls.
- Test with `ip route get <dest>` on each host rather than reading the table alone.

**Security**

- Segmentation is a control: default deny, explicit allow, logged exceptions.
- NAT is not a security boundary; the stateful firewall beside it is.
- Private addressing is not authorization. Verify the policy at the gateway.
- Egress filtering limits exfiltration and should be part of the design, not an afterthought.
- Mesh ACLs/grants are the authority for who may use a subnet router or exit node.
- Do not widen a range to `0.0.0.0/0` "temporarily"; scope it and record an owner and expiry.
- Keep management planes on a separate zone from workload and data.

**Operations**

- Document the address plan and the owner of each range. Reserve growth space.
- Record MTU on tunnels; encapsulated traffic loses headroom.
- Plan for gateway HA or an explicit single point of failure with a recovery path.
- Keep rollback assets: previous routes, firewall rules, DNS records and gateway configuration.
- Name environments in every claim; an office-VPN result is not a production result.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| CIDR overlap | Some hosts unreachable only over VPN/mesh | Renumber or use more specific routes deliberately; document. |
| Missing return route | Connection opens, replies vanish | Add the route on the far side or fix NAT symmetry. |
| Forwarding disabled | Route exists, packets dropped | Enable `net.ipv4.ip_forward` on the gateway with owner approval. |
| Gateway firewall | Ping works, port blocked, or nothing at all | Inspect the forward chain on the gateway; scope the allow. |
| Asymmetric path | Handshake succeeds, data stalls | Trace both directions; align gateway or NAT state. |
| Overlay/DNS mismatch | Name resolves to overlay IP but no client | Confirm the client is on the tailnet; check split DNS. |
| Load balancer misplacement | Backend sees proxy IP, or TLS double-terminated | Decide termination point; preserve or strip forwarded headers. |
| MTU on tunnel | Large responses hang over VPN only | Lower MTU on the tunnel or enable correct PMTUD. |
| Unsafe change | Lost access after route/firewall edit | Second session, saved config, timed rollback, console path. |

When blocked, report which zone or gateway could not be inspected and what access would unblock it.

## Verification and completion criteria

- Current addresses, routes, translation and gateways are recorded with commands and outputs.
- Overlaps and ambiguous paths are identified or ruled out.
- The reachability statements are explicit and each has an enforcement point.
- Any mesh route is advertised, approved and usable through a gateway with forwarding and firewall allowance.
- "Private" is verified by checking public DNS records, public addresses, bind addresses and gateway policy.
- The load balancer's zone, backend zone and TLS termination point are stated.
- Changes were verified from each relevant zone with the same test.
- Rollback assets and the exact reversal are recorded.

Complete when the requester can answer: what can reach what, through which gateway, who authorizes it, how it is reversed, and what is unverified.

## Related first-party skills

- `networking` — family entry for the overall path and child selection.
- `networking-protocols` — addressing formats, DNS records and handshake behavior at each hop.
- `networking-mesh-vpn` — Tailscale, Headscale and WireGuard client setup, ACL/grants, subnet-router and exit-node configuration, DERP behaviour.
- `networking-diagnostics` — packet and reachability evidence when a path is suspected.
- `reverse-proxy`, `reverse-proxy-routing`, `reverse-proxy-security` — proxy placement, routing and TLS termination detail.
- `linux-networking`, `linux-security`, `linux` — host routes, forwarding, firewall and interface state.
- `cloud`, `cloud-security`; `aws-networking` and `cloudflare-network` — provider VPC, security group and edge configuration.
- `kubernetes-networking`, `kubernetes` — cluster, service and ingress topology.
- `security`, `security-threat-modeling`, `security-secrets` — trust-zone analysis, exposure and credentials.
- `devops-infrastructure`, `devops-environments` — provisioning and environment parity.
- `observability` and `reliability` — whether the topology is observable and resilient.

If a named skill is unavailable, use this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Topology depends on the actual address plan, provider and gateway versions, so a generic external skill cannot supply the right answer. The first-party fallback is this skill, the `networking` family and its references; provider and product documentation for the detected versions remain authoritative.

## Sources

Opened or referenced 2026-12-08. Versions are discovery targets.

- IANA, *IPv4 and IPv6 Address Space Registries* and *Service Name and Transport Protocol Port Number Registry* (2026-11-30): https://www.iana.org/assignments
- IETF, RFC 1918 (private IPv4), RFC 4193 (unique local IPv6), RFC 6890 (special-purpose ranges): https://www.rfc-editor.org/
- IETF, RFC 9293 (TCP, August 2022): https://www.rfc-editor.org/rfc/rfc9293.html
- Tailscale docs, *Subnet routers* (last validated 2026-09-29) and *Exit nodes* (2026-10-08): https://tailscale.com/docs/features/subnet-routers
- Tailscale docs, *Exit nodes quickstart* (2026-10-08): https://tailscale.com/docs/features/exit-nodes/how-to/setup
- Linux `ip-route(8)`, `ip-address(8)` from iproute2 (7.1.x observed): https://manpages.debian.org/
- nginx, *Latest News* (1.30.8 stable / 1.31.10 mainline, 2026-11-23): https://nginx.org/
- Caddy releases (2.11.9, 2026-11-05): https://github.com/caddyserver/caddy/releases
- Traefik releases (3.8.1, 2026-12-07): https://doc.traefik.io/traefik/deprecation/releases

## Reference map

| File | Load when |
|---|---|
| [Addressing and routing](references/addressing-and-routing.md) | You need CIDR math, longest-prefix match, route inspection or address-plan rules. |
| [NAT and VPN/mesh](references/nat-and-vpn.md) | You need translation models, site-to-site or client VPN, or Tailscale subnet routers and exit nodes. |
| [Segmentation](references/segmentation.md) | You are defining trust zones, ingress/egress or load-balancer placement. |
| [Failure modes](references/failure-modes.md) | A path works from one place and not another, or a change risks access. |
| [Sources](references/sources.md) | You need the registry, RFC, man page or vendor document behind a claim. |
