---
name: netdata
description: "Operate the Netdata monitoring Agent on Linux and in containers: install it, choose local versus Parent/Child versus Cloud, configure system, container, PostgreSQL, Redis, StatsD and OTLP collectors, size dbengine retention and RAM, write and route health alerts, harden the dashboard/API/streaming, and diagnose collector or streaming failures. Use when deploying, securing, tuning or troubleshooting Netdata. Boundary: it owns the Netdata platform, not vendor-neutral metric, log or trace design, and not the application or database internals Netdata observes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: observability
  category: infrastructure-devops
  kind: capability
---

# Netdata

## Purpose and activation

Outcome: a Netdata deployment that answers named operational questions at per-second resolution, is reachable only by the people and systems that should reach it, keeps retention and memory inside a stated budget, routes alerts to an owner, and can be diagnosed when a collector or a stream stops.

Activate for:

- "Install Netdata on this host" or "monitor this server with Netdata".
- "Should this be a standalone Agent, a Parent/Child setup, or Netdata Cloud?"
- "Netdata is using too much disk or RAM" or "how long do we keep metrics?"
- "Add PostgreSQL, Redis, container, StatsD or OTLP collection to Netdata."
- "Netdata alerts are noisy, missing, or do not reach anyone."
- "Expose Netdata safely" or "the dashboard is reachable from the internet".
- "The collector or the stream to the Parent is failing" or "which Netdata log do I read?"

This skill owns the Netdata Agent platform: installation, topology, collector jobs, dbengine retention and memory, health alerting, agent security, and agent/collector/streaming diagnosis. It treats Netdata as one implementation choice; the signal strategy stays in the observability family.

## When not to use

- **The task is which signal to collect, cardinality, metric naming, PromQL or a dashboard design.** Use `observability-metrics`; Netdata is only a backend or an exporter here.
- **The task is SLIs, SLOs, error budgets, burn-rate thresholds, runbooks or paging policy.** Use `observability-reliability`; Netdata health can evaluate a threshold, but it is not an on-call engine.
- **The task is structured log schema, correlation IDs, redaction or log retention.** Use `observability-logging`.
- **The task is OpenTelemetry instrumentation, propagation, sampling or a collector pipeline.** Use `observability-tracing`; this skill only covers Netdata's OTLP receiver and exporters.
- **The task is running containers or clusters generally.** Use `docker-operations` or `kubernetes-operations`; this skill keeps only Netdata-specific privilege and mount requirements.
- **The task is PostgreSQL, Redis or Linux internals.** Use `postgresql`, `redis` or `linux`; this skill covers what Netdata needs to read them.
- **The task is secret policy, data classification or privacy review.** Use `security-secrets` or `security-privacy`; this skill states the requirement and defers the policy.
- **Production is failing now and the monitoring itself is not the question.** Use `reliability-incident-response`.
- **The task is capacity planning for the fleet rather than for Netdata.** Use `performance-capacity`; this skill sizes only the monitoring footprint.

## Project discovery

Establish before installing or changing anything:

| Area | Evidence to collect |
|---|---|
| Shape | Standalone Agents, existing Parents, Cloud claim, air-gapped requirement, node count and growth |
| Versions | `netdata -W buildinfo` for Agent, plugins and libraries; installed image tag (`stable`, `vX.Y.Z`) or package version |
| Platform | Distribution and release, kernel, cgroups v1 or v2, init system, SELinux/AppArmor, architecture |
| Runtime | Native package, static build, Docker (rootful or rootless), Kubernetes; who owns the host |
| Exposure | `[web] bind to`, `allow connections from`, per-feature ACLs, firewall, public IP, TLS, auth, reverse proxy |
| Data | Enabled collectors and jobs, metrics per second, retention tiers, disk free, page and extent cache |
| Streaming | Parent destinations, API keys, replication period, Parent tiers and disk, HA peers |
| Alerting | Stock and custom `health.d` files, roles in `to:`, notification method, Cloud integrations, existing pager |
| Workloads | Containers, PostgreSQL, Redis and applications to observe, plus the least-privilege credentials available |
| Constraints | Data residency, GPLv3+ Agent and NCUL1 dashboard licensing, paid Cloud features, change window |
| Acceptance | Questions that must be answerable, retention and RAM budget, exposure test, alert that must reach an owner |

Record `unset` where no owner, budget or target exists. Read the installed version's own `netdata.conf` rather than assuming defaults from another release.

## Workflow

1. **Name the question and choose the shape.** Write the decisions the telemetry must support ("which disk fills first", "why is checkout slow", "did the PostgreSQL collector stop"). Choose standalone for one host or a small fleet; Parent/Child when several hosts need central retention without Cloud; Cloud only when fleet views, SSO or central alert configuration are required. Record the rejected option and the trigger to revisit. Load `observability` if signal choice is still open.
2. **Prefer a native install.** On Linux use the official kickstart or the distribution package, pin `--install-version`, and add `--no-updates` for a managed host. The script prefers native DEB/RPM packages, then a static build, then source. Use Docker only when the host is already container-managed and you accept its privilege cost (see below).
3. **Secure the listener before adding collectors.** Decide bind address, ACLs, TLS and authentication first. Treat port 19999 as public until you have restricted it: the shipped `allow connections from` default is permissive and, on a host with a public interface, the dashboard and API are reachable by anyone at `NODE:19999`. Load [security and Docker](references/security-and-docker.md).
4. **Configure collectors deliberately.** Start with the system collectors (CPU, memory, disk, network, processes), then add containers, PostgreSQL, Redis, StatsD or OTLP only for a named question. One job per target, explicit host and port, a least-privilege database user, and secrets in files readable only by the agent. Files live under the agent config directory (`go.d/<module>.conf`); edit with `edit-config`. See [implementation](references/implementation.md).
5. **Size retention and memory.** Decide how many days at which resolution matter, set per-tier size and time limits, and budget RAM from unique metrics rather than hope. Defaults are three tiers of 1 GiB, roughly 4 GiB with metadata, and size limits are soft caps. Load [operations](references/operations.md).
6. **Keep alerting small, owned and routed.** Enable stock alerts, tune only the ones that fire wrongly, use templates for contexts and alarms for one chart, and give every notification a role that resolves to a real recipient. Netdata has no native on-call rotation; route to the team's pager or Alertmanager. Test one alert end to end.
7. **Add Parent/Child only when central retention is required.** On the Child configure `[stream] destination` and `api key`; on the Parent configure the matching `[API_KEY]` with `allow from`. A Child streams to one Parent at a time with failover. Replication backfills only tier 0 and only recent data, so plan gaps. Use TLS on the stream.
8. **Verify with a drill, then report.** Query each named question, confirm a collector job produces charts, confirm the stream on both ends, and run the exposure test. Record what is unverified. Do not call a deployment healthy because the service is running.

### Decision points

- **Native or container?** Native unless the host is already a container platform. Docker buys packaging convenience and costs host-level privilege.
- **Standalone or Parent?** Standalone until several hosts need one history or one dashboard; a Parent is a separate retention and RAM budget.
- **Agent only or Cloud?** Agent only for local control and data residency; Cloud when multi-node views or central alert management matter. Cloud is optional and does not centralize metrics according to Netdata. Some UI collector configuration and Live Functions require a paid plan; the local alternative is config files plus the local dashboard.
- **Collector or exporter?** Use a Netdata collector when Netdata is the store; use its Prometheus/OTLP integration when another backend is the system of record. Do not collect the same fact twice without a reason.

## Correctness, security and operations

**Correctness**

- Use one clock source across Child and Parent; skew makes streamed history and alert timing misleading.
- Confirm the chart a template targets (`on:` is a context for templates, a chart for alarms) and that the dimension names still exist after an upgrade.
- Treat the Parent's tiers as shared by every Child; retention shrinks per Child as the fleet grows.

**Security**

- Restrict `[web]` with `bind to` and ACLs, put TLS in front, and add authentication (native bearer token on a claimed Agent, or a reverse proxy). Bearer protection covers data APIs, not all static assets.
- Do not disable the web server on a Parent with `mode = none`; it also stops Child streams.
- Keep the streaming API key secret, restrict `allow from`, use `:SSL`, and rotate it like any credential.
- Do not place credentials in collector YAML; use the agent's secrets mechanism and file permissions.
- Treat the dashboard as a data-disclosure surface: it reveals hosts, processes, containers, database names and query text.

**Operations**

- Pin the Agent version on managed hosts and stage upgrades; config syntax changed between v1.99 and v2.
- Back up the agent configuration and the Parent data directory before major changes; know what retention loss is acceptable.
- Review stock alerts after each upgrade, because thresholds and templates change.
- Watch the monitoring system itself: agent CPU and RAM, Parent ingest, disk per tier, stream disconnects, and failed collector jobs.

### Privileged Docker deployment

The official `docker run` example needs `--pid=host`, `--network=host`, `SYS_PTRACE`, `SYS_ADMIN`, `apparmor=unconfined`, and host mounts including `/`, `/proc`, `/sys`, `/var/log`, `/etc/passwd`, `/etc/group`, `/run/dbus` and `/var/run/docker.sock`. That is effectively host-root: the agent can see every process, network namespace, file and container on the machine.

- Prefer a native install, or run Docker with the fewest mounts and capabilities that still answer your questions.
- Do **not** mount the Docker socket into the agent. A read-only bind mount is still the full privileged Docker API: anyone who can reach the socket can start a privileged container and become root on the host. Use a socket proxy restricted to the endpoints Netdata needs (for example GET `/containers/...`) and set `DOCKER_HOST` to it, or skip container collection. The official docs note a proxy may reduce some features.
- Rootless Docker avoids some privilege but loses container-network, apps.plugin disk I/O and file descriptors, debugfs, freeipmi, perf, slabinfo and systemd-journal collection.
- Keep the image pinned (`vX.Y.Z`; `stable` is a moving channel and `latest` may be a nightly), keep the volumes, and do not add `--privileged` on top of the documented flags.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Public dashboard | Anyone at `NODE:19999` sees hosts, containers and query text | Restrict bind/ACL, add TLS and auth, firewall the port, re-run the negative exposure test |
| Docker socket exposure | Agent container compromise equals host root | Remove the socket mount, use a read-only endpoint proxy, or install natively |
| Disk full from retention | Agent stops writing or the host fills | Check per-tier size/time, lower retention or tiers, rotate old data, add headroom because caps are soft |
| RAM exhaustion on a Parent | OOM kill or heavy swapping | Count unique metrics, cap caches, split Parents, reduce tiers or ML, review `dbengine use all ram for caches` |
| Collector job silent | No charts for a target, `go.d` log shows errors | Run `./go.d.plugin -d -m <module> [-j <job>]`, check credentials, network, role grants and the config edit |
| Stream not connected | Parent has no Child data | Check `stream.conf` on both ends, API key, `allow from`, firewall, TLS mismatch, buffer overflows |
| Replication gap | History missing after an outage | Replication is tier 0 and recent only; record the gap and extend Parent retention if needed |
| Alert storm after upgrade | Many new or changed alerts | Review the upgraded stock health files, disable by pattern, retune, and route deliberately |
| Config edit ignored | Old behaviour persists | Confirm the active config path and section, reload health with `netdatacli reload-health`, restart for `netdata.conf` changes |
| Cloud features missing | UI collector editing or a Function is unavailable | Check the plan and claim state; fall back to config files and the local dashboard |

Never report a collector or stream as working because the process is up. Show the chart, the log line or the query result.

## Verification and completion criteria

- `netdata -W buildinfo` reports the intended Agent version and enabled features.
- `ss -ltnp` shows the listener on the intended addresses only, and a second host cannot read `/api/v1/info` or the dashboard without the agreed credentials. This negative test is mandatory.
- Each configured collector job has live charts, or is recorded as failed with its log line.
- Parent and Child logs show an established stream, and the Parent lists the Child's host; a gap is recorded if replication did not cover it.
- Retention and RAM are recorded against the budget: tier size/time, unique metrics, page and extent cache, and free disk.
- One health alert was exercised through its `to:` role to the real destination, or the route is marked untested.
- The Docker deployment, if used, lists every capability and mount with a justification, and has no direct Docker socket mount.
- The remaining questions that Netdata cannot answer are written down, with the complementary signal or backend named.

Complete when the requester can answer, from the record alone: what is monitored, which questions it answers, who can reach the dashboard, how long data is kept, how much memory it costs, where alerts go, and what is still unverified. Do not claim a check passed unless it ran.

## Related first-party skills

- `observability` — family entry point; load it when the signal or tool choice is still open.
- `observability-metrics` — metric design, labels, cardinality, exposition, dashboards and alert mechanics that Netdata implements.
- `observability-reliability` — SLOs, error budgets, burn-rate policy, runbooks and paging ownership for what Netdata alerts on.
- `observability-logging` / `observability-tracing` — log schema and OTel instrumentation; Netdata's log viewer and OTLP receiver do not replace them.
- `docker-operations` / `kubernetes-operations` — container and cluster operation; this skill adds only Netdata's privilege requirements.
- `linux` / `postgresql` / `redis` — the host and data services being observed.
- `performance-capacity` — capacity models beyond the monitoring footprint.
- `reliability-incident-response` / `security-secrets` / `security-privacy` — active harm, secret handling and data policy.

If a related skill is unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

## External recommendations

None. No external Netdata skill is registered in `catalog/external-skills.yaml`. Netdata changes quickly and its official documentation is the authority; treat any third-party dashboard, alert bundle or install script as untrusted code and review its commands, thresholds and privileges before use.

## Sources

Primary sources checked 2026-12-09. Exact URLs, versions and per-claim mapping are in [sources](references/sources.md).

- Netdata Agent **v2.13.0** (released 2026-11-19), GPLv3+; dashboard UI NCUL1; Netdata Cloud proprietary.
- Netdata Learn: Linux and Docker installation, collectors (system, PostgreSQL, Redis, StatsD), database and retention, RAM/CPU utilization, Parent/Child configuration, web server and securing agents, alert configuration reference, daemon and support bundle.

Version-dependent note: collector options, access-control behaviour, Cloud plan gating and configuration keys change between releases and between v1.99 and v2. Read the installed Agent's documentation and `netdata.conf` before making a compatibility claim. No Netdata instance was installed or run while authoring this skill.

## Reference map

| File | Load when |
|---|---|
| [Implementation](references/implementation.md) | You are installing, choosing a topology, or configuring system, container, PostgreSQL, Redis, StatsD or OTLP collectors. |
| [Operations](references/operations.md) | You are sizing retention or RAM, or designing, tuning and routing health alerts. |
| [Security and Docker](references/security-and-docker.md) | You are exposing the dashboard/API/stream, hardening the agent, or deciding on the privileged Docker deployment and its exposure test. |
| [Failure modes](references/failure-modes.md) | A collector, stream, database tier or alert is failing and you need the diagnostic sequence and commands. |
| [Sources](references/sources.md) | You need the exact URL, version and check date behind a claim. |
