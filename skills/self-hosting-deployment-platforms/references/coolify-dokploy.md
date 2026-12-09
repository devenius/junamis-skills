# Coolify and Dokploy

## Shared trust model

Both products are control planes for a container host. An administrator can:

- start containers with any image, capability or mount;
- mount the host filesystem into a container;
- read the Docker socket and therefore every image, secret and running process;
- use the SSH key the panel holds to reach managed servers;
- change the proxy and therefore intercept or redirect traffic.

That is **root-equivalent**, regardless of whether a feature is called "admin", "project owner" or "deployment". The panel's own access control limits which panel user can call which operation; it does not make the underlying Docker API less powerful. Run the panel on a host whose compromise you have already reasoned about, and never on a laptop-like shared box.

## Coolify

**Model.** A PHP web application plus PostgreSQL, Redis, a realtime service, a terminal service and a proxy, managing Docker workloads. Version checked 2026-12-09: 4.7.10 (2026-11-28).

**Install.** The documented automated path is a root shell script:

```sh
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash
```

It installs packages, Docker Engine when supported, configures Docker logging/daemon settings, creates `/data/coolify`, configures SSH keys and starts Coolify. A manual Compose install is documented for custom setups. Minimum documented hardware: 2 CPU, 2 GB RAM, 10 GB disk. Supported OS families include Debian/Ubuntu, Red Hat family, SUSE, Arch, Alpine and Raspberry Pi OS 64-bit.

**Ports.** Dashboard on host 8000 (container 8080), realtime 6001, terminal 6002. The official guidance is to bind these to `127.0.0.1` and put a reverse proxy in front. A Compose override must use `ports: !override`; otherwise Compose appends to the existing list instead of replacing it.

**Data and secrets.** Everything is under `/data/coolify`. `/data/coolify/source/.env` holds `APP_KEY`, database and Redis passwords and Pusher secrets. `APP_KEY` encrypts database values, so a backup without it may be unrecoverable. Changing these values after installation can break the instance.

**Bootstrap.** On a fresh instance with no accounts, Coolify opens a 10-minute window in which the first visitor to the registration page becomes admin. Create the account immediately, or pre-seed `ROOT_USERNAME`, `ROOT_USER_EMAIL` and `ROOT_USER_PASSWORD` so browser registration stays closed. If the window closed with no account, the documented recovery is `docker restart coolify` and reload.

**Updates.** The instance has an update channel (stable, preview, nightly) selectable at install (`--preview`, `--nightly`) or later. Preview and nightly are for rebuildable instances.

**Editions.** Coolify is open source. Do not assume an edition split from another product's model; confirm current licensing, support and feature terms on the official project pages before relying on a feature.

## Dokploy

**Model.** A panel on top of Docker Swarm, with Traefik as the managed edge proxy and PostgreSQL for panel state. Version checked 2026-12-09: 0.31.8 (2026-12-04).

**Install.** The documented installer is root-only:

```sh
curl -sSL https://dokploy.com/install.sh | sh
```

Requirements: 2 GB RAM, 30 GB disk, and ports 80, 443 and 3000 free. The script installs Docker if needed, initializes Swarm, creates the `dokploy-network` overlay, writes `/etc/dokploy`, creates a Postgres service with a Docker secret, starts the panel with the Docker socket bind-mounted, and starts Traefik.

**Privilege detail from the documented manual install.** The panel service mounts `/var/run/docker.sock`, bind-mounts `/etc/dokploy`, uses the `dokploy` volume for `/root/.docker`, and is constrained to a Swarm manager. Traefik also mounts the socket read-only. A read-only socket is still a powerful interface; do not treat `:ro` as a sandbox.

**Ports and exposure.** The panel publishes 3000 in host mode. Traefik publishes 80/443 TCP and 443 UDP. After HTTPS is configured, Dokploy documents disabling port 3000 (Web Server → Server → Disable Port 3000) and shows a recovery command:
```sh
docker service update --publish-rm "published=3000,target=3000,mode=host" dokploy
```

**Data.** Configuration and Traefik files live under `/etc/dokploy`; the panel database is the `dokploy-postgres` volume; the database password is a Docker secret (`dokploy_postgres_password`). Back up the database, `/etc/dokploy`, secrets and application volumes together.

**Updates.** `curl -sSL https://dokploy.com/install.sh | sh -s update`, or the `install.sh` asset from a specific GitHub release for a pinned version. The main script always targets the latest release and may not be compatible with an older version's setup. Traefik is updated separately from the dashboard.

**Existing Swarm.** The installer runs `docker swarm leave --force` in the manual script. Do not run it on a host that already runs a live Swarm; use the manual steps instead.

## Choosing

Choose by operational fit, not marketing:

- If you already run Docker Swarm and want Traefik integrated, Dokploy's model is closer.
- If you want a single Docker host with a large service catalogue and a built-in update channel, Coolify is a common choice.
- Both are root-equivalent and both need the same discipline: private dashboard, HTTPS, MFA, bootstrap closure, encrypted backups and tested restore.
- If you only need a container UI rather than a deployment platform, `self-hosting-container-management` (Portainer) is the narrower tool.
