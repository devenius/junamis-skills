---
name: redis-insight
description: "Deploy and use Redis Insight safely as a GUI client for Redis: choose desktop, Docker, Kubernetes or cloud, persist and encrypt the /data store, bind to loopback or an authenticated TLS proxy, configure connections with ACL users and verified TLS, restrict administration, and work in the browser, Workbench, Search workspace, Profiler and Slow Log. Use when installing Redis Insight, exposing it to a team, storing database credentials, analyzing memory, or backing up its data directory."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis
  category: data-persistence
  kind: capability
---

# Redis Insight

## Purpose and activation

Own the Redis Insight client deployment and its safe use. Insight is a GUI application that connects to a Redis server or a Redis-compatible product; it holds no dataset of its own, but its `/data` directory holds saved connections, credentials and query history. The deliverable is a deployment choice, an exposure and authentication model, a persistence and encryption plan, a connection and ACL setup, and a backup routine that treats the data directory as a secret.

Activate when:

- installing Redis Insight on a desktop, in Docker, in Kubernetes, on a cloud host, or in the Redis Cloud console or VS Code extension;
- exposing one Insight instance to a team or behind a reverse proxy;
- storing database passwords or TLS client keys in Insight;
- connecting with an ACL user, TLS, an SSH tunnel or a preconfigured connection file;
- investigating memory, slow commands or a search index through the GUI;
- deciding how to back up, migrate or destroy Insight's `/data` volume.

## When not to use

| Concern | Use instead |
|---|---|
| Redis memory, eviction, persistence, replication, failover | `redis-operations` |
| ACL design, TLS on the Redis server, private networking, secret rotation | `redis-security` |
| Writing and tuning `FT.*` queries or index schemas | `redis-search` |
| Key and value modeling | `redis-data-model` |
| Cache policy or invalidation | `redis-caching` |
| General desktop or web UI design | `frontend`, `ui-ux-design` |
| Redis server installation and upgrades | `redis-operations` and the provider documentation |

This skill owns the Insight client: its deployment, exposure, `/data` store, connection setup and workspace limits. It links to the server-side skills instead of restating them.

## Project discovery

Establish before installing or sharing an instance:

| Area | What to find |
|---|---|
| Audience | One developer on a laptop, or a team reaching a shared instance? |
| Deployment | Desktop app, Docker, Kubernetes, cloud VM, Redis Cloud console or VS Code. |
| Version | Exact Insight release and image digest; the Docker `latest` tag moves. |
| Network | Who can reach the port; loopback, private network, VPN, bastion or public. |
| Auth in front | Whether a reverse proxy or SSO provides authentication, since the Docker image has none. |
| `/data` | Volume or mount, size, who can read it, how it is backed up and destroyed. |
| Encryption | Whether `RI_ENCRYPTION_KEY` is set and where the key is stored. |
| Targets | Which Redis servers and versions, standalone, Sentinel or Cluster, and whether modules are present. |
| ACL | Which Redis user Insight connects as, and whether it is least-privilege and allowed to run `INFO`. |
| TLS | Per-connection TLS settings, CA, client certificate, and whether hostname verification is on. |
| Acceptance | The tasks the GUI must support and the data it must never expose. |

```bash
docker --version
docker run --rm redis/redisinsight:latest --version   # verify tag, then pin a digest
redis-cli INFO server
redis-cli ACL LIST
```

Record whether each value is observed or assumed. A running container and a documented default can disagree.

## Workflow

1. **Choose the deployment.** A desktop app for one person; Docker or Kubernetes for a shared team instance; the cloud console or VS Code extension when the provider hosts it. Shared use raises every security question below.
2. **Pin the version.** Use an explicit release tag or image digest, not `latest`. Record the version in the runbook so an upgrade is a decision.
3. **Persist `/data`.** Attach a named volume or a Kubernetes persistent volume. Without it, connections and history vanish with the container.
4. **Set the encryption key.** Provide `RI_ENCRYPTION_KEY` from a secret manager, not a shell history or compose file committed to Git. The same key must be supplied on every later run or the stored data cannot be decrypted.
5. **Do not expose the port.** Bind to loopback or a private interface, or keep the container on an internal network. If a team needs access, put an authenticating TLS reverse proxy in front; the Docker image has no login or user management.
6. **Configure server-side TLS if the proxy terminates there.** `RI_SERVER_TLS_KEY` and `RI_SERVER_TLS_CERT` make Insight serve HTTPS itself, but they do not add authentication.
7. **Create a least-privilege Redis ACL user.** Grant only the commands and key patterns the investigation needs. The user must be allowed to run `INFO`. Do not connect as `default` with full access.
8. **Add connections deliberately.** Set host, port, TLS with CA and optional client certificate, username and password. Prefer per-connection TLS verification. In 3.10, verification also checks the hostname, so a certificate issued only for a host name fails when connecting by IP.
9. **Restrict administration on shared instances.** `RI_DATABASE_MANAGEMENT=false` disables adding, editing and deleting connections, so users cannot repoint Insight at another database.
10. **Use the right workspace.** Browser for key inspection, Workbench or CLI for commands, Search workspace for index and query work, Profiler and Slow Log for performance, Pub/Sub for channels.
11. **Treat memory analysis as an estimate.** Database analysis inspects at most 10,000 keys and extrapolates; it is a triage view, not a byte-exact accounting.
12. **Back up `/data` as a secret.** The volume contains saved passwords and history, encrypted only if a key was set. Losing the volume loses connections; losing the key makes the data unrecoverable.
13. **Plan upgrades and teardown.** Rehearse an upgrade with the same volume and key, and define how the volume is securely destroyed when the instance is retired.

### Deployment options

| Option | Default port | Persistence | Auth | Best for |
|---|---|---|---|---|
| Desktop (Windows, macOS, Linux) | 5530 | App data under the user home directory | Local OS user | One developer |
| Docker | 5540 | `/data` volume | None built in | Shared or reproducible team instance behind a proxy |
| Kubernetes | Chart-defined | Persistent volume | None built in; use ingress auth and network policy | Platform-hosted instance |
| Cloud VM | 5540 if Docker | Volume on the host | None built in | A bastion-reached instance |
| Redis Cloud console | Provider-hosted | Provider-managed | Provider account | Managed Redis |
| VS Code extension | Embedded | Editor-managed | Editor/OS | Ad hoc inspection |

Ports and defaults are configuration, not promises. Confirm with the running instance.

## Exposure, authentication and TLS

- The Docker image has no built-in login or user management. Anyone who reaches the port can use saved connections and stored passwords.
- Bind to `127.0.0.1` for local use, or place Insight behind a reverse proxy that authenticates and terminates TLS. Never publish port 5540 directly to the internet.
- Reverse proxies need a request timeout over 30 seconds because some Insight requests are long-running. Path-rewriting is not supported; use `RI_PROXY_PATH` for a subpath.
- `RI_APP_HOST`, `RI_APP_PORT` and `RI_PROXY_PATH` control how the UI is reached. Changing them changes the attack surface; document each value and confirm the rest against the installed version's configuration reference.
- Per-connection TLS to Redis is separate from TLS to the Insight UI. Verify both. Turning off certificate verification for a database connection hides a real problem.
- Insight uses Redis ACL users for database authentication. Least privilege is enforced on the Redis side, not by the GUI. See `redis-security`.

## `/data`, secrets and backup

| Item | Where | Sensitivity | Handling |
|---|---|---|---|
| Saved connections and passwords | SQLite under `/data` | Secret | Encrypt with `RI_ENCRYPTION_KEY`; restrict volume access. |
| Workbench and query history | SQLite under `/data` | May contain data and personal data | Treat as sensitive; scrub before sharing. |
| Encryption key | External secret manager | Critical | Losing it makes `/data` unrecoverable; leaking it exposes all stored credentials. |
| TLS client keys | Connection configuration | Secret | Use short-lived certificates where possible. |
| Logs | `/data/logs` (Docker) | May contain connection details | Rotate and restrict. |

Back up the volume only if you intend to keep the connections and history, and store the backup with the same care as the encryption key. Redis data backup (RDB/AOF) and Insight `/data` backup are different concerns with different sensitivity; see `redis-operations` for the former.

## Workspaces and limits

| Workspace | Use | Limit to respect |
|---|---|---|
| Browser | Inspect and edit strings, lists, hashes, sets, sorted sets, streams, JSON, arrays and vector sets; group by namespace; format values | `MEMORY USAGE` on huge keys can block the server; production-labeled databases hide the key size column in 3.10. |
| Workbench / CLI | Run commands with autocomplete or in raw mode | It runs with your ACL; no extra authorization. |
| Search workspace | List and create indexes, edit queries, run Profile and Explain, save queries | Query semantics belong to `redis-search`. |
| Profiler | Real-time command stream | Overhead on a busy server; use briefly. |
| Slow Log | Inspect slow commands | Bounded by server slow-log settings. |
| Memory analysis | Type distribution, expiry summary, top keys and namespaces, historical reports | At most 10,000 keys are analyzed, then extrapolated. |
| Pub/Sub | Inspect channels and messages | May expose message payloads. |

The Docker build also exposes an API documented at `/api/docs`. Treat it as a second, unauthenticated interface unless a proxy protects it.

## Correctness, security and operations

**Correctness.** Insight shows what the connected server returns; it is not a source of truth. A stale connection, a replica endpoint or the wrong database index explains most "wrong data" reports. Check the connection target before doubting the data.

**Security.** The default Docker posture is unauthenticated and credential-bearing. The minimum safe shared setup is a private network, an authenticating TLS proxy, a least-privilege Redis ACL user, an encrypted `/data` volume and a restricted admin mode. Never commit connection exports containing passwords.

**Performance.** The browser, memory analysis, Profiler and large queries all issue commands against the server. On production use a read-only ACL user, avoid full keyspace scans and huge values, and stop the Profiler when done.

**Operations.** Pin the version, persist the volume, record the encryption key in the secret manager, and rehearse restore and upgrade. A container restart without the volume is a reset; a restart without the key is data loss.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Port published publicly | Anyone can reach saved connections | Remove the mapping, bind privately, add an authenticating proxy, rotate every stored credential. |
| Missing volume | Connections gone after restart | Recreate the volume and reconnect; next time mount `/data`. |
| Missing encryption key | Stored data cannot be decrypted | Restore the key from the secret manager; without it, discard and reconnect. |
| Leaked `/data` backup | Database passwords exposed | Rotate all Redis credentials and TLS keys; re-encrypt. |
| Full-access ACL user | Insight can run destructive commands | Replace with a least-privilege user; keep admin work in a separate connection. |
| Hostname-mismatched TLS | Connection fails after 3.10 | Use the correct hostname in the certificate, set the TLS server name, or deliberately set `RI_TLS_SKIP_HOSTNAME_VERIFICATION=true` with a documented reason. |
| Proxy timeout | Long requests fail through the proxy | Raise the reverse-proxy timeout above 30 seconds. |
| Path-rewrite proxy | Blank UI or broken assets | Use `RI_PROXY_PATH`; rewriting is unsupported. |
| Memory analysis misread | Numbers do not match `INFO memory` | Remember the 10,000-key sample and extrapolation; use server metrics for exact accounting. |
| Credentials in an export file | Secret in Git or chat | Rotate immediately; treat the export as compromised. |

Recovery rule: the Redis dataset is not in Insight. Restoring Insight restores convenience and credentials, not data. Never treat the GUI as a backup of Redis.

## Verification and completion criteria

```bash
docker ps
docker inspect <container> --format '{{ json .Mounts }}'
redis-cli INFO server
redis-cli ACL WHOAMI
redis-cli --tls --cacert ca.pem -h <host> -p 6379 PING
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5540/
```

- **Exposure:** the port is loopback or private, or a proxy enforces authentication and TLS. A direct public bind is a blocking finding.
- **Persistence:** a `/data` volume is mounted, survives a restart, and is backed up as a secret.
- **Encryption:** `RI_ENCRYPTION_KEY` is set from a secret manager and recoverable.
- **ACL:** the connection uses a named least-privilege user that can run `INFO`, not the unrestricted default.
- **TLS:** certificate verification is on and the certificate matches the host, or the exception is documented.
- **Administration:** shared instances set `RI_DATABASE_MANAGEMENT=false` unless there is a reason not to.
- **Limits:** users know the 10,000-key memory-analysis cap and the unauthenticated API.
- **Evidence:** version, commands, screenshots or outputs, and anything not tested are reported. Never claim a check passed unless it ran.

Complete when the instance is deployed deliberately, reachable only by the intended audience, encrypted and backed up as a secret, connected with least privilege, and documented well enough for another operator to reproduce or destroy it. If the audience or exposure cannot be determined, report `blocked` and do not expose the port.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `redis` | The family role or topology is unsettled | Family routing |
| `redis-operations` | The question is server memory, persistence or failover | Server operation |
| `redis-security` | ACL design, TLS on the server, network policy or secret rotation | Server-side security |
| `redis-search` | The Search workspace is used to write or tune queries | Query semantics |
| `redis-data-model` | Inspecting or editing keys raises a modeling question | Data model |
| `security-secrets` | The `/data` volume, encryption key or connection export must be handled | Secret handling |
| `docker-security` / `kubernetes-security` | The container or pod exposure is the problem | Platform security |

A deployment task normally needs this skill plus `redis-security`; add `redis-operations` only when server behavior is in scope.

## External recommendations

None. `catalog/external-skills.yaml` contains no verified external skill for Redis Insight, Redis GUI clients or container exposure. No external content is bundled. Use the official Redis Insight documentation and this skill's references, and treat third-party Docker recipes as untrusted until reviewed.

## Sources

- Redis, *Redis Insight* (checked 2026-12-09): https://redis.io/docs/latest/develop/tools/insight/
- Redis, *Redis Insight configuration settings* (checked 2026-12-09): https://redis.io/docs/latest/operate/redisinsight/configuration/
- Redis, *Install Redis Insight on Docker* (checked 2026-12-09): https://redis.io/docs/latest/operate/redisinsight/install/install-on-docker/
- Redis, *Docker security* notes for Redis Insight (checked 2026-12-09): https://github.com/redis/RedisInsight/blob/main/docs/docker-security.md
- Redis Insight releases, 3.10.2 published 2026-11-24 (checked 2026-12-09): https://api.github.com/repos/redis/RedisInsight/releases
- Redis Insight 3.10.0 release notes (checked 2026-12-09): https://redis.io/docs/latest/develop/tools/insight/release-notes/v.3.10.0

Version-dependent note: the 3.10 TLS hostname-check change, the inline-PEM import change for Docker and VS Code, and the production key-size behavior are 3.10-specific. `RI_ENCRYPTION_KEY` is documented for Docker. Redis Insight is licensed under SSPL, which is not an OSI-approved open-source license; do not describe it as simply "open source".

## Reference map

| File | Load when |
|---|---|
| [Deployment](references/deployment.md) | Installing desktop, Docker or Kubernetes, choosing ports and volumes, configuring environment variables and a reverse proxy |
| [Security and secrets](references/security-and-secrets.md) | Exposing the UI, setting up ACL and TLS, restricting administration, or handling `/data`, the encryption key and backups |
| [Workspaces](references/workspaces.md) | Using the browser, Workbench, Search workspace, Profiler, Slow Log or memory analysis, and their limits |
| [Sources](references/sources.md) | A claim depends on a version, a configuration default or a documentation page, or you need the dated source register |
