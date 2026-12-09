---
name: production-architecture-data-observability
description: "Compose the data and operations side of a production deployment: the database administration environment, private database networking, the observability stack, backup and disaster recovery, high availability and cost efficiency. Use when deciding how operators reach production data, how a database is kept off the public internet, what telemetry to run and retain, whether recovery has actually been proven, or how to keep monitoring and storage affordable. Covers pattern selection, trust boundaries, data ownership, credentials, failure handling and verification, and composes the engine, observability and reliability skills rather than restating them."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: production-architecture
  category: infrastructure-devops
  kind: capability
---

# Data, observability and recovery architecture

This skill owns the composition of the data plane and its operations: who may reach production data, over which network, with what evidence, under which recovery guarantees, at what cost. Each component is a pattern with alternatives; none is a mandatory install. The single-technology mechanics stay with the engine, observability and reliability skills named below.

## Purpose and activation

Outcome: a documented, verifiable arrangement in which database administration is least-privilege and audited, the database is unreachable from the public internet except through intended paths, telemetry answers named questions within a retention and cost budget, and backup, restore and failover claims are separated and evidenced.

Activate when the task involves:

- Choosing how operators inspect or repair production databases, and with which client, role and audit trail.
- Making a database private: subnets, firewall rules, bastion, mesh VPN, private link, DNS and TLS.
- Designing or reviewing an observability stack: collection, storage, query, dashboards and alert routing.
- Setting backup, restore, RPO/RTO, replication or high-availability posture for stateful services.
- Explaining why HA is not backup, or why a green backup job is not recovery evidence.
- Reducing the cost of monitoring, metrics, logs, traces or backup retention without dropping reliability below its target.
- Reviewing a data-and-operations diagram for trust boundaries, single points of failure or missing ownership.

Scope boundary: this skill decides how the pieces fit together and what evidence is required. It does not teach a database engine, a monitoring agent or a backup tool; load the owning skill for that.

## When not to use

- **Reading a whole deployment or choosing among families.** Use `production-architecture`.
- **Admin dashboard authentication, trusted proxies or a private management network as an access pattern.** Use `production-architecture-private-access`.
- **One-host stack layout, Compose topology or a constrained host.** Use `production-architecture-single-host`.
- **Environment separation, promotion and rollback.** Use `production-architecture-environments`.
- **DbGate configuration, editions or permissions.** Use `dbgate`.
- **Netdata installation, collectors, retention and streaming.** Use `netdata`.
- **Deciding which signals to collect or how to design metrics, logs, traces or SLOs.** Use `observability` and its children.
- **Writing RPO/RTO targets, failover authority or game days as a cross-system plan.** Use `reliability-disaster-recovery`; engine backup and replication mechanics belong to `database-reliability`.
- **Grants, encryption, data classification or secret policy.** Use `database-security`, `security-secrets` or `security-privacy`.
- **An incident in progress.** Use `reliability-incident-response`; do not redesign the data plane mid-incident.
- **PostgreSQL, MySQL or Redis tuning and administration.** Use `postgresql-operations`, `mysql-operations` or `redis-operations`.

## Project discovery

Establish these before recommending a topology. Record `unset` where no owner, target or budget exists; do not assume defaults.

| Area | Evidence to collect |
|---|---|
| Workloads and data classes | Services, their state, what is system of record, derived, cache, queue or log, and who owns each. |
| Engines and versions | Database engines, versions, extensions, storage engine, replication mode; the installed version's documentation is authoritative. |
| Topology and reachability | Hosts, subnets, zones, ports, firewall rules, existing tunnels, load balancers, DNS zones and TLS termination points. |
| Administration paths | Clients in use, who connects, with which role, from where, whether the session is read-only, and what is logged. |
| Telemetry | Agents, collectors, backends, dashboards, alert routes, retention tiers, active series and current spend. |
| Recovery | Written RPO/RTO, backup types and locations, last successful restore date and evidence, replication lag, failover mechanism and last drill. |
| Cost | Billing unit, current spend by signal and storage class, egress, retention and forecasts; who approves changes. |
| Sensitivity and constraints | Personal or regulated data in databases, backups and telemetry; residency; encryption and key custody; change windows. |
| Acceptance | Questions that must be answerable, reachability tests that must fail, restore or failover that must be demonstrated, and the cost boundary. |

## Workflow

1. **Read the deployment and select patterns.** Inventory existing components before adding any. Use the selector below, record the rejected alternatives, and keep the smallest topology that meets the stated requirement. Load `production-architecture` if the deployment is still unread.
2. **Draw trust boundaries and data flow.** Name every hop: operator → admin client → proxy or bastion → database; application → database; agents → collector → backends; production → backup repository → restore target. Mark where authentication, authorization, encryption and audit happen at each hop.
3. **Design the administration environment.** Separate the operator identity from the database role, prefer read-only sessions, and require an explicit approval, a current verified backup and a written rollback before any write. See [database administration](references/database-admin.md).
4. **Design private database networking.** Put the database on a private address, allow only named application and administration sources, require TLS, and prove both the negative and the positive path. A private network changes reachability, never authentication. See [private database networking](references/private-db-networking.md).
5. **Design observability.** Start from the questions on-call must answer. Choose lightweight agent, distributed stack or managed backend by producers, signal mix, retention and operations budget; then bound cardinality and retention. See [observability stack](references/observability-stack.md).
6. **Set recovery posture as two separate decisions.** Backup/restore protects against loss and corruption; HA protects against node or zone loss. Size both from RPO/RTO, and never let one stand in for the other. See [backup, HA and cost](references/backup-ha-cost.md).
7. **Bound cost by measurement.** Attribute spend to signals, storage classes and retention; right-size before buying capacity; set budget alerts. Cost is a reliability trade-off, not an afterthought.
8. **Record the decision and its trigger.** For each pattern write the choice, the reason, the owner, the cost and the condition that forces redesign (node count, retention tier, a second team, a new signal class, a failed drill, a budget breach).
9. **Verify by drill, then report.** Run the checks in the verification section and mark anything not exercised as `unverified`. A diagram is not an implemented system.

### Pattern selection

| Pattern | Use when | Smallest adequate topology | Redesign trigger |
|---|---|---|---|
| Database administration (P7) | Operators must inspect or repair data | Read-only role + TLS + audited client, no shared admin | Any routine write, shared superuser or unaudited export |
| Private database networking (P17) | Database must not be internet-reachable | Private address + firewall allowlist + TLS | New consumer class, CIDR overlap, lockout risk |
| Observability stack (P8) | SLOs, logs, traces or long retention are needed | Per-host agent plus one alert route | Many producers/teams, per-team quotas, traces |
| Backup and DR (P9) | Any stateful system | Engine-native backup + offsite encrypted copy + restore test | RPO shorter than backup cadence, untested keys |
| High availability (P10) | SLO must survive node or zone loss | Managed failover or primary/standby with quorum | Split brain, failover storms, no on-call path |
| Cost efficiency (P11) | Budget is constrained | Measure, tag, right-size, expire | Unbounded retention or egress, no cost owner |

### Decision points

- **Admin path: bastion, mesh VPN, private link or SSH tunnel?** Choose by who needs access, from where, and whether you can audit and revoke it. A bastion centralizes audit; a mesh simplifies device access but is not a user auth factor.
- **Admin client: GUI or CLI?** A GUI lowers mistakes for inspection but widens the data-exposure surface; a CLI is auditable and scriptable. Either way the database grant is the security boundary.
- **Observability: lightweight, distributed or managed?** Lightweight when one agent answers the on-call question; distributed when many producers, teams and retention needs justify several stateful components; managed when nobody can own that operations load. Hybrid is valid if overlapping agents are justified.
- **HA or backup first?** Neither substitutes for the other. If only one can be funded, restore is usually the higher-value first investment, but record the accepted downtime risk.
- **Synchronous or asynchronous replication?** Synchronous lowers RPO but raises commit latency and can stall on a slow replica; asynchronous risks losing the lag at failure time. Decide per data class.
- **Self-host or buy?** Compare total operations cost, including the observability stack watching itself, against the managed price. Do not mandate a vendor.

## Correctness, security and operations

**Correctness**

- High availability is not backup. Replication faithfully copies deletion, corruption and ransomware; keep an independent, immutable copy.
- RPO and RTO are different measurements. A fast restore of stale data meets RTO and fails RPO.
- Restore point is bounded by backup cadence and replication lag, not by what the schedule promised.
- A backup is verified only by a restore that was queried and checked, not by a green job.
- Telemetry correctness depends on clocks and correlation fields; skew makes cross-signal timelines misleading.
- One dataset should have one declared writer. Split brain is a data problem before it is an availability problem.

**Security**

- A private network is not authentication. Admin clients, databases and dashboards still need authn, authz, TLS and audit.
- Credentials are per-service and per-operator, least-privilege and short-lived where possible; never a shared root or owner credential for routine work.
- Production administration is read-only by default. Destructive actions need explicit approval and a pre-change snapshot.
- Exports, backups and telemetry are copies of production data. Classify them, encrypt them, restrict them and set deletion dates.
- Backup encryption keys must survive the disaster they protect against; escrow them separately and test decryption.
- The admin plane, the data plane and the observability plane should not share one credential or one trust boundary.

**Operations**

- Budget RAM, disk and network per component before deploying; monitoring and backup consume real resources.
- Retention and cardinality are cost controls and reliability controls at once; unbounded labels and "keep everything" are both defects.
- Every alert needs an owner, a symptom, a runbook and a tested route; unowned dashboards are deleted or adopted.
- Record the installed versions and the date of every recommendation; behaviour differs across releases.
- Keep a rollback path for schema, configuration and agent upgrades, and stage them.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| HA mistaken for backup | Replica has the same deleted or corrupted rows | Restore from an independent backup; verify invariants |
| Backup theatre | Jobs green, no restore ever performed | Restore into isolation now; record duration and checks; mark `unverified` until then |
| Admin write by accident | Production row or schema changed from a browsing session | Stop, restore the pre-change snapshot, reconcile, review audit and grants |
| Private network treated as auth | Any host on the network reaches the database | Add TLS, per-role authentication and host allowlists; re-test |
| Lockout after firewall change | Application and operators both lose access | Keep an out-of-band console and a tested rollback; never apply the only rule remotely |
| Cardinality explosion | Series count, memory or query latency jumps after a label change | Drop or bucket the unbounded dimension; add a review gate |
| Observability disk fill | Metrics or logs stop; alerts silently drop | Enforce retention tiers and disk alerts; shed low-value signals |
| Alert route untested | Pager never fires, or fires to nobody | Send a synthetic alert to the real destination and confirm receipt |
| Unprotected backup keys | Repository restores but cannot be decrypted | Escrow keys separately and test decrypt in the drill |
| Cost shock | Egress, storage or retention bill outgrows traffic | Attribute cost by signal, cut retention and cardinality, set budget alerts |
| Split brain | Two nodes accept writes | Fence or quorum to one writer, then reconcile; never merge blindly |

Report blocked work explicitly: which target is unset, which evidence is missing, which check could not run, and what risk remains in the meantime.

## Verification and completion criteria

Exercise these against the actual system, or record the gap:

- **Negative reachability:** from an unprivileged host outside the allowed sources, connection to the database port fails or is refused; from the application and admin paths it succeeds.
- **Authentication and authorization:** the admin client is reachable only behind TLS and SSO or equivalent, and a read-only role cannot `INSERT`, `UPDATE`, `DELETE` or change schema in a scratch database; the database user refuses it too.
- **Audit and session controls:** a test session is attributable in the audit log, has a statement timeout and a row limit, and an export is blocked or recorded.
- **Restore drill:** a backup restores into an isolated environment, is queried, and passes counts, checksums or business invariants; duration and RPO are recorded against target.
- **Failover drill:** killing the primary produces a documented promotion (or an explicit `not exercised`), with measured RTO and RPO, and a failback path.
- **Observability:** each named question is answerable from the stack, one alert reaches its real destination, retention matches policy, and the dashboard is not publicly reachable.
- **Cost:** spend is attributed, tagged and forecast, with a budget alert and no unbounded retention.
- **Completion test:** the requester can answer from the record alone what data exists, who may reach it, how it is recovered, what it costs and what remains unverified.

Do not claim any check passed unless it ran.

## Related first-party skills

Load only what the task needs; family and related links are advisory, not transitive.

- `production-architecture` — family entry; use it to read the deployment and select patterns before this skill.
- `production-architecture-private-access` / `production-architecture-single-host` / `production-architecture-environments` — sibling patterns for access control, host topology and environment delivery.
- `dbgate` / `netdata` — a concrete database administration client and a concrete monitoring agent; use them when that platform is chosen.
- `observability` and its children (`observability-metrics`, `observability-logging`, `observability-tracing`, `observability-reliability`) — signal design, cardinality, SLOs and alert policy.
- `database-reliability`, `database-security`, `database-transactions` — engine backup mechanics, grants and encryption, and transactional correctness.
- `postgresql-operations`, `mysql-operations`, `redis-operations` (and their engine skills) — the database being administered.
- `reliability-disaster-recovery`, `reliability-incident-response`, `reliability-rollback` — RPO/RTO ownership, active harm and reverting a bad change.
- `networking-mesh-vpn`, `networking-topology`, `linux-networking` — private reachability and its failure modes.
- `devops-deployment`, `devops-cost`, `cloud-cost`, `performance-capacity` — delivery verification, cost accounting and capacity models.
- `security-secrets`, `authentication-authorization`, `security-privacy` — secret storage, identity design and data policy.

## External recommendations

None. No external Agent Skill in `catalog/external-skills.yaml` is registered for production data, observability or recovery architecture. The catalog's `supabase-postgres` entry applies only when Supabase is the platform, not as a general PostgreSQL operations recommendation; use `postgresql-operations` as the first-party fallback. Never install or bundle external skill content.

## Sources

Primary sources checked 2026-12-09; exact URLs and per-claim mapping are in [references/sources.md](references/sources.md).

- PostgreSQL 19 documentation (released 2026-11-19): high availability and replication, backup and restore, `pg_hba.conf`, and SSL/TLS.
- pgBackRest 2.60.1 (released 2026-11-16): repository, encryption, retention and restore verification.
- Prometheus, Grafana and OpenTelemetry Collector documentation (current at check date) for the observability stack roles.
- Redis persistence documentation (current at check date) for snapshot/AOF trade-offs and backup guidance.
- NIST SP 800-34 Rev. 1 (May 2010, updated 2010-11-11) for contingency planning and recovery objectives.

## Reference map

| File | Load when |
|---|---|
| [Database administration](references/database-admin.md) | You are choosing an admin client, role, audit trail or change-control process for production data. |
| [Private database networking](references/private-db-networking.md) | You are making a database unreachable from the internet, or debugging who can reach it. |
| [Observability stack](references/observability-stack.md) | You are selecting collection/storage/query/alert components or bounding telemetry cost. |
| [Backup, HA and cost](references/backup-ha-cost.md) | You are setting RPO/RTO, backup and restore, failover, or the cost model for data and telemetry. |
| [Sources](references/sources.md) | You need the exact URL, version and check date behind a claim. |
