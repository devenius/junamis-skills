# Control planes: Tailscale, Headscale and WireGuard

## Comparison

| Property | Tailscale (hosted control) | Headscale (self-hosted control) | Plain WireGuard |
|---|---|---|---|
| Control plane owner | Tailscale the company | You | None; you distribute config |
| Identity source | SSO/IdP, users, groups, tags | OIDC or pre-auth keys, users, tags | Public keys only |
| NAT traversal | Coordination + DERP relays | Coordination + DERP (embedded or external) | Endpoint + keepalive; you solve NAT |
| Policy language | Grants/ACLs in tailnet policy file | Headscale policy (ACL) | None; `AllowedIPs` only |
| Key revocation | Admin console/API | Headscale CLI/API | Manual peer removal |
| MFA | Through the IdP | Through OIDC IdP, if configured | No |
| Operational burden | Low | Medium-high | Low for two peers, high at scale |
| Best fit | Managed identity, many devices | Owning coordination and registration | Static site-to-site or server links |

## Tailscale specifics

- The client is open source; the coordination service is Tailscale's hosted product.
- A tailnet is one network. Users, devices, tags and policy all belong to it.
- Authentication uses the customer's IdP. Device authorization and key expiry are part of the model.
- The control plane distributes node public keys and policy. Traffic is WireGuard-encrypted between peers, with DERP relays when direct connections fail.
- Version checked 2026-12-09: client 1.106.4 (2026-12-04).

Trust questions to ask: who are the tailnet owners and admins, is MFA enforced at the IdP, who can edit policy, who can mint auth keys, and are API keys stored safely?

## Headscale specifics

Headscale is an open-source implementation of the Tailscale control server for a single tailnet. Requirements and assumptions from upstream documentation:

- A server with a public IP address; dual-stack recommended.
- HTTPS on port 443, because Tailscale clients assume it in some situations.
- A modern Linux or BSD host and a dedicated local user.
- Configuration is YAML, loaded from `/etc/headscale/config.yaml` by convention (also `$HOME/.headscale` or the working directory). Validate with `headscale configtest`.
- Data lives in `/var/lib/headscale` by convention: private keys, policy, SQLite database.
- Ports: TCP 443 public; UDP 3478 STUN if embedded DERP is enabled; TCP 50443 only if the gRPC API is used; TCP 9090 metrics/debug local only.
- Version checked 2026-12-09: Headscale 0.29.8 (2026-11-26), which requires Tailscale client ≥ 1.80.0.

Because you own the control plane, you own its backup and key custody. Back up the SQLite database, configuration, policy and private keys together; a database restore without matching keys is not a working control plane. The embedded DERP server makes the host a relay for the tailnet, with the bandwidth implications that follow.

Registration methods (pre-auth keys, OIDC, CLI) and policy syntax are documented per Headscale version. Read the configuration reference for the exact version rather than copying `main`.

## WireGuard specifics

WireGuard is a UDP-based, cryptokey-routing VPN. There is no directory, no MFA and no policy engine.

- The Linux kernel module has been upstream since Linux 5.6; older kernels use the compat module. Userspace implementations exist for other platforms and special cases.
- `wireguard-tools` provides `wg` and `wg-quick`. Tools version checked 2026-12-09: v1.0.20260223.
- Configuration is peer public keys, `AllowedIPs`, an endpoint for the remote side and optional `PersistentKeepalive`. On Linux, `wg-quick` reads `/etc/wireguard/<if>.conf`, which must be root-only (mode 600) because it holds private keys.
- `AllowedIPs` is both the routing target and the cryptographic accept list: a peer may send only addresses in its allowed set, and traffic to those addresses goes to that peer. A broad `AllowedIPs = 0.0.0.0/0` makes that peer the default path and gives it authority over everything.
- Creating interfaces and changing routes requires root or `CAP_NET_ADMIN`.
- `PersistentKeepalive = 25` is a common value behind NAT; leave it off unless needed.

Key hygiene for WireGuard: generate keys with `umask 077`, never commit private keys, exchange public keys over an authenticated channel, keep one keypair per peer, and have a removal/rotation procedure. There is no built-in expiry; a forgotten peer is permanent access.

## Mixed deployments

It is common to run a WireGuard site-to-site link between a cloud VPC and an office, Tailscale on laptops, and a subnet router on the office gateway. In that design:

- Document which system owns each address range and which one advertises it.
- Avoid two overlays advertising the same prefix with different reachability.
- Decide where policy is enforced: the tailnet policy, the WireGuard `AllowedIPs`, the host firewall, or the application.
- Keep a diagram and a test matrix, because debugging three overlays at once from memory is unreliable.

## Upgrade and backup notes

- Pin versions and read the changelog. Headscale has had breaking configuration and client-compatibility changes across releases.
- Back up policy and control-plane state before upgrades.
- Keep a break-glass access path that does not depend on the overlay being healthy.
