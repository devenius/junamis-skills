---
name: networking-mesh-vpn
description: "Design, review and operate identity-based mesh overlays and point-to-point VPNs: Tailscale and Headscale control planes, WireGuard peers, tailnet grants/ACLs, subnet routers, exit nodes, key expiry and trust boundaries. Use when planning private access between devices or sites, debugging overlay routing, or deciding whether the tailnet can replace application authentication."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: networking
  category: infrastructure-devops
  kind: capability
---

# Networking mesh VPN

## Purpose and activation

Outcome: a documented overlay design with an explicit identity source, a default-deny policy, named routes and exit paths, a key and control-plane lifecycle, and a clear statement of what the overlay does *not* authorize. The overlay decides reachability; it does not decide application permission.

Activate when:

- You are planning private access between laptops, servers, offices, cloud VPCs or edge devices.
- A tailnet or WireGuard tunnel works for some hosts and not others.
- You need to expose a subnet or route all internet traffic through an exit node.
- You are reviewing grants/ACLs, tags, key expiry or a self-hosted control plane.
- Someone proposes "it is on the VPN" as the authentication or authorization answer.
- You must compare Tailscale, Headscale and plain WireGuard for a requirement.

## When not to use

- **Address planning, route tables, NAT placement or trust-zone mapping as such.** Use `networking-topology`; this skill consumes its plan.
- **Packet capture, DNS resolution failures or `ip`-level diagnosis.** Use `networking-diagnostics`.
- **HTTP routing, TLS termination or proxy headers.** Use `reverse-proxy-routing` and `reverse-proxy-security`.
- **Host interfaces, forwarding sysctls or local firewall rules in detail.** Use `linux-networking`.
- **Cluster pod/service networking.** Use `kubernetes-networking`.
- **Application sign-in, sessions, roles or policy.** Use `authentication` and `authentication-authorization`; the overlay is a network control, not an identity provider for apps.
- **Secret custody and rotation for node keys.** Use `security-secrets`.
- **A broad connectivity overview.** Use the `networking` family entry.

## Project discovery

| Area | What to establish |
|---|---|
| Product and version | Tailscale client, Headscale server, WireGuard tools and kernel module; exact versions. Client/server compatibility is version-dependent (Headscale 0.29.8 requires Tailscale client ≥ 1.80.0). |
| Control plane | Hosted Tailscale coordination service or self-hosted Headscale; who owns the account, policy file, database and signing keys. |
| Identity | SSO/IdP, users, groups, tags, OAuth clients, auth keys; how automation authenticates. |
| Nodes | Devices, OS, owner, tag, key expiry state, ephemeral or persistent role. |
| Address space | Tailnet CGNAT range, advertised subnets, VPC/office ranges, overlaps, IPv6. |
| Routes | Subnet routers, exit nodes, `--accept-routes`, SNAT setting, HA pairs, approval state. |
| Policy | Grants or ACLs, `autogroup:*`, `autoApprovers`, default deny, SSH rules. |
| Data path | Direct peer connections versus DERP relays; bandwidth and latency needs. |
| Access model | Who may reach which service, and which app-layer authentication sits behind the overlay. |
| Lifecycle | Key rotation, device removal, offboarding, backup of policy and control-plane data, upgrades. |
| Acceptance | Reachability statements, denied-path tests, key-expiry drill and rollback. |

Record the command or console page behind each fact. A route that is advertised is not a route that is approved or usable.

## Workflow

1. **State the goal as reachability and identity statements.** "Contractors on tagged laptops may reach the staging admin UI on 443 as themselves; production database access requires a separate grant and app login." Avoid "set up a VPN".
2. **Choose the control plane deliberately.** Hosted Tailscale for low operational burden; Headscale when the organization must own coordination, policy and node registration; plain WireGuard when two endpoints need a static encrypted link and no identity directory.
3. **Inventory and de-overlap addresses.** Detect CIDR collisions between tailnet, office, VPC and lab before advertising anything. Overlap produces selective unreachability that looks like a firewall bug.
4. **Define identity and ownership.** Prefer SSO users and groups for humans; use tags for servers and automation. A shared user account destroys attribution.
5. **Write the policy default-deny.** Start with no access, then add the narrowest grants. Prefer grants over legacy ACLs where the control plane supports both.
6. **Add routes one at a time.** Enable forwarding, advertise, approve, grant access, then accept routes on the client. Verify with the same test from both sides.
7. **Decide exit-node use explicitly.** An exit node changes internet egress, DNS and geo-appearance. Grant `autogroup:internet` only where required, and record which devices use it.
8. **Set key lifecycle.** Decide which devices may have expiry disabled (servers, routers, hard-to-reach IoT), how humans reauthenticate, and how lost devices are removed. Tagged devices have expiry disabled by default.
9. **Layer application authentication.** Put SSO, MFA and per-service authorization behind the overlay for admin surfaces. Do not rely on tailnet membership as the app's authentication.
10. **Test the denied paths.** A policy that allows the intended path but also allows a lateral path is not done. Try from an unprivileged device and a wrong group.
11. **Operate and document.** Record owners, policy file in review, backups, upgrade cadence, DERP/relay dependency and rollback.

### Choosing a pattern

| Need | Pattern | Watch |
|---|---|---|
| A few devices, managed identity | Tailscale tailnet with grants | Policy breadth, key expiry, shared users |
| Own the control plane | Headscale + Tailscale clients | HTTPS 443, database and key backup, single maintainer |
| Two sites or servers, static peers | WireGuard with narrow `AllowedIPs` | Key distribution, no revocation UI, routing symmetry |
| Reach non-client devices | Subnet router | Forwarding, firewall, route approval, overlap, HA |
| Change internet egress | Exit node | DNS, `autogroup:internet` grant, LAN access, performance |
| Hard-to-reach device | Expiry disabled or temporary extension | Stale keys become permanent access |

## Correctness, security and operations

**Correctness**

- Advertised, approved, accepted and permitted are four separate states. A client on Linux does not accept subnet routes unless `--accept-routes` is set.
- IP forwarding on the router host and a forwarding firewall are prerequisites; a route without them silently drops traffic.
- Subnet routers SNAT by default. Preserve client source addresses only when the application needs them, and add the return route when SNAT is disabled (Linux only).
- Longest-prefix match selects overlapping routes, and Tailscale does not fall back to a less-specific route when the more-specific router is offline. Advertise the specific prefix from every candidate router.
- Exit-node access is governed by grants to public addresses, not by granting the exit-node device itself.

**Security**

- The tailnet is a network authorization system, not authentication for the applications behind it. A device that can reach a service can use every credential and protocol on that path.
- Default-deny is only meaningful if the policy is actually narrow. Audit broad `*:*` grants, `autogroup:member` targets and any rule that permits management ports.
- Tags and auth keys are credentials. Use short-lived or ephemeral keys for automation, scope tags per role, and remove nodes that no longer exist.
- Key expiry fails closed: an expired connector's routes remain configured but become unreachable. Plan expiry or HA for routers.
- A compromised device, a shared user, or a malicious process on an allowed host defeats the overlay. Keep app-layer SSO/MFA, least-privilege service accounts and audit logs.
- WireGuard has no user directory, MFA or revocation UI; a peer key is full network authority for its `AllowedIPs`. Rotate keys and remove peers on offboarding.
- The control plane distributes keys and policy even though traffic is end-to-end encrypted between peers. Treat control-plane compromise as an access compromise and protect its account, API keys and database.

**Operations**

- Keep the policy file in version control with review and a rollback copy.
- Back up Headscale's database, configuration and private keys; back up the tailnet policy file for hosted Tailscale.
- Monitor `tailscale status`, `tailscale netcheck`, `wg show` and control-plane audit events. Alert on new admin keys and policy changes.
- Pin versions and read the changelog before upgrading clients or Headscale; compatibility is not guaranteed across majors.
- Record relay dependence: if direct connections fail, DERP carries the traffic with different latency and throughput.

**Performance**

- Subnet routers and exit nodes carry other devices' traffic; size bandwidth, CPU and concurrency on the gateway, not the client.
- MTU on encapsulated paths causes large responses to hang while small requests work. Test a large payload over the tunnel.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| CIDR overlap | Some hosts unreachable only over the overlay | Renumber or advertise the most specific prefix deliberately; document the exception |
| Route not approved | Advertised route absent from client table | Approve in the admin console or via `autoApprovers` |
| Client ignores routes | Tailscale IPs work, subnet IPs do not | `tailscale set --accept-routes` on Linux clients |
| Forwarding disabled | Route exists, packets dropped | Enable IPv4/IPv6 forwarding on the router with owner approval |
| Firewall blocks forward | Ping or one port fails at the gateway | Inspect the forward chain; allow only the intended flow |
| Expired key | Connector disappears or routes go unreachable | Reauthenticate; extend temporarily from the console; disable expiry for servers |
| Over-broad grant | Unintended lateral reach | Narrow to groups/tags and specific ports; retest denied paths |
| Exit-node surprise | DNS or geo behavior changes, LAN unreachable | Review the exit-node grant, DNS settings and LAN-access option |
| MTU black hole | Small requests work, large transfers stall | Lower tunnel MTU or fix PMTUD |
| Lost control plane | Existing peers may continue, new nodes cannot join | Restore Headscale data/keys or hosted account access; keep break-glass access |

When blocked, report which node, route or policy could not be inspected and what access would unblock it.

## Verification and completion criteria

Read-only or disposable checks, run only with permission:

- `tailscale status`, `tailscale netcheck`, `tailscale ip -4` on relevant nodes.
- `wg show` and `wg showconf <if>` on WireGuard peers, with keys redacted.
- `ip route get <destination>` on client and router.
- Policy review in the admin console or Headscale policy file, diffed against the intended grants.
- A positive reachability test from an allowed group and a negative test from a disallowed group.
- A key-expiry or node-removal drill on a non-critical device.

Complete when:

1. Versions, control plane and identity source are recorded.
2. Every advertised route is approved, accepted and permitted, or marked unverified.
3. The policy is default-deny and the denied paths were tested.
4. Key expiry, device removal and control-plane backup are documented and exercised.
5. The app-layer authentication behind each admin surface is named.
6. Overlaps, relay dependence and rollback are recorded.

## Related first-party skills

- `networking` — family entry and child selection.
- `networking-topology` — address plan, routing, NAT and trust zones that this skill implements.
- `networking-protocols` — WireGuard UDP behavior, DNS and MTU at the protocol layer.
- `networking-diagnostics` — evidence when a path is suspected but not proven.
- `linux-networking` and `linux-security` — host forwarding, firewall and interface state.
- `reverse-proxy-security` and `authentication-sso-gateway` — app-layer TLS, headers and SSO in front of overlay-reachable services.
- `authentication-authorization` and `security-secrets` — application policy and node/auth-key custody.
- `cloudflare-network` and `cloud-security` — when Cloudflare Tunnel or a cloud VPC interacts with the mesh.
- `docker-compose` and `docker-security` — container networking and capabilities for mesh clients.

If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None registered in `catalog/external-skills.yaml` for mesh networking. Tailscale, Headscale and WireGuard documentation for the detected versions is authoritative; third-party guides age quickly and must be checked against it. The first-party fallback is this skill, the `networking` family and its references.

## Sources

Checked 2026-12-09. Versions are discovery targets; confirm the installed version.

- Tailscale client 1.106.4 (2026-12-04): https://github.com/tailscale/tailscale/releases
- Headscale 0.29.8 (2026-11-26): https://github.com/juanfont/headscale/releases
- WireGuard tools v1.0.20260223: https://github.com/WireGuard/wireguard-tools
- Tailscale, *Access control* (validated 2025-05-29), *Subnet routers* (2026-09-29), *Exit nodes* (2025-12-15), *Key expiry* (2026-01-05): https://tailscale.com/docs
- Headscale, *Requirements and assumptions* and *Configuration*: https://headscale.net/stable/
- WireGuard, *Quick start* and *Installation*: https://www.wireguard.com/

## Reference map

| File | Load when |
|---|---|
| [Overlay and ACL](references/overlay-and-acl.md) | You are modeling identity, grants/ACLs, tags or the network-versus-application boundary. |
| [Subnet routers](references/subnet-routers.md) | You are advertising subnets, using exit nodes, or debugging route approval and SNAT. |
| [Control planes](references/control-planes.md) | You are comparing Tailscale, Headscale and WireGuard, or planning key and control-plane trust. |
| [Failure modes](references/failure-modes.md) | A path works from one device and not another, or a change risks losing access. |
| [Sources](references/sources.md) | You need the dated source register behind a version or behavior claim. |
