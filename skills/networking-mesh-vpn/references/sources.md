# Sources

All pages fetched or re-checked **2026-12-09** unless a page states its own validation date. Versions are the newest release visible on that date and must be confirmed against the installed system.

## Versions

| Component | Version | Release date | Source |
|---|---|---|---|
| Tailscale client | 1.106.4 | 2026-12-04 | https://github.com/tailscale/tailscale/releases |
| Headscale | 0.29.8 | 2026-11-26 | https://github.com/juanfont/headscale/releases |
| WireGuard tools | v1.0.20260223 | 2026-02-23 tag | https://github.com/WireGuard/wireguard-tools |

Headscale 0.29.8 requires a Tailscale client of at least 1.80.0 per its release notes.

## Tailscale documentation

- *Access control* (last validated 2025-05-29): https://tailscale.com/docs/features/access-control
- *Subnet routers* (last validated 2026-09-29): https://tailscale.com/docs/features/subnet-routers
- *Exit nodes* (last validated 2025-12-15): https://tailscale.com/docs/features/exit-nodes
- *Configure a device as an exit node* (last validated 2026-10-08): https://tailscale.com/docs/features/exit-nodes/configure
- *Key expiry* (last validated 2026-01-05): https://tailscale.com/docs/features/access-control/key-expiry
- Zero-trust concepts: https://tailscale.com/docs/concepts/zero-trust
- Docker/containers: https://tailscale.com/docs/features/containers/docker
- Changelog: https://tailscale.com/changelog

## Headscale documentation

- Project and releases: https://headscale.net/stable/
- *Requirements and assumptions*: https://headscale.net/stable/setup/requirements/
- *Configuration*: https://headscale.net/stable/ref/configuration/
- *Routes*: https://headscale.net/stable/ref/routes/
- *Policy*: https://headscale.net/stable/ref/policy/
- *DERP*: https://headscale.net/stable/ref/derp/
- Release notes: https://github.com/juanfont/headscale/releases

## WireGuard documentation

- *Installation*: https://www.wireguard.com/install/
- *Quick start*: https://www.wireguard.com/quickstart/
- *Known limitations*: https://www.wireguard.com/known-limitations/
- `wg(8)` and `wg-quick(8)` man pages via wireguard-tools: https://git.zx2c4.com/wireguard-tools/about/src/man/wg.8

## Repository context (read-only)

- `skills/networking-topology/SKILL.md` and `references/nat-and-vpn.md` for the existing topology ownership.
- `skills/reverse-proxy-security/` for trusted-header handling when an overlay-reachable service sits behind a proxy.

## Notes on confidence

- Plan limits, exact Docker capability flags for containerized clients, Headscale licensing and provider-specific backup commands were **not** independently verified in this pass. Do not state them as fact; check the current official page before advising.
- Every product fact here is documentation-level. None of these products was installed or tested while writing this skill.
