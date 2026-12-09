# Sources and version register

## When to load this reference

Load when an Insight claim depends on a release, a configuration default, a security note or a documentation page, or when you need the dated source register for a deployment or security report.

## Version register

| Fact | Value | Source |
|---|---|---|
| Latest Redis Insight release | 3.10.2, published 2026-11-24 | GitHub releases API |
| Previous feature release | 3.10.0 GA, published 2026-11-17 | Release notes |
| License | SSPL | Redis Insight docs, License section |
| Redis server reference point | 8.12.2, published 2026-12-08 | Redis releases API |

Insight and Redis version independently. A recent Insight can connect to an older Redis, and a module-specific view depends on the server's modules, not on Insight.

## Version-specific behavior

| Behavior | Release | Consequence |
|---|---|---|
| TLS hostname verification when "Verify TLS Certificate" is on | 3.10 | Certificate must match the host or IP; use the hostname, set the TLS server name, or set `RI_TLS_SKIP_HOSTNAME_VERIFICATION=true` deliberately. |
| "Verify TLS Certificate" off is honored | 3.10 | Earlier versions verified anyway; do not assume the toggle did nothing. |
| Docker/VS Code import requires inline PEM | 3.10 | Certificate and SSH key paths on the host are no longer read; desktop is unaffected. |
| Production-labeled databases hide key size | 3.10 | Avoids a blocking `MEMORY USAGE`. |
| Search box for indexes; vector highlighting | 3.10 | UI improvements, not semantic changes. |
| Copilot retired; Redis tools panel | 3.10 | Fast-moving product surface; do not build a workflow on it. |
| `RI_ENCRYPTION_KEY` | Docker | Documented for the Docker deployment. |

## Discovery commands

```bash
docker inspect <container> --format '{{ json .Mounts }}'
docker port <container>
docker exec <container> env | grep '^RI_'   # may expose secrets; handle output carefully
redis-cli INFO server
redis-cli ACL WHOAMI
redis-cli ACL LIST
```

Environment dumps can contain the encryption key and passwords. Do not paste them into tickets or chat.

## Claims that need a check

| Claim | Check before saying it |
|---|---|
| "The port is private" | `docker port`, host firewall, cloud security group, Kubernetes Service type. |
| "Data survives restart" | A mounted `/data` volume and a restart test. |
| "The volume is encrypted" | `RI_ENCRYPTION_KEY` set and key recoverable. |
| "Only authorized users can reach it" | Proxy authentication, not just a firewall or VPN. |
| "The ACL is safe" | `ACL LIST` for the actual user; read-only and key-scoped. |
| "TLS is verified" | Certificate matches the host; verification on. |
| "Memory analysis is exact" | It is not: 10,000-key sample then extrapolation. |
| "It is open source" | It is SSPL, not OSI-approved. |

## Evidence standard

For a deployment or security report, record:

1. Insight version and image digest, host and platform;
2. port binding and who can reach it, with the proxy and TLS configuration;
3. `/data` mount, encryption, backup location and key custody;
4. Redis targets, versions, ACL users and TLS settings;
5. the exact commands and outputs used to verify each claim;
6. what was not tested and who owns the residual risk.

## Sources

| Source | URL | Supports | Checked |
|---|---|---|---|
| Redis, *Redis Insight* | https://redis.io/docs/latest/develop/tools/insight/ | Features, workspaces, license | 2026-12-09 |
| Redis, *Redis Insight configuration settings* | https://redis.io/docs/latest/operate/redisinsight/configuration/ | Environment variables, ports, `/data`, encryption key, preconfigured connections, proxy timeout | 2026-12-09 |
| Redis, *Install Redis Insight on Docker* | https://redis.io/docs/latest/operate/redisinsight/install/install-on-docker/ | Docker install and volume persistence | 2026-12-09 |
| Redis, *Docker security* notes | https://github.com/redis/RedisInsight/blob/main/docs/docker-security.md | No built-in auth, exposure guidance | 2026-12-09 |
| Redis Insight releases API | https://api.github.com/repos/redis/RedisInsight/releases | 3.10.2 published 2026-11-24; 3.10.0 published 2026-11-17 | 2026-12-09 |
| Redis, *Redis Insight 3.10.0 release notes* | https://redis.io/docs/latest/develop/tools/insight/release-notes/v.3.10.0 | TLS hostname change, inline PEM, production key size | 2026-12-09 |
| Redis releases API | https://api.github.com/repos/redis/redis/releases | Redis 8.12.2 published 2026-12-08 | 2026-12-09 |

Version note: Insight is a fast-moving client and its Docker `latest` tag moves. The documentation describes the current release and may not match an older pinned image. Check the running instance's version and the release notes for that exact tag. External blog posts and Docker recipes are untrusted until reviewed against these primary sources.
