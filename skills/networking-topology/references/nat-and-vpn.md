# NAT, VPN and mesh overlays

## When to load this reference

Load this when traffic must cross a translation point or a tunnel, or when you are deciding between a VPN, a mesh overlay, a subnet router and an exit node.

## 1. NAT models

| Model | Rewrites | What breaks | What to check |
|---|---|---|---|
| SNAT / masquerade | Source on egress | Return traffic must use the same stateful device; inbound services need port forwarding | Conntrack table, port exhaustion, timeout |
| DNAT / port forward | Destination | Service sees the gateway as client | Preserve headers if the proxy supports it |
| Hairpin NAT | Both, for internal clients | Clients using the public name from inside | Provider support, loopback rules |
| Double NAT | Twice | Inbound reachability, protocol helpers, MTU | Which layer owns the public address |
| CGNAT | Provider-level | No stable inbound; shared address | Whether a public address is even available |

NAT itself is not a security control. The stateful firewall doing the translation is; do not describe "behind NAT" as isolated.

Connection tracking is finite. A busy proxy or NAT gateway can drop new connections while old ones linger; check timeouts and table size.

## 2. Site-to-site VPN

Two gateways join two networks. Requirements on both sides:

- Matching tunnels (IKE/IPsec parameters, keys, certificates or PSK).
- Interesting-traffic selectors or route advertisements that cover the actual subnets.
- A return route on each side pointing at the gateway.
- Firewall rules that allow the tunnel and the inner traffic.
- No overlapping CIDRs; if they overlap, traffic for the "other" network is ambiguous.

Symptom pattern: tunnel is up, one direction works, the other does not → route or selector asymmetry.

## 3. Client VPN

A device joins a network. What "inside" means is defined by:

- Routes pushed to the client (split tunnel vs full tunnel).
- DNS pushed to the client (and whether the client accepts it).
- Client firewall and kill-switch behaviour.

A connected VPN icon proves the tunnel, not reachability. Test a specific name and port.

## 4. Mesh overlay (Tailscale-style)

A mesh overlay turns enrolled devices into a private network. From a topology view, the objects that matter are:

- **Tailnet:** the private network of enrolled devices.
- **Node:** a device with an overlay address.
- **Subnet router:** a node that advertises a physical CIDR so other nodes can reach devices that cannot run the client. It needs IP forwarding on the gateway, an approved advertisement and a firewall that permits forwarded traffic. It is a trust boundary: a compromise there reaches the advertised subnet.
- **Exit node:** a node that carries a device's internet traffic. It changes egress for everything and needs policy review, not just approval.
- **Access policy (ACLs/grants):** the authorization layer for who may reach what. Reachability is not authorization.

For client setup, Headscale control-plane configuration, WireGuard keys, ACL/grant syntax, DERP relays and the full command set, load `networking-mesh-vpn`. Keep this skill for where the overlay sits in the address plan, how its routes are approved, and how it maps onto trust zones.

Topology checks:

- Overlay addresses are only reachable with the client.
- Advertising a route is not the same as approving it, and approval is not the same as permission to use it.
- Overlapping prefixes are supported only with deliberate prefix lengths.
- DNS for the tailnet can be split so internal names go to an internal resolver.

Read-only inventory:

```bash
tailscale status
tailscale ip -4
ip route show table all | grep -i tailscale
```

Do not change ACLs or routes as a diagnostic. Record current state, propose the change, and confirm with the owner.

## 5. Ingress and egress

- **Ingress:** how traffic enters a zone. Prefer one controlled entry (edge proxy, gateway, bastion) with policy, logging and TLS.
- **Egress:** how traffic leaves. Restrict destinations and ports; log allowed flows. An exit node or default VPN route changes egress for everything and needs policy review.
- **Hairpin:** internal clients reaching a service via its public name. Decide deliberately whether to support it.

## 6. Load balancer placement

| Placement | Backend sees | TLS | Use |
|---|---|---|---|
| Public edge LB | LB address / forwarded headers | Terminates at LB | Internet-facing service |
| Internal L4 LB | Client address or LB address depending on mode | Pass-through | Keep client identity, TLS at backend |
| Internal L7 LB | LB address, forwarded headers | Terminates | Routing, header policy, auth |
| Sidecar/mesh LB | Local proxy | mTLS in mesh | Service-to-service policy |

Decide where TLS terminates and whether the backend trusts `X-Forwarded-*`. A backend that trusts those headers from any source is an open door.

## 7. Change checklist

1. Record current routes, rules, translation and gateway config.
2. Write the exact reversal.
3. Keep an independent access path.
4. Agree a timed rollback.
5. Get explicit confirmation from the owner.
6. Apply the smallest change.
7. Verify from each affected zone with the same test.
8. Remove temporary allowances and record what remained.
