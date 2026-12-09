# Subnet routers and exit nodes

## Two different jobs

| Feature | What it routes | Typical use |
|---|---|---|
| Subnet router | Traffic to specific private CIDRs behind the router | Reach office LAN, cloud VPC, printers, legacy hosts that cannot run a client |
| Exit node | A device's public internet traffic | Change egress IP, use a trusted network while traveling, enforce an egress policy |

They can run on the same host, but they are separate approvals, separate grants and separate failure modes. Prefer separate nodes when either role is critical.

## Subnet router setup sequence

The order matters; skipping a step produces a silent failure.

1. **Enable forwarding** on the Linux host:
   ```sh
   echo 'net.ipv4.ip_forward = 1' | sudo tee -a /etc/sysctl.d/99-tailscale.conf
   echo 'net.ipv6.conf.all.forwarding = 1' | sudo tee -a /etc/sysctl.d/99-tailscale.conf
   sudo sysctl -p /etc/sysctl.d/99-tailscale.conf
   ```
   If the host uses `firewalld`, masquerading may be required for a known forwarding issue.
2. **Advertise** the routes:
   ```sh
   sudo tailscale set --advertise-routes=192.0.2.0/24,198.51.100.0/24
   ```
3. **Approve** in the admin console (Machines → device → Subnets), or rely on a narrow `autoApprovers` entry.
4. **Grant** access to those destinations in the policy file.
5. **Accept** routes on clients that do not do it automatically. Linux clients need:
   ```sh
   sudo tailscale set --accept-routes
   ```
6. **Verify** with `tailscale ip -4` on the router, then ping and connect from a client.

Android, iOS, macOS, tvOS and Windows pick up subnet routes automatically; Linux does not.

## Four distinct states

| State | Evidence | Failure if missing |
|---|---|---|
| Advertised | Router's `tailscale status` shows the route offer | Nothing appears anywhere |
| Approved | Admin console shows the route enabled | Route exists as an offer only |
| Accepted | Client routing table contains the prefix | Only Tailscale 100.x addresses work |
| Permitted | Policy grants source to destination | Packets reach the client but are dropped by policy |

Diagnose in that order. Do not start by widening a grant.

## SNAT and source addresses

Subnet routers use source NAT (masquerading) by default, so hosts behind the router see traffic from the router. Disable it only when the application needs the original client address:

```sh
sudo tailscale up --snat-subnet-routes=false
```

This flag is Linux-only. With SNAT disabled, the devices behind the router need a return route for `100.64.0.0/10` pointing at the router, configured on the host, in the VPC route table or via DHCP. A node that is both subnet router and exit node has a known upstream-drop issue with SNAT disabled; split the roles.

## Overlapping routes

Longest-prefix match chooses the most specific advertised prefix. Tailscale treats prefixes as static routes and does not fall back to a less-specific route when the more-specific router is offline. If a `/24` is advertised only by one node, losing that node drops the traffic even when a `/16` router is healthy.

Mitigation: have every candidate router advertise both the broad and the specific prefix, and use HA pairs that advertise the same set.

## Exit nodes

Advertise:

```sh
sudo tailscale set --advertise-exit-node
sudo tailscale up
```

Approve in the admin console (Machines → device → Edit route settings → Use as exit node). Then grant access:

```json
{
  "grants": [
    { "src": ["group:travelers"], "dst": ["autogroup:internet"], "ip": ["*:*"] }
  ]
}
```

Granting the exit-node device itself only permits connections *to* that device; it does not permit using it as an internet gateway. A grant to `autogroup:internet`, or to specific public CIDRs, is what enables exit-node selection.

On a client, select the exit node with the platform UI or `tailscale set --exit-node=<tailscale-ip>`. Decide explicitly whether LAN access remains allowed (`--exit-node-allow-lan-access`) and what happens to DNS.

## Keys and availability

- Default key expiry for new domains is 180 days. Tagged devices have expiry disabled by default. Servers, routers and exit nodes often warrant expiry disabled, but then removal must be manual and deliberate.
- An expired connector's routes remain configured on clients but become unreachable; this is fail-closed by design.
- `tailscale up --force-reauth` renews an expired key, but it can interrupt connectivity. Never do it remotely over the only SSH path without an alternate way in.
- The admin console can temporarily extend an expired key by 30 minutes so the owner can reauthenticate.
- Use HA or route withdrawal automation for critical connectors, because a single expired or offline router takes its prefixes down.

## Verification

- `tailscale status` on the router shows the advertised routes and the node's online state.
- Admin console shows each route approved.
- `ip route` on the client shows the accepted prefix.
- `ip route get <target>` on both sides.
- A connection test from an allowed group and a denial test from a disallowed group.
- For exit nodes: an egress-IP check before and after selection, plus a DNS check.
- A large transfer to catch MTU problems.
