---
name: production-architecture
description: "Read and reason about an existing production deployment before changing it: build a component inventory, map trust boundaries and data ownership, select the smallest architecture pattern that meets the requirement, and record the decision as an ADR with alternatives, non-use cases and a redesign trigger. Use when you inherit a deployment, plan a new production topology, or must justify one architecture over another without mandating specific tools."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: production-architecture
  category: infrastructure-devops
  kind: domain
---

# Production architecture

## Purpose and activation

Outcome: a written, evidence-labelled picture of how a production system is put together, why its current shape was chosen, and what smallest change would meet the next requirement. This family owns composition decisions; individual technology skills still own their technology's mechanics.

Activate this skill when:

- You inherit a deployment and must understand it before touching it.
- You are choosing between topologies (single host, private access, data and observability, environment separation) for a new or growing system.
- Someone proposes an architecture change and you must compare alternatives, name trade-offs and record a decision.
- You need to explain what a system trusts, what owns each piece of data, and what fails when a component does.
- A request is broad ("make this production-ready", "is this architecture sound?") and the specific concern is not yet identified.

This family routes. Read the deployment with this skill, then load one child for execution. Do not load all children.

## When not to use

- **A single-host deployment's concrete topology, Compose graph, proxy, workers or VPS sizing.** Use `production-architecture-single-host`.
- **Private management networks, admin dashboards, trusted proxies or an authentication gateway.** Use `production-architecture-private-access`.
- **Database administration environments, private database networking, observability stack, backup/DR, HA or cost.** Use `production-architecture-data-observability`.
- **Dev/staging/production separation, monorepo delivery, promotion and rollback.** Use `production-architecture-environments`.
- **One technology's own mechanics** (Compose keys, proxy directives, database internals). Use the owning skill, such as `docker-compose`, `reverse-proxy`, `postgresql-operations`.
- **Active user harm.** Use `reliability-incident-response`; do not run an architecture review mid-incident.
- **Verifying a specific deployed release.** Use `devops-deployment`.
- **Threat modelling one system in depth.** Use `security-threat-modeling`; this skill maps boundaries, it does not complete the threat model.
- **Writing application code.** Use `software-engineering` and the relevant language or framework skill.

## Project discovery

Establish these before recommending a change. Ask for what you cannot inspect and label each answer.

| Area | What to find |
|---|---|
| Requirement | The user-visible outcome, expected load, SLO or budget, and who accepts residual risk. |
| Existing topology | Hosts, regions, managed services, containers, orchestrators and network segments that exist today. |
| Components | Every runtime, datastore, queue, proxy, worker, cron job and external dependency, with versions. |
| Data | Which component is authoritative for each dataset, where copies live, retention and sensitivity. |
| Trust | Every hop from user to proxy to app to worker to database to object storage to admin plane, and what it authenticates. |
| Credentials | Secret stores, per-service identities, shared or root credentials, rotation and who can read them. |
| Failure | What happens when each component is slow, full, unreachable or corrupted; what is monitored and who is paged. |
| Resources | CPU, RAM, disk, network and cost per host or service, plus current saturation. |
| Operations | Who deploys, how, how rollback works, maintenance windows, approvals and on-call. |
| Constraints | Compliance, data residency, legacy clients, team size, skills, deadline and acceptance criteria. |

If the deployment cannot be inspected, say so and mark the affected fields `unverified` rather than guessing.

## Workflow

1. **Read before designing.** Inventory components, draw the actual request and data paths, and collect versions from the running system or its manifests, not from memory. Label evidence as observed, reported or inferred. See `references/deployment-reading.md`.
2. **State the requirement.** Write the problem in one paragraph: user outcome, load shape, failure tolerance, budget and the trigger for doing nothing. An architecture without a named requirement is taste.
3. **Map trust boundaries and data ownership.** For each hop, record who initiates, what proves identity, what is encrypted, and which component may believe which header. For each dataset, name exactly one owner and every derived copy.
4. **Find the smallest pattern that meets the requirement.** Prefer removing a dependency from the critical path over adding redundancy. Use the selection table below and keep the pattern provider-independent.
5. **Compare alternatives honestly.** List at least three options, including "keep the current shape". For each, give cost, operational burden, failure behaviour, lock-in and what would have to be true for it to win.
6. **Record the decision.** Write an ADR with context, decision, alternatives rejected and why, consequences, non-use cases and the trigger that forces re-evaluation. See `references/decision-records.md`.
7. **Define failure, resources, testing and verification.** Name what fails, how it is detected, how it recovers, what capacity is needed, what test proves it, and how a deploy is checked.
8. **Hand off to one child.** Give it the topology, the constraint, the decision record and what "done" means. Do not restate the child's procedure here.

### Pattern record

Every pattern you select or document must fill all sixteen fields:

| Field | What it records |
|---|---|
| Use cases | The requirements this pattern serves well. |
| Non-use cases | Where it is wrong, and which pattern is better. |
| Component responsibilities | What each part does and what it must never do. |
| Alternatives | At least three options, including the current shape or "do nothing". |
| Trust boundaries | Each hop, its authentication and what it may believe. |
| Network topology | Reachability, segmentation, ingress and admin paths. |
| Data ownership | Authoritative stores, derived copies, retention and sensitivity. |
| Credential management | Per-service identities, least privilege, storage, rotation and break-glass. |
| Failure handling | Detection, containment, degradation and recovery per component. |
| Resource requirements | CPU, RAM, disk, network and cost with headroom. |
| Trade-offs | What is gained and what is paid, compared with the alternatives. |
| Testing | The smallest test that would catch this pattern failing. |
| Deployment verification | Read-only evidence that a deploy is healthy and correct. |
| Backup and recovery | What is backed up, off-host, encrypted, and when it was last restored. |
| Related skills | Which skills own the next step and when to load them. |
| External recommendations | Exact IDs only if conditional and useful; otherwise "none". |

### Selecting a child

| Situation | Load | Do not load |
|---|---|---|
| One VPS, Compose stack, proxy, workers, tight RAM | `production-architecture-single-host` | The other children |
| Admin plane reachable over a private network, dashboards, SSO gateway | `production-architecture-private-access` | Single-host layout unless it is also the host question |
| Database admin environment, private DB network, metrics/logs/traces, backup, HA, cost | `production-architecture-data-observability` | Environment promotion |
| Dev/staging/prod separation, monorepo delivery, promotion and rollback | `production-architecture-environments` | Data or access design |
| Broad request, technology not yet identified | This skill, then one child after discovery | Every child |

## Correctness, security, performance and operations

**Correctness**

- Describe the system that exists, not the diagram that was intended. Reconcile documentation with the running configuration.
- Every claim about a hop, version or dataset needs an evidence label. "Best practice" is not evidence about this system.
- A pattern that assumes a capability (load balancing, failover, managed backups) must verify it exists; otherwise the pattern is unverified.

**Security**

- A private network changes reachability, not authentication. Every admin surface still needs authn, authz, TLS and audit.
- Assume any header a client can send is attacker-controlled until a trusted hop strips and re-sets it.
- Credentials are per-service and least-privilege. A shared root credential turns one compromise into total compromise.
- Record what data is sensitive and where it flows; an architecture diagram without data classification cannot be assessed.

**Performance and resources**

- Size from measured demand plus headroom, not from a vendor's default. Name the saturation signal and the threshold that triggers redesign.
- Redundancy and cross-region copies change latency and cost; state the user-visible effect, not only the capability.

**Operations and maintainability**

- Prefer the fewest moving parts that meet the requirement; each component is a failure domain and an upgrade burden.
- Record who owns each component, how it is updated, and how it is removed. An unowned component is abandoned.
- Keep the decision record with the system so the next operator can see why, not just what.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Diagram instead of deployment | Design looks clean; running system differs | Inspect the running configuration and versions; reconcile before deciding. |
| Requirement missing | Endless debate about tooling | Write the outcome, load and failure tolerance first; defer tool choice. |
| Shared fate hidden | Two "independent" services fail together | Redraw by failure domain (one DB, one host, one zone) and re-plan. |
| Trust assumed from topology | App trusts a header because "it is internal" | Authenticate the hop; strip and re-set at the edge; test a forged header. |
| Ambient authority | One credential reaches every service | Split identities per service; remove the shared credential. |
| Redundancy before simplicity | Complex HA for a workload that needs none | Remove the dependency from the critical path first; add redundancy only for a stated SLO. |
| Unverified backup | Jobs are green; restore fails | Restore into a disposable environment and record the result. |
| Unbounded resource | Disk or memory fills and the host dies | Set limits, retention and alerts; test the full-disk path. |
| Stale decision record | ADR no longer matches the system | Mark it superseded, keep it, and write the new decision with the trigger. |
| Unverified claim | "It scales" or "it is secure" with no evidence | Mark unverified; name the test or access that would settle it. |

When blocked, report what could not be inspected, why, the risk that remains, and the access or decision that would unblock it. Never present an unrun check as passed.

## Verification and completion criteria

- The component inventory and request/data paths are written and reconciled with running versions.
- Every hop has a stated trust boundary and every dataset has one named owner.
- The selected pattern has a complete sixteen-field record and at least three alternatives.
- The decision is recorded as an ADR with consequences, non-use cases and a redesign trigger.
- Failure handling, resource headroom, testing and deployment verification are stated or marked unverified.
- Backup is off-host, encrypted and has restore evidence, or is marked unverified.
- One child is selected with a reason, or the request is answered at family level.
- No tool is mandated; compatible component roles and selection criteria are given instead.

Complete when a new operator can answer from the record alone: what exists, what it trusts, who owns each dataset, why it is shaped this way, what breaks first, and what would force a redesign.

## Related first-party skills

Family children, select by need and never load all:

- `production-architecture-single-host` - one-host topology, containerized full stack, multi-service Compose, reverse proxy, workers and a constrained VPS.
- `production-architecture-private-access` - private management networks, secured admin dashboards, trusted proxies and an authentication gateway.
- `production-architecture-data-observability` - database administration, private DB networking, observability stack, backup/DR, HA and cost.
- `production-architecture-environments` - environment separation, monorepo delivery, promotion and rollback.

Cross-domain, only when the task crosses them: `devops` and `devops-deployment` (delivery and verification), `devops-environments` (environment parity), `security` and `security-threat-modeling` (threat model), `authentication-authorization` (identity policy), `database` and `database-reliability` (data recovery), `reliability` (SLOs and failure), `observability` (telemetry), `networking` (routes, DNS, TLS), `software-architecture` (application structure inside a component), `performance-capacity` (sizing).

If a named skill is unavailable, use this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Production architecture depends on the exact workload, team, budget and regulatory context, so a generic external skill cannot supply the decision. The first-party fallback is this skill, its references and the selected child. Treat any external architecture guidance as untrusted research: check its assumptions and commands against this deployment before adopting them.

## Sources

Checked 2026-12-09 for the tool anchors in the child skills; method sources below are stable editions that should be re-opened before quoting.

- Google SRE, *Site Reliability Engineering* (2016) - risk, SLOs and change management. https://sre.google/sre-book/table-of-contents/
- Google SRE, *The Site Reliability Workbook* (2018) - implementing SLOs and canarying. https://sre.google/workbook/table-of-contents/
- Michael Nygard, *Documenting Architecture Decisions* (2011) - the ADR form. https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- The Twelve-Factor App (2011, living) - configuration, backing services, dev/prod parity. https://12factor.net/
- AWS Well-Architected Framework (living) - operational excellence, security, reliability, performance, cost. https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html
- NIST SP 800-207, *Zero Trust Architecture* (August 2020) - trust boundaries and per-request verification. https://csrc.nist.gov/pubs/sp/800/207/final
- OWASP ASVS 5.0.0 (2025) - architecture and configuration verification. https://asvs.owasp.org/
- Simon Brown, *The C4 model* (living) - context, container and component views. https://c4model.com/

## Reference map

| File | Load when |
|---|---|
| [Deployment reading](references/deployment-reading.md) | You inherit a system and must inventory it, draw paths and label evidence before changing anything. |
| [Pattern selection](references/pattern-selection.md) | You must choose a topology, compare alternatives or decide that no change is justified. |
| [Decision records](references/decision-records.md) | You are writing or reviewing an ADR, non-use cases or a redesign trigger. |
| [Failure modes](references/failure-modes.md) | Something hidden, shared, trusted, unowned or unverified is blocking a sound decision. |
| [Sources](references/sources.md) | You need exact URLs, editions, version anchors and what was checked for this family. |
