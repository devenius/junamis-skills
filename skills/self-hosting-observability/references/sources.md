# Uptime Kuma sources

## Check date

All sources were checked on **2026-12-09**. Versions are the latest release visible at that date. No Uptime Kuma instance was installed or run while authoring this skill; behaviour is from the official documentation, not from experiment.

## Version and licence anchors

| Item | Value | Source |
|---|---|---|
| Uptime Kuma | **2.5.13**, published 2026-12-01 | <https://github.com/louislam/uptime-kuma/releases> (API: <https://api.github.com/repos/louislam/uptime-kuma/releases/latest>) |
| Licence | MIT | <https://github.com/louislam/uptime-kuma/blob/master/LICENSE> |
| Recommended image tags | `2`, `2-slim`, `2.x.x`; `latest` deprecated and points to v1 | <https://github.com/louislam/uptime-kuma/wiki/Docker-Tags> |

## Official documentation

| Topic | URL | What it supports |
|---|---|---|
| Install | <https://github.com/louislam/uptime-kuma/wiki/%F0%9F%94%A7-How-to-Install> | Docker/Compose commands, `/app/data`, POSIX lock warning, Node ≥ 20.4, PM2 |
| Docker tags | <https://github.com/louislam/uptime-kuma/wiki/Docker-Tags> | Tag meanings, slim vs full, rootless caveats, `latest` deprecation |
| Reverse proxy | <https://github.com/louislam/uptime-kuma/wiki/Reverse-Proxy> | WebSocket `Upgrade`/`Connection`, no subdirectory, `Trust Proxy` |
| Status page | <https://github.com/louislam/uptime-kuma/wiki/Status-Page> | Public audience, 5-minute cache, `default` slug, domains, iframe/clickjacking |
| Maintenance | <https://github.com/louislam/uptime-kuma/wiki/Maintenance> | v1.19.0+, notification suppression, status-page message, schedule strategies |
| Notifications | <https://github.com/louislam/uptime-kuma/wiki/Notification-Methods> | Native providers and Apprise |
| Reset password | <https://github.com/louislam/uptime-kuma/wiki/Reset-Password-via-CLI> | Recovery from admin lockout |
| Environment variables | <https://github.com/louislam/uptime-kuma/wiki/Environment-Variables> | Runtime configuration knobs |
| Migration v1→v2 | <https://github.com/louislam/uptime-kuma/wiki/Migration-From-v1-To-v2> | Backup and upgrade steps |
| Migration v2→v3 (beta) | <https://github.com/louislam/uptime-kuma/wiki/Migration-From-v2-To-v3> | Beta upgrade path |

## SQLite references

- SQLite, *How To Corrupt An SQLite Database File* — file locking problems: <https://www.sqlite.org/howtocorrupt.html#_file_locking_problems>
- SQLite, *FAQ* — NFS and network filesystem caveats: <https://www.sqlite.org/faq.html#q5>

## Version-dependent notes

- Tags, migration guides and proxy behaviour change between v1, v2 and the v3 beta. Re-check the installed release's pages before a compatibility claim.
- The wiki documents no per-user RBAC; confirm against the installed version rather than assuming a future role model.
- Third-party install scripts, dashboards and notification bundles are untrusted; review their commands, tokens and privileges.
