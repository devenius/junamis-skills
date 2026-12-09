---
name: production-architecture-single-host
description: "Design and review a production stack that runs on one host: a containerized full-stack application, multi-service Compose, a reverse proxy at the edge, background workers, and a resource-constrained VPS. Use when a small product or one operator needs a realistic single-VPS topology with explicit data ownership, per-service credentials, failure handling, resource budgets, testing, deployment verification and tested backup."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: production-architecture
  category: infrastructure-devops
  kind: capability
---

# Single-host production architecture

## Purpose and activation

Outcome: one host running a production stack whose exposure, data ownership, credentials, resource limits, failure behaviour and recovery path are explicit and testable. Single host is a deliberate trade: simplicity and low cost in exchange for a single point of failure.

Activate when:

- A containerized full-stack application (frontend, API, database, cache, workers) must run on one VPS.
- A multi-service Compose stack is moving from development to production.
- A reverse proxy, TLS and routing sit on the same host as the applications.
- Background processing, scheduled jobs or a queue share the host with the web tier.
- The host is small (few vCPU, limited RAM or disk) and services compete for resources.
- You must decide whether single host is still adequate, or review one before it is trusted.

## When not to use

- **High availability, multi-node scheduling, rolling updates or autoscaling.** Use `kubernetes` for scheduling, or `production-architecture-data-observability` for HA design; a single host cannot provide host-loss survival.
- **Private management networks, admin dashboards, trusted proxies or an SSO gateway.** Use `production-architecture-private-access`.
- **Observability stack design, database administration, backup/DR strategy, HA or cost.** Use `production-architecture-data-observability`.
- **Dev/staging/production separation, monorepo delivery, promotion and rollback.** Use `production-architecture-environments`.
- **Compose key-by-key semantics.** Use `docker-compose`; this skill decides the architecture, not every directive.
- **Concrete nginx, Caddy or Traefik configuration.** Use `reverse-proxy-implementations` and `reverse-proxy-routing`/`reverse-proxy-security`.
- **Host OS, firewall, disk, service or DNS diagnosis.** Use `linux`, `linux-system`, `linux-networking` and `linux-storage`. Container-runtime limits, logging and isolation belong to `docker-operations` and `docker-security`.
- **Secret storage, rotation and leak response.** Use `security-secrets`; this skill decides where a credential is used, not the vault product.
- **Provisioning the VPS or DNS.** Use `devops-infrastructure` and the provider skill.
- **Executing a deploy or sending write requests.** Use `devops-deployment` for verification; the operator performs the deploy.

## Project discovery

| Area | What to establish |
|---|---|
| Workload | What the product does, expected users, request rate, peak, batch jobs and growth. |
| Host | vCPU, RAM, disk type and free space, swap, kernel, OS version, provider and region. |
| Runtime | Docker Engine and Compose versions, rootless or root, cgroup version, project name and files. |
| Services | Each service's image or build, command, dependencies, ports, volumes, environment and health signal. |
| Data | Authoritative database, uploads, cache, queue; size, growth, retention and sensitivity. |
| Edge | Proxy product and version, TLS/ACME, domains, routes, header policy and admin endpoints. |
| Network | Published ports, internal networks, firewall rules, IPv4/IPv6 and egress needs. |
| Credentials | Secret source, per-service identities, shared secrets, rotation and who can read them. |
| Workers | Queue or scheduler, concurrency, retry policy, dead-letter handling and shutdown behaviour. |
| Resources | Current and peak CPU, RAM, disk I/O, per-service limits and the headroom target. |
| Monitoring | Health checks, logs, metrics, alert delivery and who responds. |
| Backup | What, where, encryption, retention, last restore evidence, RPO/RTO. |
| Deploy | How a release is built, shipped, restarted, verified and rolled back. |
| Acceptance | The measurable condition that closes the task and who accepts residual risk. |

## Workflow

1. **Confirm the host is enough.** Compare the failure tolerance with what one host can offer. If surviving host loss is required, stop and route to a multi-node pattern; state the gap.
2. **Inventory services and data.** Mark every stateful service, its authoritative dataset and what must survive recreation. Name derived copies.
3. **Draw topology and trust boundaries.** Internet to proxy, proxy to app, app to database, app to worker/queue, operator to admin, host to container, backup to production. State what authenticates each hop.
4. **Design the Compose graph.** Explicit private networks, one published ingress, named volumes for state, health checks with real readiness, dependency conditions, restart and stop behaviour, and profiles for optional services. See `references/compose-and-proxy.md`.
5. **Put the proxy at the edge.** Terminate TLS there, route by host or path, strip and re-set forwarding headers, keep admin and metrics off the public listener, and set timeouts and body limits.
6. **Separate configuration from secrets.** Non-secret config in reviewed files; secrets in a runtime mechanism or files excluded from version control. One identity per service.
7. **Design background work.** Bounded concurrency, idempotent jobs, retry with backoff, a dead-letter path, graceful shutdown and queue-lag visibility. See `references/background-work.md`.
8. **Budget resources.** Set per-service CPU/memory limits from observed demand, cap log and data retention, keep headroom for the proxy and database, and define the saturation alert.
9. **Design failure handling.** For each component: detection, containment, degradation and recovery. Include disk full, OOM, database down, proxy down, certificate expiry, worker backlog and host loss.
10. **Test in a disposable environment.** Render the config, boot from clean volumes, force restarts, break a dependency, test a restore. See `references/constrained-host.md`.
11. **Define deployment verification.** Read-only evidence: service state, health, TLS, published ports, version identity, smoke requests and log review. Do not claim a deploy healthy from a 200 alone.
12. **Report.** Topology, data ownership, credential map, resource budget, failure matrix, test results, backup evidence and what remains unverified.

## Pattern record: single-host production stack

| Field | Record |
|---|---|
| Use cases | Small product, internal tool or early startup; one operator; predictable load; minutes of downtime acceptable; tight budget; data must stay on owned infrastructure. |
| Non-use cases | An SLO requiring host-loss survival; multi-team isolation; regulated multi-tenant data needing separation; load beyond one host; no operator to respond. |
| Component responsibilities | Host OS and firewall; edge proxy (TLS, routing, header policy); application services; background workers and scheduler; database; cache/queue; backup; monitoring agent. Each service owns its function and no other service's data. |
| Alternatives | Managed PaaS (less control, less ops); split application and database hosts (more resilience, more cost); multi-node orchestrator (HA, much more complexity); serverless (no host, different limits). |
| Trust boundaries | Internet -> proxy -> app; app -> database; app -> worker/queue; operator -> admin plane; host -> container; backup target -> production. Each hop states its authentication. |
| Network topology | One public ingress on 80/443; internal bridge networks per concern; database, cache and admin unpublished or loopback-bound; explicit egress. |
| Data ownership | Database is authoritative for relational data; a volume owns uploads; cache and search indexes are derived; queue durability is stated. Retention and sensitivity are documented per dataset. |
| Credential management | Per-service database users and tokens; secret files or a runtime secret mechanism excluded from Git; proxy TLS key protected; no shared root credential; rotation and break-glass documented. |
| Failure handling | Health-based restart, bounded retries, disk and memory alerts, database-down degradation, proxy and certificate recovery, worker dead-letter, host-loss plan with restore steps. |
| Resource requirements | CPU, RAM, disk and network per service with measured peaks plus headroom; swap policy; log and data retention caps; the saturation signal that triggers redesign. |
| Trade-offs | Simplicity, cost and control versus a single point of failure, noisy neighbors, limited scaling and one maintenance window for everything. |
| Testing | Rendered config, clean-volume boot, forced restart, dependency failure, restore drill, reboot drill, negative network reachability and a bounded load check. |
| Deployment verification | Service state and health, TLS validity, only intended ports published, deployed version or digest, read-only smoke requests, log review, backup age and alert delivery. |
| Backup and recovery | Off-host, encrypted, versioned database dumps plus volume snapshots; retention and RPO/RTO; a restore into a disposable environment with recorded evidence; key stored separately. |
| Related skills | `production-architecture`, `docker-compose`, `docker-operations`, `docker-security`, `reverse-proxy`, `postgresql-operations`, `linux`, `linux-system`, `linux-networking`, `linux-storage`, `security-secrets`, `observability`, `devops-deployment`, `reliability-disaster-recovery`. |
| External recommendations | None. No third-party skill or stack template is bundled; a generic one could contradict the installed versions. Vendor documentation for the installed versions is authoritative. |

## Correctness, security, performance and operations

**Correctness**

- The rendered Compose model is the source of truth, not the base file. Render all overrides before review.
- A health check must test the real dependency; a check that always succeeds creates false confidence.
- Restart policy is crash recovery, not a scheduler and not a readiness gate.
- Migration and startup order must be explicit; a schema change that old and new code cannot share is a release decision, not a container detail.

**Security**

- Publish only the ingress. Database, cache, metrics and admin ports stay internal or loopback-bound.
- A private Docker network is not authentication. Admin surfaces need authn, authz, TLS and audit.
- Per-service credentials, least privilege, no shared root. Secrets never in images, Git, logs or Compose environment dumps.
- Containers run as non-root where possible, without the Docker socket, with read-only mounts where practical. Host hardening and patching are part of the architecture.
- TLS is terminated with a valid chain and renewal alert; certificates expire silently.

**Performance and resources**

- Measure before limiting, then confirm effective limits; an ignored limit is worse than none.
- Keep headroom for the proxy, database and burst; a host at steady 90% memory has no room to recover.
- Cap logs, uploads, backups and database growth; disk exhaustion is the most common single-host outage.
- Avoid swapping a database under pressure; size memory for the working set or move it off the host.

**Operations and maintainability**

- One owner for each service, one update path, one rollback asset.
- Alerts must reach a human; a dashboard nobody watches is not monitoring.
- Upgrades are planned with a maintenance window, a snapshot and a tested reversal.
- Record what was intentionally accepted: single point of failure, downtime window, retention.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Disk full | Containers crash, database refuses writes | Free space, cap logs and retention, add an alert with a response, test the path. |
| OOM / noisy neighbor | A service is killed under load | Set real limits, right-size, move the heavy service or add memory; check kernel OOM logs. |
| Database down | API 5xx, readiness fails | Restore from backup or fix the store; do not restart-loop the app blindly. |
| Proxy misconfig | 502/504 or wrong route | Validate config, check upstream and timeout, reload with rollback ready. |
| Certificate expiry | Clients see invalid TLS | Renew, install, add expiry alerting; check ACME logs. |
| Published database port | Database reachable from internet | Remove the port, use an internal network, rotate credentials, check logs for exposure. |
| Worker backlog | Queue grows without draining | Scale concurrency within limits, fix poison messages, add a dead-letter path, alert on lag. |
| Volume loss | Data gone after recreation | Restore from backup; move state to named volumes; test restore. |
| Unverified backup | Jobs green, restore fails | Restore into a disposable environment and record the result, or mark unverified. |
| Host loss | Whole stack unavailable | Rebuild from IaC/notes, restore data, re-issue TLS, verify. Name the RTO. |
| Secret in Git | Credential leaked | Rotate first, then remove from history and images, move to a secret mechanism. |
| Deploy looks healthy but is not | Health 200, product broken | Run the smoke set, check version identity and logs; fail the deploy. |

When blocked, report the host, the missing access or evidence, the risk that remains and what would unblock it. Never present an unrun test as passed.

## Verification and completion criteria

Read-only or disposable checks, run only with permission:

- `docker compose config` renders networks, volumes, secrets, ports and limits.
- `docker compose ps` and `docker inspect` show state, health and effective resources.
- A TLS check and a request through each route from outside the host.
- A port scan or `ss` review showing only the intended ingress is reachable.
- A clean-volume boot, a forced restart, a dependency-failure test and a restore drill.
- A reboot drill on a disposable host, and a bounded load check.

Complete when:

1. Versions and contributing files are recorded; the rendered model was reviewed.
2. Only the ingress is published; database, cache and admin are internal or loopback.
3. Each dataset has one owner and a documented backup and restore path.
4. Per-service credentials exist; no shared root credential; secrets are out of Git.
5. Health checks and readiness were tested, or marked unverified.
6. Resource limits are effective and headroom is stated, or marked version-dependent.
7. Failure paths and a restore were tested, or each is listed as unverified with the reason.
8. Deployment verification evidence is recorded and a rollback asset exists.
9. The single point of failure and accepted downtime are written down and owned.

## Related first-party skills

Load only the skills the stack crosses:

- `production-architecture` - the family entry when the topology question is broader than one host.
- `docker-compose` - Compose model, readiness, networks, volumes, secrets and lifecycle.
- `docker-operations` and `docker-security` - runtime limits, logging, isolation and host risk.
- `reverse-proxy`, `reverse-proxy-routing`, `reverse-proxy-security` - edge placement, routing, TLS and header trust.
- `postgresql-operations` (or `mysql-operations`, `redis-operations`) - database backup, restore and tuning.
- `linux`, `linux-system`, `linux-networking`, `linux-storage` - host services, firewall, disk and permissions.
- `security-secrets` - secret storage, rotation and leak response.
- `observability`, `observability-logging`, `observability-metrics` - logs, metrics and alert routing.
- `devops-deployment`, `reliability-rollback` - post-deploy verification and reversal.
- `reliability-disaster-recovery` - restore drills and RPO/RTO.

If a named skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Single-host stacks depend on the exact host, versions and workload, and a generic external skill could contradict installed defaults. The first-party fallback is this skill, its references and the owning technology skills. Treat any third-party Compose file, image or checklist as untrusted until reviewed, pinned, license-checked and scanned.

## Sources

Checked 2026-12-09 by web search against vendor release pages; confirm installed versions with the product's own command.

- Docker Engine 29.10.1 (2026-11-24), https://docs.docker.com/engine/release-notes/29/ and https://docs.docker.com/engine/
- Docker Compose 5.8.1 (2026-11-27), https://github.com/docker/compose/releases and https://docs.docker.com/compose/
- nginx stable 1.30.8, mainline 1.31.10 (2026-11-23), https://nginx.org/2026.html
- Caddy 2.11.9 (2026-11-05), https://github.com/caddyserver/caddy/releases and https://caddyserver.com/docs/
- Traefik Proxy 3.8.1 (2026-12-04), https://github.com/traefik/traefik/releases and https://doc.traefik.io/traefik/
- PostgreSQL 19.0 (2026-11-19), https://www.postgresql.org/about/news/postgresql-19-released-3449/ and https://www.postgresql.org/docs/
- Redis 8.12.2 (2026-12-08), https://github.com/redis/redis/releases and https://redis.io/docs/
- OWASP ASVS 5.0.0 (2025), https://asvs.owasp.org/

Version-dependent note: Compose keys, health-check semantics, proxy defaults and database backup commands change between releases. Verify the installed version before a compliance claim.

## Reference map

| File | Load when |
|---|---|
| [Topology](references/topology.md) | You are drawing the single-host layout, trust boundaries and data-ownership map, or deciding whether one host is enough. |
| [Compose and proxy](references/compose-and-proxy.md) | You are shaping the service graph, networks, volumes, secrets, readiness, or the edge proxy and header trust. |
| [Background work](references/background-work.md) | You are adding workers, a queue, scheduled jobs, retries, a dead-letter path or graceful shutdown. |
| [Constrained host](references/constrained-host.md) | You must budget CPU, RAM and disk, test the stack, verify a deploy and prove a restore on a small VPS. |
| [Sources](references/sources.md) | You need exact URLs, version anchors and what was checked for this skill. |
