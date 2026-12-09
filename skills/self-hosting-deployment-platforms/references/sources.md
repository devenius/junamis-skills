# Sources

Checked **2026-12-09**. Versions are the newest release visible on that date; confirm the installed release and read the matching documentation.

## Versions

| Product | Version | Release date | Source |
|---|---|---|---|
| Coolify | 4.7.10 | 2026-11-28 | https://github.com/coollabsio/coolify/releases |
| Dokploy | 0.31.8 | 2026-12-04 | https://github.com/Dokploy/dokploy/releases |
| Traefik (as shipped by Dokploy) | 3.8.x; the manual install example uses `traefik:v3.8.0` | 2026 | https://github.com/traefik/traefik |

## Coolify

- *Self-hosted installation* (requirements, automated and manual install, ports, `/data/coolify`, `.env`, bootstrap window, `ROOT_USER_*`, advanced options, `!override`): https://coolify.io/docs/installation
- Releases: https://github.com/coollabsio/coolify/releases
- Documentation home: https://coolify.io/docs

## Dokploy

- *Installation* (requirements, ports, installer, advanced env vars, disabling port 3000, update command): https://docs.dokploy.com/docs/core/installation
- *Manual installation* (Swarm, `/etc/dokploy`, socket mount, Docker secrets, Traefik mount, existing Swarm warning, Traefik updates): https://docs.dokploy.com/docs/core/manual-installation
- *Production hardening guide*: https://docs.dokploy.com/docs/core/guides/production-hardening
- *Backups*, *Volume backups*, *Project export/import*: https://docs.dokploy.com/docs/core/backups
- *Reset password and 2FA*: https://docs.dokploy.com/docs/core/reset-password
- Releases: https://github.com/Dokploy/dokploy/releases

## Docker and proxy context

- Docker, *Volumes* and *Resource constraints*: https://docs.docker.com/engine/storage/volumes/
- Docker, *Compose file reference*: https://docs.docker.com/reference/compose-file/
- Traefik, *Entry points* (`forwardedHeaders.trustedIPs`, `insecure`): https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/
- Portainer, *Security* (management-plane model; useful contrast for root-equivalent panels): https://docs.portainer.io/advanced/security

## Repository context (read-only)

- `skills/docker-security/` for Docker socket and privilege mechanics.
- `skills/reverse-proxy-security/` for trusted headers and TLS policy.
- `skills/self-hosting/` (if present) for the family's shared exposure/data/update policy.

## Confidence notes

- Exact Coolify CLI/database password-reset steps, feature-by-feature Coolify versus Dokploy comparisons, and licensing details were not independently verified in this pass. Check the official page for the installed release.
- Portainer-style edition splits do not automatically apply here; do not assume a feature is unavailable based on another product.
- No panel was installed, updated or restored while writing this skill. All procedures are documentation-based and evaluation cases are authored, not executed.
