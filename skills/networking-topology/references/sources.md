# Source selection and versions

## When to load this reference

Load this when you need the authoritative registry, RFC, man page or vendor document for an addressing, routing, NAT, VPN or segmentation claim.

## 1. Pick the source by question

| Question | First source | Why |
|---|---|---|
| Is this range special/private? | IANA special-purpose registries; RFC 1918, RFC 4193, RFC 6890 | Authoritative assignments. |
| How does longest-prefix match work? | The routing implementation docs and `ip-route(8)` | Behaviour of the actual stack. |
| How does Tailscale route this? | Tailscale docs for the feature | Product behaviour, validated per page. |
| Which port does a service use? | IANA service registry | Assignment, not convention. |
| What does this `ip` command do? | `ip-route(8)`, `ip-address(8)` for the installed iproute2 | Flags differ by version. |
| Where should the proxy sit? | Vendor docs for the detected version | Defaults differ. |

## 2. Hierarchy

1. IANA registries and RFCs for address semantics.
2. Man pages and upstream docs for the installed routing stack.
3. Vendor documentation for the platform (cloud, mesh, proxy).
4. Secondary guides for orientation only.

## 3. Version anchors observed 2026-12-08

| Source | Version | Use |
|---|---|---|
| IANA registries | Special-purpose addresses; port registry last updated 2026-11-30 | Address and port assignment. |
| iproute2 | 7.1.0-1 (Debian testing), 7.2.0 (unstable) | `ip`, `ss` behaviour. |
| Tailscale docs | Subnet routers 2026-09-29; exit nodes 2026-10-08 | Mesh/subnet/exit routing. |
| nginx | 1.30.8 stable, 1.31.10 mainline (2026-11-23) | Load-balancer context. |
| Caddy | 2.11.9 (2026-11-05) | Proxy context. |
| Traefik | 3.8.1 (2026-12-07) | Proxy context. |

An anchor is a discovery target. Check the installed version before relying on a flag or feature.

## 4. Useful ranges

| Range | Meaning |
|---|---|
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | Private IPv4 (RFC 1918) |
| `100.64.0.0/10` | Shared address space / CGNAT (RFC 6598); Tailscale uses part of it |
| `169.254.0.0/16` | Link-local IPv4 |
| `127.0.0.0/8` | Loopback |
| `fc00::/7` | Unique local IPv6 |
| `fe80::/10` | IPv6 link-local |
| `::1/128` | IPv6 loopback |

Check the IANA special-purpose registry for the full current list.

## 5. Verification checklist

- [ ] The range is confirmed against the registry, not memory.
- [ ] The command exists in the installed iproute2 (`ip -V`).
- [ ] The Tailscale feature page was validated for the current product.
- [ ] The claim names the zone and environment it applies to.
- [ ] The retrieval date accompanies the URL.

## 6. Sources not reviewed here

No cloud account, VPN gateway, mesh tailnet or load balancer was configured or inspected for this skill. Provider-specific defaults remain unverified until checked in the deployment. Tailscale client operation, Headscale control-plane setup and WireGuard configuration are owned by `networking-mesh-vpn`; this skill keeps only the topology-facing mesh facts.

## Sources

Opened or referenced 2026-12-08.

- IANA, *IPv4 Special-Purpose Address Registry*, *IPv6 Special-Purpose Address Registry*, *Service Name and Transport Protocol Port Number Registry*: https://www.iana.org/assignments
- IETF, RFC 1918 (private IPv4): https://www.rfc-editor.org/rfc/rfc1918.html
- IETF, RFC 4193 (unique local IPv6): https://www.rfc-editor.org/rfc/rfc4193.html
- IETF, RFC 6890 (special-purpose address registries): https://www.rfc-editor.org/rfc/rfc6890.html
- IETF, RFC 6598 (shared address space): https://www.rfc-editor.org/rfc/rfc6598.html
- IETF, RFC 9293 (TCP, August 2022): https://www.rfc-editor.org/rfc/rfc9293.html
- Tailscale, *Subnet routers* (2026-09-29): https://tailscale.com/docs/features/subnet-routers
- Tailscale, *Exit nodes quickstart* (2026-10-08): https://tailscale.com/docs/features/exit-nodes/how-to/setup
- Tailscale, *Exit nodes*: https://tailscale.com/docs/features/exit-nodes
- ss(8), iproute2 7.1.0: https://manpages.debian.org/testing/iproute2/ss.8.en.html
- nginx, *Latest News*: https://nginx.org/
- Traefik, *Releases*: https://doc.traefik.io/traefik/deprecation/releases
