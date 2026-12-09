# Sources and version notes

## When to load this reference

Load when you need the authoritative page for a Compose key, proxy behavior, database backup or host limit, or when you must record what was reviewed. It is a source-selection guide, not a copy of vendor documentation.

## Version anchors

Checked 2026-12-09 by web search against vendor release pages. Treat these as discovery targets, not as the version installed on the host.

| Product | Latest known at check | Source URL | Notes |
|---|---|---|---|
| Docker Engine | 29.10.1 (2026-11-24) | https://docs.docker.com/engine/release-notes/29/ | Engine and CLI share a version. |
| Docker Compose | 5.8.1 (2026-11-27) | https://github.com/docker/compose/releases | Plugin and standalone binary can differ. |
| nginx | stable 1.30.8, mainline 1.31.10 (2026-11-23) | https://nginx.org/2026.html | Even minor is stable, odd is mainline. |
| Caddy | 2.11.9 (2026-11-05) | https://github.com/caddyserver/caddy/releases | Caddyfile behavior is versioned. |
| Traefik Proxy | 3.8.1 (2026-12-04) | https://github.com/traefik/traefik/releases | v3 rule syntax is current. |
| PostgreSQL | 19.0 (2026-11-19) | https://www.postgresql.org/about/news/postgresql-19-released-3449/ | Major supported five years. |
| Redis | 8.12.2 (2026-12-08) | https://github.com/redis/redis/releases | Check persistence defaults per version. |

Run the product's own command (`docker version`, `docker compose version`, `nginx -v`, `caddy version`, `traefik version`, `postgres --version`, `redis-server --version`) before relying on a default.

## Source map

| Topic | Primary source | Verify |
|---|---|---|
| Compose model and keys | https://docs.docker.com/reference/compose-file/ | Installed Compose version and supported keys |
| Startup order and readiness | https://docs.docker.com/compose/how-tos/startup-order/ | `depends_on` condition support |
| Networks and published ports | https://docs.docker.com/engine/network/ | `internal`, bind address, firewall interaction |
| Volumes and persistence | https://docs.docker.com/engine/storage/volumes/ | Driver, lifecycle, backup |
| Compose secrets | https://docs.docker.com/reference/compose-file/secrets/ | File vs environment, Swarm limits |
| Resource constraints | https://docs.docker.com/engine/containers/resource_constraints/ | cgroup v1 vs v2, effective values |
| Engine security | https://docs.docker.com/engine/security/ | Rootless, userns, daemon exposure |
| nginx | https://nginx.org/en/docs/ | Module directives and defaults for the installed branch |
| Caddy | https://caddyserver.com/docs/ | `reverse_proxy`, automatic HTTPS, command line |
| Traefik | https://doc.traefik.io/traefik/ | Routers, middlewares, entry points |
| PostgreSQL backup | https://www.postgresql.org/docs/current/backup.html | `pg_dump`, base backup, WAL archiving, PITR |
| Redis persistence | https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ | RDB vs AOF, fsync policy |
| systemd | https://www.freedesktop.org/software/systemd/man/ | Unit directives for the installed version |
| OWASP ASVS | https://asvs.owasp.org/ | Requirement identifiers for the edition |

## Evidence labels

- **Rendered** - seen in `docker compose config` output.
- **Inspected** - seen in `docker inspect`, logs or events.
- **Probed** - reached or failed from a stated network position.
- **Reported** - supplied by the user but not verified.
- **Unverified** - not started, probed or restored.

Use the labels in the report so a static review is not mistaken for a running stack.

## Citation guidance

- For a Compose key, cite the reference page, the installed Compose version and the date.
- For a proxy directive, cite the product, the directive page, the installed version and the date.
- For database backup, cite the PostgreSQL or Redis manual page and the engine version.
- For a security control, cite ASVS and the requirement, then say how it was verified.
- For internal evidence, give host, path, request, response and time; redact credentials and personal data.

Never cite a source you did not open. A blog snippet is not the manual.

## Retrieval log for this revision

| Date | Check | Result |
|---|---|---|
| 2026-12-09 | Docker Engine and Compose release pages | 29.10.1 and 5.8.1 recorded. |
| 2026-12-09 | nginx, Caddy, Traefik release pages | 1.30.8 / 1.31.10, 2.11.9 and 3.8.1 recorded. |
| 2026-12-09 | PostgreSQL and Redis release pages | 19.0 and 8.12.2 recorded. |

This records what was checked, not that every page was read in full. Re-verify before quoting in a deliverable.
