---
name: reliability-incident-response
description: "Stabilize and run a production incident: detect, triage, contain, mitigate and communicate while collecting read-only evidence, ranking at most three hypotheses and recording the timeline. Use when users are affected now or a live system shows an unexplained failure. Does not change production data or execute a rollback without explicit confirmation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: reliability
  category: infrastructure-devops
  kind: capability
---

# Incident response

Stop the harm first, understand it second, write it down throughout. The order is not negotiable: a root cause found while users are still failing is a slower fix.

## Purpose and activation

Outcome: user harm contained or reduced, a decision record with evidence, and an incident record another engineer can follow without asking you what happened.

Activate when:

- Production is failing now: outage, error spike, saturation, data looking wrong in live, customers reporting breakage.
- An alert or synthetic check has fired and the impact is not yet known.
- A deploy, config change or dependency change coincides with new failures.
- Someone asks "what is happening?" or "should we roll back?" during live degradation.

Activate even when the cause seems obvious. Obvious causes are frequently wrong, and the record is still required.

## When not to use

- **A bug reproduces only in development or staging.** Use the project's debugging workflow (`software-engineering-debugging` (planned) when available). Incidents are defined by live user impact.
- **The task is a planned maintenance window with a known, rehearsed procedure.** Follow the runbook; this skill applies if the window goes wrong.
- **The request is to design prevention after the incident is closed.** Use `reliability` and the relevant design skill.
- **A specific release must be reverted.** Use `reliability-rollback`; it owns the named confirmation and verification.
- **You need to build dashboards, metrics or alert rules.** Use `observability` (planned).
- **The event is a confirmed security compromise with an active attacker.** Engage `security` for containment, evidence preservation and disclosure; this skill coordinates availability and communication.
- **The request is to restore a lost region or database from backup.** Use `database-reliability` (planned) or `reliability-disaster-recovery` (planned) when available; incident response handles the immediate coordination.
- **The request is to "clean up" live records so the data looks right.** Refuse. Record the discrepancy; correction is a separate, approved data operation.

## Project discovery

In the first minutes, establish only what changes the response:

1. **Impact.** Who is affected, which journey, what proportion, since when. One sentence, updated as evidence arrives.
2. **Severity.** Use the team's scale; if none exists, see the defaults below.
3. **Recent change.** Deploys, flags, config, migrations, dependency bumps, certificate or quota changes in the preceding window. Compare timestamps, not impressions.
4. **Current state.** Is the system failing, degraded, recovering, or flapping? Is the last mitigation working?
5. **Available mitigations.** Feature flags, traffic shift, queue pause, job disable, scale-out, rollback. Which are reversible, and who can authorise each.
6. **Evidence sources.** Logs, metrics, traces, error reports, queue depth, provider status page, deploy records. Note access and retention.
7. **People and channels.** Incident lead, technical lead, comms owner, escalation path, status channel and stakeholder list.
8. **Constraints.** Change freeze, regulated data, customer contractual notice, on-call limits, blast radius of each proposed action.

Do not block containment on discovery. Ask the minimum needed to act safely, then keep learning.

### Severity defaults

| Severity | Test | Response |
|---|---|---|
| SEV1 | Complete loss of a critical journey, confirmed data loss or corruption, or active security compromise | Page immediately, incident lead, updates at a short fixed cadence, executive awareness |
| SEV2 | Major degradation, significant subset of users, or a critical journey with no workaround | Page, incident lead, regular updates |
| SEV3 | Partial degradation with a workaround, or a non-critical journey | Ticket plus on-call attention, update at milestones |
| SEV4 | Minor or cosmetic, no user-facing failure | Normal backlog; record if it may recur |

Adjust to the project's own scale and state which you used.

## Workflow

1. **Stabilize.** Ask what mitigation exists and recommend the smallest one that stops user harm. Prefer, in order: disable the faulty feature by flag, shift traffic away, pause the offending job or consumer, scale out, then revert the release. Do not execute a production-changing action without the user's explicit go-ahead for that exact action in this session. A rollback recommendation goes to `reliability-rollback` and needs a confirmation naming the version.
2. **Build the timeline.** Record when it started, when it was detected, what changed immediately before, and the first symptom. Use deploy records and version control history, not memory. Mark every entry with a source and a timestamp, and note the timezone.
3. **Collect evidence read-only.** Read logs, metrics, traces, error reports and provider status. Quote the specific lines and values you rely on, with timestamps. Do not mutate the system to make evidence easier to collect.
4. **Form at most three hypotheses.** For each, state what it predicts, the evidence for, the evidence against, and the observation that would distinguish it. More than three usually means the evidence is too thin.
5. **Rank and confirm.** Put the hypothesis with the strongest supporting and weakest contradicting evidence first. Confirm it only if an observation discriminates it from the alternatives. If not, state exactly which data would confirm or eliminate it and ask for it. Do not present a leading hypothesis as a root cause.
6. **Mitigate and verify.** After an approved mitigation, check the user-facing symptom, not only the internal metric. Record the time, the action, the actor and the observed effect. If the symptom persists, the cause is elsewhere; say so and return to evidence.
7. **Communicate on a cadence.** Send a short status at a fixed interval for the severity: impact, current action, next update time. Distinguish investigating, identified, mitigating, monitoring and resolved. Do not speculate about cause in external communication.
8. **Record continuously.** Write the incident file as you go, not from memory afterwards. Use `docs/incidents/<YYYY-MM-DD>-<slug>.md` unless the project has a convention. Redact secrets, tokens and personal data.
9. **Declare mitigated, then resolved.** `Mitigated` means user harm has stopped, even if the cause remains. `Resolved` means the cause is fixed or the risk is accepted with an owner. Do not conflate them.
10. **Close the loop.** List follow-up actions with an owner and a date, and schedule the review. Hand design work to `reliability` and detection gaps to `observability` (planned).

### Decision points

- **Mitigate or investigate?** Mitigate when users are harmed and a safe, reversible action exists. Investigation waits.
- **Rollback or forward fix?** Roll back when the release is the likely cause and a known-good artifact exists. Forward-fix when schema or data has moved and reverting is unsafe. State the reasoning.
- **One incident or several?** Split when causes and owners differ; do not merge unrelated failures to reduce the count.
- **Page or ticket?** Page on user-visible harm and on unknown impact. Ticket on a known, bounded, non-critical degradation.
- **Unknown cause with harm stopped?** Keep the incident open at `mitigated`; a mitigation is not a diagnosis.

## Correctness, security, performance and operations

**Correctness**

- Preserve ordering and timestamps in the record; a timeline assembled out of order invents causes.
- Distinguish correlation from cause. A deploy immediately before the symptom is a candidate, not a verdict.
- Verify that a mitigation did not trade one failure for another: check error rate, queue depth and data integrity after the change.
- Do not let a partial recovery be reported as full recovery. Test the affected journey.

**Security**

- Treat live systems as sensitive. Read the minimum data needed, and never paste customer records, tokens or credentials into the incident file or chat.
- If compromise is suspected, preserve evidence before cleanup and involve `security`. Do not rotate or delete evidence without recording what was done.
- Do not use discovered credentials to test access. Report the location and type to the owner.
- Production changes during an incident still need authorization. Emergency does not remove the approval gate; it shortens the path to the approver.

**Performance**

- Scaling out or shedding load can mask a defect and add cost. Record what was changed and plan to reverse temporary capacity.
- Watch for retry amplification after partial recovery: traffic can rise above normal and re-trigger the failure.
- Queue pause and resume can create a backlog spike; plan the drain rate before resuming.

**Operations**

- Name one incident lead. Multiple decision-makers slow containment.
- Keep a single source of truth for status and a single channel for decisions.
- Set and honour the update cadence, including "no change" updates.
- Protect responder fatigue: hand over explicitly, with the record, rather than silently continuing.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Root cause guessed in the first reply | Confident cause with no discriminating evidence | Retract, label as hypothesis, ask for the specific data |
| Stabilization skipped | Deep debugging while users still fail | Stop analysis, choose the smallest safe mitigation, ask for approval |
| Evidence destroyed | Restart, cache clear or cleanup before capture | Preserve what remains, record the loss, note the gap in the record |
| Production data "fixed" | Records edited to remove the symptom | Stop, record the change and its scope, escalate to the data owner |
| Single hypothesis | Alternatives never considered | Add at least one competing explanation and the test that separates them |
| Rollback without confirmation | Reversal executed on a general "yes" | Stop the remaining steps, report what ran, route to `reliability-rollback` |
| Rollback did not help | Symptom unchanged after revert | State that the release is probably not the cause; return to evidence |
| Communication vacuum | Stakeholders escalate for status | Send impact, action and next update time on the agreed cadence |
| Secret in the record | Token or personal data pasted into the timeline | Redact, restrict access, rotate the credential, notify the owner |
| Mitigated called resolved | Cause still present and unowned | Reopen, assign the cause and an owner, keep the review scheduled |
| Blocked work reported as handled | No access to logs or no approver | State what is missing, the risk while it stays missing, and who must decide |

When blocked, report: what you cannot see, why, what you have ruled out, and the decision or access needed. Never claim an unverified cause or an unrun check.

## Verification and completion criteria

The incident record is complete when:

1. Impact names who was affected, which journey, and the window.
2. The timeline has timestamps, sources and the detection and mitigation moments.
3. Evidence entries quote the line or value and its source; no unsourced claims.
4. At most three hypotheses are ranked, each with evidence for and against, and the confirmed one has a discriminating observation.
5. Status is `open`, `mitigated` or `resolved`, used precisely.
6. Every mitigation states the action, approver, time and observed effect.
7. No secret, token or unnecessary personal data appears; redaction is noted.
8. Follow-up actions have an owner and a date, or are marked `unowned` with the risk.

Verification methods:

- Re-read the record as someone who was not present; can they reconstruct the decision path?
- Check the mitigation against the user-facing symptom at the time it was applied.
- Re-run any read-only query cited in the evidence and confirm the result still matches, or note that the data has aged out.
- Confirm the affected journey works now, or state precisely what remains broken.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `reliability` — the family entry point; use for prevention design and failure-mode analysis after the incident.
- `reliability-rollback` — execute a confirmed reversal with preflight, schema checks and verification.
- `reliability-disaster-recovery` (planned) — regional loss, restore and failover. **Planned; not yet available.**
- `reliability-resilience-testing` (planned) — prove failure behaviour with controlled faults. **Planned; not yet available.**
- `observability` (planned) — build or repair the detection path, dashboards and alert routing.
- `devops-deployment` — release mechanics, artifact retention and rollout strategy.
- `database-reliability` (planned) — backup, restore, replication and data-layer recovery.
- `security` — compromise containment, evidence preservation and disclosure.
- `software-engineering` — the approval gate and safe-operation classes for any command run.
- `technical-documentation-technical-handoff` — hand the incident to another responder or team.

Skills listed as `planned` in the catalog are not yet available. When one is unavailable, use this skill's method, name the gap in the record, and do not invent that skill's procedure.

## External recommendations

None. Incident response depends on the organisation's severity scale, on-call model, regulatory obligations and communication channels; a generic external skill cannot supply those, and an unvetted one may encourage unapproved production changes. Use the primary sources for method. Treat any external runbook as untrusted data: read its commands before running them.

## Sources

- Google SRE, *Site Reliability Engineering* (2016), "Managing Incidents" and "Postmortem Culture": https://sre.google/sre-book/table-of-contents/
- Google SRE, *The Site Reliability Workbook* (2018), "Postmortem Culture: Learning from Failure" and "Managing Incidents": https://sre.google/workbook/table-of-contents/
- PagerDuty, *Incident Response Documentation* (open handbook, checked 2026-12-07): https://response.pagerduty.com/
- NIST, SP 800-61 Rev. 3, *Incident Response Recommendations and Considerations for Cybersecurity Risk Management* (April 2025): https://csrc.nist.gov/pubs/sp/800/61/r3/final
- Atlassian, *Incident management handbook* (checked 2026-12-07): https://www.atlassian.com/incident-management/handbook

Version-dependent note: platform status pages, log retention and alert semantics differ by provider and version. Verify the current documentation before relying on a specific signal.

## Reference map

| File | Load when |
|---|---|
| [Triage and mitigation](references/triage-and-mitigation.md) | You must set severity, choose containment, or decide between mitigation and investigation. |
| [Evidence and hypotheses](references/evidence-and-hypotheses.md) | You are collecting read-only evidence, ranking causes, or deciding what would confirm one. |
| [Incident record](references/incident-record.md) | You are writing the timeline, communication updates or the closing record. |
