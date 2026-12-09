---
name: self-hosting-deployment-platforms
description: "Install, harden, back up and update self-hosted PaaS panels such as Coolify and Dokploy: root-equivalent control of Docker/Swarm, admin bootstrap windows, proxy and domain wiring, persistent data, secrets, rollback and disaster recovery. Use when standing up a deployment panel, exposing its dashboard, moving it behind HTTPS, or reviewing whether it is safe to run on a host."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: self-hosting
  category: infrastructure-devops
  kind: capability
---

# Self-hosting deployment platforms

## Purpose and activation

Outcome: a deployment panel that is reachable only by the intended operators over HTTPS, has a closed bootstrap window, MFA and a named owner, whose data and secrets are backed up and restorable, whose update path is deliberate, and whose root-equivalent power is acknowledged in the host design.

Activate when:

- You are installing Coolify or Dokploy on a server.
- The panel dashboard is bound to a public interface or still on `:3000`/`:8000`.
- You need HTTPS, a domain, or a reverse proxy in front of the panel.
- You must back up, restore, migrate or update the panel.
- You are deciding whether the panel may share a host with production workloads.
- You are reviewing first-admin bootstrap, MFA, SSH keys or Docker socket exposure.

## When not to use

- **Container runtime mechanics, images, Compose syntax or Docker privileges in general.** Use `docker`, `docker-compose`, `docker-images` and `docker-security`.
- **A single-host app deployment without a PaaS panel.** Use `devops-deployment` and `docker-compose`.
- **The application's own build, release and rollback process.** Use `devops-ci-cd`, `devops-release` and `reliability-rollback`.
- **Reverse-proxy TLS and header policy in depth.** Use `reverse-proxy-security` and `reverse-proxy-routing`; this skill only covers the panel's proxy wiring.
- **Portainer as the container management UI.** Use `self-hosting-container-management`.
- **Mesh or private-network design.** Use `networking-mesh-vpn` and `networking-topology`.
- **Monitoring the estate.** Use `self-hosting-observability`.
- **A full host security audit or incident response.** Use `security`/`security-auditing` or `reliability-incident-response`.

## Project discovery

| Area | What to establish |
|---|---|
| Product and version | Coolify 4.x or Dokploy 0.x; exact release and update channel. Behavior and paths change between releases. |
| Host | OS and version, CPU/RAM/disk, dedicated or shared, other services, kernel/IPVS support, architecture. |
| Exposure | Which interface and port the dashboard binds; whether it is public, VPN-only or loopback; proxy in front. |
| Bootstrap | Whether any admin exists, whether registration is open, setup window state, `ROOT_USER_*` or equivalent. |
| Identity | Admin accounts, MFA/2FA, SSO/enterprise options, session settings, SSH keys the panel holds. |
| Privilege | Docker socket mount, Swarm manager role, host bind mounts, any `--privileged` or extra capabilities. |
| Data | Persistent paths, database, volumes, secrets file, build artifacts, cloned repositories. |
| Proxy and DNS | Traefik or other proxy, domain records, ACME method, ports 80/443, Cloudflare or tunnel. |
| Backups | What is backed up, where, encryption, schedule, retention, last restore test. |
| Updates | Channel, pinning, changelog review, maintenance window, rollback plan. |
| Acceptance | Dashboard reachable only over HTTPS by an operator, admin MFA on, port 3000/8000 closed, a deploy and rollback tested, a restore tested. |

Record the version and the exact file paths on this host; do not assume another installation's layout.

## Workflow

1. **Decide whether the panel belongs on this host.** Both panels are root-equivalent: they control Docker or Swarm and hold SSH access. Prefer a dedicated management host, or accept and document the blast radius if co-located with production.
2. **Meet prerequisites before installing.** Coolify documents 2 CPU, 2 GB RAM and 10 GB disk minimum; Dokploy documents 2 GB RAM and 30 GB disk, with ports 80/443 (Traefik) and 3000 (panel) free. Use a fresh, supported Linux host and root or a sudo-capable user.
3. **Install from the official source for the version you intend.** Coolify's automated installer is a root shell script; Dokploy's is likewise. Prefer a pinned release's own `install.sh` over a floating `latest` when reproducibility matters. Read the script or use the manual install when you need to know exactly what it changes.
4. **Close the bootstrap window immediately.** Coolify opens a 10-minute first-admin registration window on a fresh instance; the first visitor becomes admin with root-equivalent control. Create the admin at once, or pre-seed `ROOT_USER_*` so registration is never exposed. Dokploy asks for the admin account on first visit to `:3000`; create it, enable 2FA and do not leave the panel reachable while unconfigured.
5. **Put HTTPS and a domain in front.** Configure DNS, then the panel's domain/proxy settings or your own reverse proxy with a trusted certificate. Do not continue with plaintext admin over the internet.
6. **Close the direct panel port.** Dokploy documents disabling port 3000 after HTTPS works (Web Server → Server → Disable Port 3000) and prints a recovery command. For Coolify, bind 8000/6001/6002 to `127.0.0.1` with a Compose override (`ports: !override`) and reach it through the proxy or a tunnel.
7. **Restrict who can reach it.** Prefer a private network or VPN plus SSO, not one or the other. If it must face the internet, add rate limiting, MFA and an IP allowlist where feasible.
8. **Protect secrets.** Coolify keeps `APP_KEY`, database/Redis passwords and Pusher secrets in `/data/coolify/source/.env`; Dokploy uses Docker secrets for the database password and keeps configuration under `/etc/dokploy`. Treat both as crown jewels: root-only permissions, encrypted backup, never in Git.
9. **Reduce host access.** Mount only what the panel needs. The Docker socket is host root even read-only; a panel that can bind-mount `/` is root-equivalent without `--privileged`. Justify every privileged flag and broad bind mount.
10. **Back up and restore before trusting it.** Back up the panel data, database and secrets together, restore into a scratch host of the same release, and verify the admin login and a deployed app.
11. **Test deploy, rollback and update.** Deploy a trivial app, roll it back, then update on a chosen channel after reading the changelog. Keep the previous release's install path.
12. **Document ownership and recovery.** Who owns the panel, where the backups live, how to break-glass if the proxy or panel dies, and how to rebuild from scratch.

### Coolify versus Dokploy

| Dimension | Coolify | Dokploy |
|---|---|---|
| Underlying model | Docker, with its own proxy and build system | Docker Swarm + Traefik |
| Default panel port | 8000 (container 8080), realtime 6001, terminal 6002 | 3000, plus 80/443 Traefik |
| Data root | `/data/coolify` | `/etc/dokploy` plus Docker volumes/secrets |
| Bootstrap risk | 10-minute first-admin window | First-visit admin creation on 3000 |
| Documented minimum | 2 CPU, 2 GB RAM, 10 GB disk | 2 GB RAM, 30 GB disk |
| Update mechanism | Built-in channel (stable/preview/nightly) | `install.sh update` or pinned release script |
| Proxy | Coolify proxy / external reverse proxy | Traefik managed by Dokploy |
| Backups | Data directory + `.env` + database volumes | S3 destinations, volume backups, project export/import, plus panel DB |

The table is a starting point, not a feature verdict; confirm current capabilities in the official documentation.

## Correctness, security and operations

**Correctness**

- Port mappings, proxy host headers and the panel's configured URL must agree, or login loops and CSRF failures follow.
- Coolify's container port is 8080 while the default host port is 8000; a Compose override that changes one without the other breaks access.
- Dokploy runs a Swarm manager and its own Traefik. Installing it over an existing Swarm is destructive; the manual install warns to leave the swarm alone and replicate the steps instead.
- Traefik is not updated automatically with Dokploy; update it deliberately from the dashboard.
- Verify the effective configuration from the running container, not only from the compose file.

**Security**

- Treat the panel as host root. A panel admin can start privileged containers, mount the host filesystem, read every image and secret, and pivot over its SSH keys.
- Never expose the dashboard publicly by default. Bind it to loopback or a private interface, and add authentication at the proxy.
- Close the first-admin window. An unclaimed panel is a takeover waiting to happen.
- Enable MFA for every admin. Keep at least one recovery path and a second owner.
- Keep SELinux enforcing with proper labels rather than disabling it to avoid `--privileged`.
- Do not mount the Docker socket into unrelated containers. Use a socket proxy with an endpoint allowlist where the panel supports it, or a read-only role where that is sufficient.
- Scope the panel's SSH key to the hosts it manages and rotate it when an operator leaves.
- Review what the panel can bind-mount. Broad host mounts (`/`, root home, socket) defeat isolation.
- Watch the panel's own attack surface: it is a web application with a database, sessions and an update mechanism. Patch it.

**Operations**

- Back up `/data/coolify` (including `.env`) or `/etc/dokploy`, the panel database, Docker volumes and any build cache you need. Encrypt backups and test restore.
- Keep the secrets file separate from the data it decrypts where possible; a stolen backup with both is a full compromise.
- Update on a maintenance window with a snapshot. Preview/nightly channels are for rebuildable instances.
- Monitor disk: images, build caches, cloned repositories and logs fill the host. Coolify's Git-based deployments can grow its data volume substantially.
- Record the proxy, DNS and certificate dependencies. An expired certificate plus a closed port equals a lockout.
- Keep the host patched. The panel does not secure its own host.

**Performance**

- Builds are the heavy workload. Plan CPU/RAM/disk for builds plus running apps, not for the panel alone.
- Overlay/Swarm networking and image pulls are I/O sensitive; low-latency SSD matters for the panel database.
- Measure before raising limits; a panel on a starved host becomes unresponsive rather than merely slow.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Bootstrap takeover | Unexpected admin account or changed credentials | Use host access to inspect the panel DB/config; rebuild from a known backup if needed; rotate all secrets |
| Port left open | Panel reachable on `:3000`/`:8000` from the internet | Bind to loopback or disable the port; verify from an external host |
| Proxy/host mismatch | Login loop, 401, CSRF errors | Align configured URL, `X-Forwarded-Proto`/Host, and port mapping |
| `.env` lost | Database values undecryptable after restore | Cleanup is not possible; restore the matching `.env` with the data |
| Disk full | Deploys fail, database errors | Prune images/builds, expand disk, set retention |
| Swarm reinitialized | Existing services disrupted | Restore from backup; do not run the installer on a live Swarm |
| Bad update | Panel or proxy fails to start | Roll back to the previous image/release and restore data if migrated |
| Docker socket exposure | Any panel compromise is host compromise | Isolate the host, rotate credentials, rebuild from trusted images |
| Certificate expiry | HTTPS unreachable, port closed | Renew via the proxy/DNS path; keep a console path |
| Lost admin | No login | Use documented reset/recovery procedure with host access; keep a second admin |

When blocked, report which host, port or data path could not be inspected and what access would unblock it.

## Verification and completion criteria

Read-only or disposable checks, run only with permission:

- `docker ps`, `docker service ls` and `docker inspect` for the panel containers, mounts, ports and image digests.
- `ss -tlnp` to confirm which interfaces and ports are bound.
- External reachability test: the dashboard is not reachable on the panel port from outside the intended network.
- HTTPS test: valid certificate, redirect from HTTP, login works through the proxy.
- Admin inventory: expected accounts, MFA enabled, registration closed.
- File permissions on the secrets file and data root.
- A deploy, rollback and restore into a scratch host.
- Backup integrity check and recorded restore time (RTO) / acceptable data loss (RPO).

Complete when:

1. Version, install method and update channel are recorded.
2. The dashboard is reachable only over HTTPS by intended operators, and the direct panel port is closed or loopback-bound.
3. An admin exists, MFA is on, and the bootstrap window is closed.
4. Docker socket, bind mounts and any privileged settings are justified in writing.
5. Data and secrets are backed up together, encrypted, and restored successfully in a test.
6. Deploy, rollback and update were exercised, or marked unverified.
7. Ownership and break-glass access are documented.

## Related first-party skills

- `self-hosting` — family entry and shared exposure/data/update policy.
- `docker-security`, `docker-operations`, `docker-compose` and `docker-images` — socket risk, runtime behavior, stack wiring and image pinning.
- `reverse-proxy-security` and `reverse-proxy-routing` — TLS, trusted headers and route configuration in front of the panel.
- `devops-deployment`, `devops-ci-cd` and `devops-release` — the delivery process the panel implements.
- `reliability-disaster-recovery` and `reliability-rollback` — backup verification and failed-update recovery.
- `security-secrets` and `authentication-authorization` — secret custody and admin identity.
- `self-hosting-container-management` (Portainer) — when the question is container management rather than a deployment platform.
- `networking-mesh-vpn` and `networking-topology` — private access to the dashboard.
- `self-hosting-observability` and `self-hosting-update-automation` — monitoring the estate and notice-first update automation.

If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None registered in `catalog/external-skills.yaml` that applies specifically to Coolify or Dokploy. Official product documentation for the installed release is authoritative; blog posts and one-click templates age quickly and must be reviewed, pinned and license-checked. The first-party fallback is this skill, the `self-hosting` family and the Docker/reverse-proxy skills.

## Sources

Checked 2026-12-09. Versions are discovery targets.

- Coolify 4.7.10 (2026-11-28): https://github.com/coollabsio/coolify/releases
- Dokploy 0.31.8 (2026-12-04): https://github.com/Dokploy/dokploy/releases
- Coolify, *Self-hosted installation*: https://coolify.io/docs/installation
- Dokploy, *Installation* and *Manual installation*: https://docs.dokploy.com/docs/core/installation
- Traefik release reference: https://github.com/traefik/traefik

## Reference map

| File | Load when |
|---|---|
| [Coolify and Dokploy](references/coolify-dokploy.md) | You are comparing install, privilege, data layout or bootstrap behavior. |
| [Proxy and domains](references/proxy-and-domains.md) | You are wiring HTTPS, DNS, Traefik or a reverse proxy in front of the panel. |
| [Backup and update](references/backup-update.md) | You are planning backups, restore, migration, updates or rollback. |
| [Failure modes](references/failure-modes.md) | The panel is unreachable, compromised, full, or broken after an update. |
| [Sources](references/sources.md) | You need the dated source register behind a version or behavior claim. |
