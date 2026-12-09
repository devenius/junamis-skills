# Runbooks and game days

## What a recovery runbook must contain

A runbook is an executable procedure, not a description of the architecture.

1. **Scope and trigger** — which failure this covers, the signal that starts it, and the failure domains it does not cover.
2. **Authority** — who declares, who executes, who approves data changes, who communicates, and the escalation path with phone numbers.
3. **Impact statement** — the customer-visible effect and the RPO/RTO for this tier.
4. **Prerequisites** — access, credentials, tooling, network path, artifact locations and the environment in which the procedure runs.
5. **Decision tree** — the first branches: is this region loss, data loss, corruption, or a dependency outage? Each branch leads to a section.
6. **Ordered steps** — small, copy-pasteable, with the expected output of each and a verification before the next.
7. **Stop and abort conditions** — when to halt, and what to do instead.
8. **Communication** — internal channel, customer message, regulatory notice, next-update time.
9. **Failback** — or an explicit statement that failback is out of scope and why.
10. **Owner, last tested date, version and change history.**

Rules that keep it usable:

- Store it off the primary site, reachable without the failed identity provider or wiki.
- Prefer commands and links that still resolve during the incident.
- Keep it short enough to follow under stress; move background to an appendix.
- Test that every link and command path works in the drill, not just that the document exists.
- Record deviations during a real event and fold them back afterwards.

## Game day design

A game day is a rehearsal of people and procedure, not only of technology.

### Choose the scenario

Pick from real risk, not from what is easy to inject:

- region or zone loss,
- primary database loss or corruption,
- identity or DNS failure,
- a critical third-party outage,
- a bad deploy combined with a dependency failure,
- loss of the person who normally runs the procedure.

### Set the scope

- Environment: non-production first; production only with explicit approval and a kill switch.
- Blast radius: which journeys, tenants, traffic share and duration.
- Observers and safety team, with the authority to stop.
- Success criteria written before the event: actual RTO, actual RPO, runbook steps that failed, decisions that took too long.

### Run it honestly

- Start from the **declaration decision**, not from "the database is now promoted". Many real events are slow because nobody declared.
- Do not feed the answer to the participants. If the runbook is wrong, let it be wrong and record it.
- Inject at least one unexpected complication: a missing credential, a stale dashboard, a dependency that is also down, an unavailable key person.
- Keep a timeline: time of injection, detection, declaration, each step, deviation, recovery, verification.

### Measure

```
Scenario:
Window:
Injected:
Detected at:        (signal, who)
Declared at:        (who)
First successful step:
Critical journey usable at:
Fully recovered at:
Measured RTO:
Measured RPO:
Runbook steps that failed:
Decisions delayed by:
Unverified assumptions:
```

### Review

- Compare measured values to targets; separate people, process and technology causes.
- Every deviation becomes an action with an owner and a date.
- Update the runbook and re-test at least the changed steps.
- Feed findings to the postmortem or reliability backlog; do not let a drill produce a document nobody reads.

## Cadence

- Restore drill: at least as often as the backup retention window, and after any change to the backup system.
- Failover drill: at least annually, and after a topology, dependency or identity change.
- Failback walk-through: with every failover test.
- Tabletop: after a significant incident or organisational change.
- Re-test after every action that changes the path.

## Anti-patterns

- Drilling only the happy path that the authors designed.
- Measuring from the moment the technical step began.
- Using the primary region's tooling to run the drill about losing the primary region.
- Declaring success because the system came back, without checking data.
- A drill that never produces a change.
