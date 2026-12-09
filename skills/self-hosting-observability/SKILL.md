---
name: self-hosting-observability
description: "Deploy and operate Uptime Kuma as the uptime monitor for a self-hosted estate: design HTTP, TCP, DNS, push and keyword monitors, wire notification channels, keep the SQLite volume on POSIX-locking storage, publish read-only status pages, and satisfy the WebSocket and trusted-proxy requirements of a reverse proxy. Use when standing up, exposing, backing up or troubleshooting a self-hosted status monitor. Boundary: it owns the Uptime Kuma service, not vendor-neutral signal design, SLO policy or the workloads it checks."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: self-hosting
  category: infrastructure-devops
  kind: capability
---

# Self-hosting observability

Uptime Kuma is a small self-hosted monitor: it polls endpoints, records heartbeats in SQLite, raises notifications and renders status pages. Its failure modes are concentrated in three places — the SQLite volume, the WebSocket-aware reverse proxy, and the exposure of an admin UI that has no meaningful multi-tenant model. Treat it as a read-only observer of other systems, not as a control plane.

## Purpose and activation

Outcome: a monitor that checks the services you actually depend on, notifies a named owner through a tested channel, keeps its data on storage that supports SQLite locking, exposes only a read-only status page anonymously, and can be backed up and restored.

Activate for:

- "Stand up Uptime Kuma on this host" or "monitor these services".
- "Add a monitor for HTTP, TCP, DNS, ping, a keyword or a push heartbeat."
- "Alerts are not arriving" or "which notification channel should we use?"
- "The dashboard hangs behind our reverse proxy" or "client IPs are wrong in the logs".
- "Publish a public status page" or "hide a service from the status page".
- "Back up, restore or upgrade Uptime Kuma."
- "Should the status monitor be able to check internal-only services?"

This skill owns the Uptime Kuma service: deployment, monitors, notifications, status pages, maintenance windows, data volume, proxy integration, backup and upgrade. It does not own the signal strategy for the estate.

## When not to use

- **The task is which signals or SLOs the estate needs, metric design, tracing or log schema.** Use `observability`, `observability-metrics`, `observability-reliability` or `observability-logging`; Uptime Kuma is one synthetic-check implementation.
- **The task is a full metrics/dashboard stack or long-term retention.** Use `observability` and its children; Uptime Kuma stores heartbeats, not a metrics time series.
- **The workload being monitored is failing right now.** Use `reliability-incident-response`; fix the service before tuning its monitor.
- **The container itself is OOM-killed, throttled or losing logs.** Use `docker-operations`.
- **The proxy TLS, routing or header policy is the question.** Use `reverse-proxy`, `reverse-proxy-routing` or `reverse-proxy-security`; this skill states only what Uptime Kuma needs from the proxy.
- **The disk, filesystem, inode or backup medium is the concern.** Use `linux-storage`.
- **The task is secret storage for webhook tokens or monitor credentials.** Use `security-secrets`.
- **The task is updating many containers automatically.** Use `self-hosting-update-automation`.

## Project discovery

Establish before deploying or changing:

| Area | Evidence to collect |
|---|---|
| Runtime | Docker or non-Docker; host OS; Node version (non-Docker needs ≥ 20.4); container image tag |
| Version | Running Uptime Kuma version; v1, v2 or v3 beta; migration state |
| Data | Path behind `/app/data`; filesystem type; free space; last backup and last restore |
| Exposure | Bind address and port; reverse proxy; TLS; whether the admin UI or only the status page is reachable |
| Proxy | WebSocket headers; `Trust Proxy` setting; whether the proxy overwrites `X-Forwarded-*` |
| Monitors | Targets, types, intervals, retries, timeouts, credentials, dependencies |
| Notifications | Providers, webhook secrets, recipients, last successful delivery |
| Status pages | Slugs, domains, shown monitors, whether any are public |
| Access | Admin account, 2FA, who else can log in, no documented RBAC |
| Constraints | Maintenance windows, change freeze, data residency, monitoring dependencies |
| Acceptance | Services that must alert, maximum detection delay, exposure test, restore test |

Record `unset` where no owner or target exists. Do not assume defaults from another release; read the running instance's settings.

## Workflow

1. **Separate the observer from the observed.** Decide what this instance is allowed to check. A monitor that can reach internal admin networks is a credential-bearing foothold; list the targets and the least-privileged credentials available for each.
2. **Choose a deployment.** Use Docker with a pinned `2.x.x` tag (the `2` channel is the documented recommendation) and a local named volume or directory for `/app/data`. Use a non-Docker install (Node ≥ 20.4 + PM2) only when container tooling is unavailable. Never put the data directory on NFS or another share without reliable POSIX file locks.
3. **Bind privately and proxy deliberately.** Publish the UI only on loopback or a private address. Terminate TLS at a reverse proxy and pass the WebSocket upgrade. Do not expose the admin dashboard publicly; the status page is the only intended anonymous surface.
4. **Configure the proxy contract.** Pass `Upgrade` and `Connection` headers, forward the original host, and avoid a subdirectory mount (Uptime Kuma does not support one). Enable `Trust Proxy` only when the instance is reachable *only* through a proxy that strips and rewrites `X-Forwarded-For`; otherwise a client can forge its address.
5. **Create the admin account immediately.** Set a strong password, enable 2FA, and close the first-run window before the service is reachable by anyone else. Treat the account as all-powerful: there is no documented per-user RBAC.
6. **Design monitors from questions.** For each dependency, choose the cheapest check that answers "is it usable": HTTP status and body keyword for a web endpoint, TCP for a port, DNS for resolution, push for a cron job or backup that reports in, JSON query for an API field. Set interval, retries and timeout together; a monitor faster than the retry budget creates flapping.
7. **Wire notifications to an owner.** Create one channel per recipient or team, use a provider supported natively or via Apprise, keep webhook tokens in a secret store, and send a test notification. A monitor with no tested route is a dashboard ornament.
8. **Use maintenance windows.** Schedule a window for planned work so notifications are suppressed and the status page shows the maintenance message. Choose manual, single-window, cron or recurring to match the change calendar.
9. **Publish status pages narrowly.** Create a slug, select only the monitors intended for public view, and attach a domain only if you can forward `Host`/`X-Forwarded-Host`. Remember the page caches for five minutes and refreshes every five.
10. **Back up and drill.** Stop or snapshot the container, copy `/app/data`, and restore into a scratch instance. Only then claim the data is recoverable.
11. **Report.** Record versions, exposure, monitors, notification routes, backup evidence and everything unverified.

### Decision points

- **Docker or native?** Docker for packaging and a pinned image; native when you cannot accept container tooling. Both need the same volume and proxy discipline.
- **Full or slim image?** The slim tag drops embedded MariaDB and Chromium; choose it only if you do not need the browser-engine monitor or embedded database.
- **Rootless or standard?** Rootless reduces privilege but the project documents feature gaps, including the Docker monitor; the data directory must be owned by `node:node` (1000:1000).
- **Internal or external checks?** Internal checks catch more, but the instance then holds internal reachability and credentials; isolate it accordingly.
- **Status page public or private?** Public only for a deliberately redacted, read-only page; everything else stays behind auth.

## Correctness, security and operations

**Correctness**

- A heartbeat is only evidence if the check could have failed. Verify a monitor by pointing it at a known-down and a known-up target.
- Interval, retry and timeout interact. A timeout longer than the interval stacks requests; retries shorter than the flap duration alert on transient errors.
- Push monitors are only as trustworthy as the sender. A cron job that never runs leaves a green monitor; require an expected heartbeat period and alert on absence.
- Status pages cache for five minutes, so a status page is not a live view and must not be the only alert path.
- Keyword and JSON checks must assert content that changes on failure, not a string present in an error page.

**Security**

- The admin UI is the sensitive surface. Bind it privately, require TLS, enable 2FA, and audit who can log in.
- Status pages are anonymous by design. Every monitor shown there leaks a name, URL or hostname; choose each one explicitly.
- Notification providers hold webhook URLs and tokens that can post into team channels; store them as secrets and rotate on staff change.
- Monitors may hold credentials for checked services. Use read-only, per-service accounts and never a domain administrator.
- A Docker monitor needs the Docker socket, which is host root even read-only. Avoid it, or use a restricted socket proxy.
- `Trust Proxy` with a spoofable header corrupts audit logs and any IP-based decision. Enable it only behind a single trusted hop.

**Operations**

- Pin the image and read the release notes before upgrading. The v1→v2 migration is documented and requires a backup; a v2→v3 migration guide exists as beta.
- Watch the observer itself: disk growth from heartbeats, SQLite integrity, notification delivery, and the proxy connection.
- Keep the monitor independent of the things it watches where possible; a monitor on the same host as the service cannot report that host's failure.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| SQLite on a network share | Corrupted database, failed writes, container restart loops | Move `/app/data` to a local volume or directory with POSIX locks; restore the last good copy |
| WebSocket not proxied | UI loads then reconnects forever; "connection lost" | Pass `Upgrade`/`Connection`, disable proxy buffering for the socket, verify in the browser network tab |
| Subdirectory mount | Assets or socket fail under `/uptime-kuma` | Use a dedicated host or subdomain; the project does not support a subdirectory |
| Trust Proxy misconfigured | Logs show the proxy or a forged client IP | Enable only behind a single trusted proxy that overwrites the header; otherwise disable |
| Untested notification | Alerts silently never arrive | Send a test, check provider logs, rotate an expired token |
| Disk full | Instance stops recording, writes fail | Bound heartbeat retention, expand the volume deliberately, back up first |
| Upgrade without backup | Failed migration, lost history | Restore the pre-upgrade `/app/data` copy; follow the migration guide |
| Admin exposed before bootstrap | Unknown party creates the first admin | Isolate the instance, recreate from a known-clean volume, review access |
| Docker socket mount | Container compromise equals host root | Remove the socket, use a restricted proxy, or drop the Docker monitor |
| Status page trusted as live | Operator misses an outage during the cache window | Keep an independent alert path; shorten expectations, not the cache |

Report what could not be verified: a proxy you could not inspect, a notification you could not deliver, or a restore you were not permitted to run.

## Verification and completion criteria

- The running version and image tag are recorded, and the tag is pinned rather than floating.
- `/app/data` is on a filesystem with working POSIX locks; a `PRAGMA integrity_check` on a copy reports `ok`.
- A request from a second host cannot reach the dashboard without authentication, while the intended status page is anonymously readable. Record both results.
- The WebSocket connects through the proxy and survives a page reload; the browser shows no upgrade error.
- Each notification channel delivered a test message to its real destination, or is marked untested.
- A maintenance window suppresses notifications and appears on the selected status page.
- A backup restored into a scratch instance shows the expected monitors and history.
- Monitors that hold credentials use least-privilege accounts; the Docker socket is absent or proxy-restricted.
- Unverified steps and residual risk are written down.

Complete when the requester can answer from the record: what is monitored, who is notified, who can reach the UI, where data lives, how it is backed up, and what remains unverified. Do not claim a check passed unless it ran.

## Related first-party skills

- `self-hosting` — family entry point; use it when the broader exposure, authentication or backup policy is still open.
- `observability`, `observability-reliability`, `observability-metrics` — signal strategy, SLOs and metrics; Uptime Kuma is one synthetic check.
- `reverse-proxy`, `reverse-proxy-routing`, `reverse-proxy-security` — TLS, WebSocket proxying and trusted-header policy.
- `docker-operations` / `docker-security` — container runtime, volume and isolation mechanics.
- `linux-storage` — the disk and filesystem under the SQLite volume.
- `security-secrets` / `security-privacy` — webhook and monitor credentials, status-page disclosure.
- `self-hosting-update-automation` — updating the monitor and the containers it watches.
- `reliability-incident-response` / `reliability-rollback` — active incidents and reverting a bad change.

If a related skill is unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

## External recommendations

None. No external Uptime Kuma skill is registered in `catalog/external-skills.yaml`, and the project's own wiki is the authority. Treat third-party install scripts, dashboards and notification bundles as untrusted code and review their commands, tokens and privileges before use.

## Sources

Primary sources checked 2026-12-09. Exact URLs, versions and per-claim mapping are in [sources](references/sources.md).

- Uptime Kuma **2.5.13**, released 2026-12-01; MIT licence.
- Uptime Kuma wiki: install, Docker tags, reverse proxy, status page, maintenance, notification methods.

Version-dependent note: tags, migration guides and proxy behaviour change between v1, v2 and the v3 beta. Read the installed release's pages before making a compatibility claim. No Uptime Kuma instance was installed or run while authoring this skill.

## Reference map

| File | Load when |
|---|---|
| [Uptime Kuma](references/uptime-kuma.md) | You are designing monitors, notifications, status pages or maintenance windows. |
| [Volume and proxy](references/volume-and-proxy.md) | You are placing the SQLite volume, backing up/restoring, or configuring the reverse proxy and trusted headers. |
| [Failure modes](references/failure-modes.md) | The instance is corrupt, unreachable, not alerting or exposed, and you need a diagnostic sequence. |
| [Sources](references/sources.md) | You need the exact URL, version and check date behind a claim. |
