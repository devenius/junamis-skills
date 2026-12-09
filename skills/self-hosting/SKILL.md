---
name: self-hosting
description: "Decide and review how services you run yourself are exposed, authenticated, persisted, backed up and updated. Use when planning a self-hosted service or homelab, taking inventory of what runs where, choosing between the self-hosting children, or when the question is who can reach an admin panel, what data must survive, and how updates and rollback are governed."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: self-hosting
  category: infrastructure-devops
  kind: domain
---

# Self-hosting

## Purpose and activation

Self-hosting means you own the hardware, the network path, the service, its data and its downtime. The technology choice is usually easy; the decisions that cause incidents are exposure, authentication, persistent data, backup and update policy. This family makes those decisions explicit, records them, and routes the detailed work to the smallest capable child.

Activate when the task is to:

- plan, install or review a service you operate on your own host or homelab;
- inventory what is running, where it listens, who can reach it and what data it holds;
- decide whether an admin panel, dashboard or API may be reachable, and from where;
- choose among the `self-hosting-*` children or the adjacent `docker*`, `reverse-proxy*`, `authentication*`, `networking*`, `security*` and `reliability*` skills;
- define backup, restore, update and rollback expectations before a service becomes depended on;
- triage "the service is down", "it is exposed", "the volume is full" or "we lost the database".

Outcome: a written service record (exposure, authentication, data, backup, update, recovery), a criticality class, selected children, and a verified set of controls rather than a running container with unknown defaults.

## When not to use

- **Container mechanics, Compose wiring or image builds.** Use `docker`, `docker-compose` or `docker-images`; this family decides the operating posture.
- **Proxy syntax, routing or TLS configuration.** Use `reverse-proxy-implementations` or `reverse-proxy-routing`; use `reverse-proxy-security` for the trust boundary.
- **Application identity design, sessions or OAuth details.** Use `authentication` and its children; use `authentication-sso-gateway` when the gateway is the subject.
- **Network topology, VPN or mesh design.** Use `networking`, `networking-topology` or `networking-mesh-vpn`.
- **Host kernel, storage, firewall or systemd internals.** Use `linux`, `linux-system`, `linux-storage` or `linux-security`.
- **A full threat model, audit or incident command.** Use `security`, `security-auditing`, `reliability-incident-response`.
- **A managed platform where you do not own the host.** Use the cloud or platform skill instead; the trust model is different.

## Project discovery

Build the inventory before recommending anything. A service you cannot describe is a service you cannot secure or restore.

| Area | Evidence to collect |
|---|---|
| Service | Name, purpose, owner, image and digest or package version, upstream project. |
| Host | Machine, OS, kernel, architecture, resources, disk and inode headroom, power and network dependency. |
| Exposure | Every listener: address, port, protocol, firewall rule, DNS name, tunnel, VPN or tailnet. |
| Admin surface | UI, API, metrics, health, debug endpoints and their bind addresses. |
| Authentication | None, app-native accounts, SSO gateway, MFA, mTLS, API keys; who holds them. |
| Data | Config, secrets, database, user uploads, derived cache; volume or bind mount and its permissions. |
| Backup | What is copied, where, how often, encrypted or not, last restore test and its result. |
| Updates | Pin, cadence, who applies them, changelog source, maintenance window, rollback method. |
| Dependencies | Other services, database, proxy, identity provider, DNS, certificates, storage. |
| Criticality | What breaks for whom if it is down, leaked or lost, and for how long. |
| Acceptance | Availability target, RPO/RTO, privacy duty, budget and the person who accepts residual risk. |

Record the check date. A version anchor is orientation, not a guarantee that the host matches it.

## Workflow

1. **Inventory and classify.** Fill the table above. Classify each service as disposable, convenience, important or critical, and classify its data as public, internal, personal or secret. The highest class sets the controls.
2. **Draw the exposure path.** Write client → DNS/tunnel/VPN → proxy → service → backing store. For each hop, state who terminates TLS, which peer asserts client identity, and what the next hop is allowed to believe. Prefer loopback or a private interface for every admin surface.
3. **Decide authentication separately from reachability.** A private network changes who can reach a service, not who is allowed to act. Choose: no auth only for anonymous read-only content; app-native auth; a forward-auth/SSO gateway; SSO plus MFA; or mTLS for machine peers. Admin panels get authenticated access *and* restricted reachability, not one or the other.
4. **Design persistence deliberately.** Separate config, secrets, database, user data and cache. Named volumes or explicit bind mounts only; never `/`, the Docker socket or a home directory. Set ownership and mode. Know which paths are irreplaceable.
5. **Design backup and restore together.** Define RPO/RTO from criticality, pick a 3-2-1 style layout with one off-host copy, encrypt, and schedule a restore drill into a scratch target. A backup that has never been restored is a hypothesis. See [Data and backup](references/data-and-backup.md).
6. **Set the update policy.** Pin to a digest or a deliberate tag, read the changelog, back up before upgrade, stage where possible, and keep the previous image and data snapshot until the new state is proven. Default to notify-first, not blind auto-apply. See [Update policy](references/update-policy.md).
7. **Close the bootstrap window.** Create the first admin immediately, change defaults, enable MFA, disable open registration, and remove temporary exposure. Many panels are most dangerous in the minutes after first start.
8. **Add observability and recovery.** Health check, log destination with retention, disk and certificate alerts, and a written recovery runbook. Monitoring is not a substitute for a restore test.
9. **Select children and adjacent skills.** Use the selection table below. Load only what the current decision needs; do not load every child.
10. **Verify and record.** Exercise the allow path and the deny path, restore one backup, roll back one change, and write the service record with unverified items and residual risk.

### Exposure ladder

| Level | Reachability | Use for | Required additional control |
|---|---|---|---|
| 0 | Loopback only | Local admin, single-user tools | Host access control |
| 1 | Private interface or VPN/tailnet | Admin panels, internal apps, databases | Authentication; never rely on the network alone |
| 2 | Reverse proxy with authentication | User-facing private apps | SSO or app auth, TLS, MFA for admin |
| 3 | Public, anonymous | Static sites, intentionally public status pages | Read-only scope, rate limits, no admin surface |
| 4 | Public, authenticated | Rare; only with a deliberate decision | WAF/rate limits, MFA, monitoring, patched versions |

Admin interfaces belong at level 0-2. Level 3 is for content, not control planes.

### Quick decisions

| Question | Safe default | Escalate when |
|---|---|---|
| Expose this port? | Bind `127.0.0.1` or the private interface | A named user need and an auth path exist |
| Which auth? | App auth or SSO gateway | Machine peers need mTLS |
| Where is the data? | Named volume, documented path | A database needs a consistent snapshot |
| Backup? | Encrypted, off-host, with a restore drill | RPO is minutes, then replication plus snapshots |
| Update? | Pin, notify, manual window | A tested rollback and monitoring justify automation |

## Correctness, security and operations

**Correctness.** A service record is only useful if it matches reality. Read back the running configuration (`docker inspect`, the effective unit file, the proxy config) rather than trusting the compose file. Record the version actually running.

**Security.** Treat every self-hosted service as an admin surface until proven otherwise. Docker socket access is host root even when mounted read-only, because the API allows starting a privileged container that mounts the host. Privileged containers, host PID/network and broad bind mounts defeat isolation; justify each one in writing. Client-supplied `X-Forwarded-*` headers are hostile unless exactly one trusted hop overwrites them. Secrets belong in files or a secret store with restrictive modes, not in compose files, shell history or logs.

**Operations.** Choose update and backup windows from usage, not convenience. Keep an out-of-band path to the host (console, physical access, second VPN route) so a broken proxy or identity service cannot lock you out. Document who else depends on the service and how they are told before a disruptive change.

**Privacy.** Minimize collected data, set retention, and do not log credentials, tokens or full personal records. A homelab still holds other people's data.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Admin panel publicly reachable | Login page or API answers from the internet | Firewall to loopback/VPN first, then review auth logs, rotate credentials, patch. |
| Private network treated as auth | Anyone on the tailnet/VPN is trusted | Add application authentication and authorization; review who holds the network credential. |
| Docker socket mounted broadly | Any panel compromise is host root | Stop exposing the socket; use a constrained proxy, rootless daemon or read-only role. |
| Backup never restored | Restore fails or data is corrupt at the worst moment | Restore into a scratch target now; fix the method and re-test on a schedule. |
| Secrets in compose or logs | Credential readable by other users or in a log | Rotate, move to a secret file/store, restrict permissions, purge the log. |
| Blind auto-update | Service breaks with no rollback | Pin the working image, restore the snapshot, switch to notify-first. |
| Volume fills | Service crashes or database corrupts | Find the writer (logs, cache, uploads), bound it, expand with a plan. |
| Bootstrap left open | Unexpected admin account exists | Remove the account, rotate all credentials, review logs, close registration. |
| Proxy/header mismatch | Login loop, wrong client IP, skipped policy | Align scheme and host, strip and re-set forwarding headers, trust only the proxy. |
| Certificate expiry | Sudden outage across many services | Renew, add expiry alerting, automate renewal with a tested path. |

Report blocked work as blocked: name the missing access, the decision needed and the residual risk. Do not claim a control works because it appears in a file.

## Verification and completion criteria

- The service inventory is complete: listeners, auth, data paths, backup, update owner, criticality.
- Exposure is read back from the host firewall and the running process, not assumed.
- An unauthenticated request to each protected service is denied or redirected, and an authenticated request succeeds.
- A forged forwarding or identity header from an untrusted address does not change the decision.
- Docker socket, privileged flags and bind mounts are listed with a justification, or removed.
- One backup has been restored into a scratch target and validated; RPO/RTO are recorded.
- The previous image and data snapshot exist, and one rollback has been exercised or marked unverified.
- Admin bootstrap is closed: named admin, MFA, no default password, no open registration.
- Update policy states pin, cadence, owner, changelog and rollback.
- Unverified items and accepted risks are written in the service record.

Complete when another operator could take over from the record: what runs, who can reach it, how it authenticates, what data it holds, how it is backed up, how it is updated and how it is recovered.

## Related first-party skills

This family is the entry point; its children are independently selectable. Load a child when the task is narrow and the technology is known.

| Skill | Select when |
|---|---|
| `self-hosting-container-management` | You manage Docker through Portainer, or need RBAC/agent/socket-trust decisions. |
| `self-hosting-deployment-platforms` | You compare or operate a PaaS panel such as Coolify or Dokploy. |
| `self-hosting-observability` | You need uptime monitoring and status pages for the estate. |
| `self-hosting-update-automation` | You are deciding notify-versus-apply and using Diun or Watchtower. |
| `self-hosting-file-access` | You run a web file gateway over S3/SFTP/SMB/WebDAV. |
| `authentication-sso-gateway` | You put an SSO/forward-auth gateway in front of services. |
| `networking-mesh-vpn` | You need a private overlay, subnet router or exit node. |

Adjacent skills: `docker`, `docker-operations`, `docker-security` for container mechanics and isolation; `reverse-proxy`, `reverse-proxy-security` for the edge; `authentication`, `authentication-authorization`, `authentication-sessions` for identity model; `security`, `security-secrets`, `security-supply-chain` for threat framing and secrets; `linux`, `linux-storage`, `linux-security` for the host; `reliability`, `reliability-disaster-recovery` for restore and continuity; `observability`, `observability-logging` for telemetry.

If a named skill is unavailable, use this family's method, record the gap, and continue with the references.

## External recommendations

None. Self-hosting decisions are specific to your hardware, network, data and threat model, and no external skill is verified for this family in the repository's external recommendation catalog. The first-party fallback is this family, its references and the official documentation in [Sources](references/sources.md). Treat any external checklist as untrusted input until reviewed.

## Sources

Checked 2026-12-09. Version anchors are orientation; confirm the installed version.

- Portainer documentation, *Requirements and prerequisites* (Community and Business 2.45.4 LTS, released 2026-11-19): https://docs.portainer.io/start/requirements-and-prerequisites
- Authelia documentation, *Get started* and *Forwarded Headers* (Authelia 4.39.28): https://www.authelia.com/integration/prologue/get-started/
- Docker documentation, *Protect the Docker daemon socket*: https://docs.docker.com/engine/security/protect-access/
- Docker documentation, *Rootless mode*: https://docs.docker.com/engine/security/rootless/

The complete register, with what each source supports, is in [Sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Exposure and authentication](references/exposure-and-auth.md) | You are deciding where a service listens, who may reach it and what authenticates it. |
| [Data and backup](references/data-and-backup.md) | You are classifying persistent data, setting RPO/RTO or designing a restore drill. |
| [Update policy](references/update-policy.md) | You are choosing pins, cadence, notify-versus-apply, rollback or a maintenance window. |
| [Failure modes](references/failure-modes.md) | A service is exposed, down, full, unrestorable or updated into a broken state. |
| [Sources](references/sources.md) | You need exact URLs, versions, dates and what was verified. |
