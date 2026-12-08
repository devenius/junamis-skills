# Routing and composition

Use this reference when the request is broad, when several reliability concerns overlap, or when you must decide how much of the library to load.

## 1. Selection matrix

| Situation | Load | Why not the others |
|---|---|---|
| Production is failing now; users are affected | `reliability-incident-response` | Rollback may be a mitigation inside the incident, but response owns triage and communication |
| A bad release must be reverted; an artifact exists | `reliability-rollback` | Response may request it; rollback owns the confirmation gate and verification |
| Region, data store or primary site is lost; RPO/RTO and restore drills | `reliability-disaster-recovery` (planned) | Incident response handles the first hour; DR owns long-term recovery design |
| Prove failure behaviour with faults, timeouts or load | `reliability-resilience-testing` (planned) | Design without evidence is a hypothesis; testing supplies the evidence |
| Define SLOs, failure modes, degradation for a new or existing service | `reliability` (this family) | No active harm and no single narrow capability yet |
| Instrumentation, dashboards, alert routing | `observability` | Reliability decides what to measure; observability builds it |
| Pipeline, environment and release strategy design | `devops-deployment` | Reliability states the requirement; deployment implements it |
| Backup, replication, failover of the database | `database`, `database-migrations`; `database-reliability` (planned) | Data-layer recovery is a distinct discipline |

## 2. Worked compositions

**New service, pre-launch.**
`reliability` for targets, failure modes and degradation, then `observability` for SLIs and alerts, `devops-deployment` for rollout and artifact retention. Add `security` if the service handles credentials or personal data. Do not load incident response or rollback until a release exists.

**Incident in progress.**
`reliability-incident-response` alone. Load `reliability-rollback` only when a release is the suspected cause and an artifact exists. Load `observability` only if the needed evidence cannot be read with what is already there. Do not run a design review or resilience experiment.

**Incident closed, prevention requested.**
`reliability` for the follow-up design, `observability` for detection gaps, and `reliability-resilience-testing` once available to prove the fix. Rollback only if the follow-up changes the release process.

**Scheduled database change with a rollback plan.**
`database-migrations` for the expand/contract mechanics, `database` for restore evidence (with `database-reliability` planned), `reliability-rollback` for the code reversal and confirmation gate. Do not let a code rollback be described as a schema rollback.

**Third-party dependency outage.**
`reliability-incident-response` for containment, `reliability` for timeout, fallback and degradation design, `performance` if the fallback changes latency materially.

## 3. Anti-patterns

- **Loading all four children.** The family exists to choose one.
- **Treating `related` as a dependency.** Related skills are advisory; they do not auto-load and are not required for correctness.
- **Routing to a planned skill as if it were ready.** Mark the gap, use the available method, and state what is missing.
- **Starting a rollback from the family skill.** The confirmation gate belongs to `reliability-rollback`; skipping it removes the only human check before an irreversible action.
- **Turning an incident into a design review.** Stabilise first; learning comes after resolution.
- **Copying another skill's procedure.** Name the skill and the handoff instead of restating it, so guidance stays in one place.

## 4. Handoff contract

When routing, give the child skill:

- the service and version,
- the observed symptom and timeline,
- the evidence location,
- the decision the requester needs,
- the constraint (freeze, approval, data sensitivity),
- what "done" means for this request.

A handoff without a decision and evidence sends the next skill back to discovery.
