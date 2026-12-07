# Triage and mitigation

Use this reference during the first phase of an incident: set severity, assign roles, choose the smallest safe containment, and communicate it.

## 1. First five minutes

1. Write one impact sentence: "Checkout requests fail for all EU customers since 14:02 UTC; orders are not completing."
2. Set severity and state the scale you used.
3. Name an incident lead. In a small team one person may also be the technical lead; say so explicitly.
4. Open one status channel and one record file.
5. Identify the last change in the preceding window with timestamps.
6. Ask what mitigation exists, and who can approve it.

Do not spend the first five minutes on root cause.

## 2. Roles

| Role | Owns | May not |
|---|---|---|
| Incident lead | Decision log, priorities, cadence, declaring mitigation and resolution | Silently run production changes without recording them |
| Technical lead | Diagnosis, evidence, proposed mitigations, execution after approval | Change scope without telling the incident lead |
| Communications lead | Internal and external updates, stakeholder list, support coordination | Speculate on cause or promise a fix time |
| Scribe | Timeline, evidence, actions, decisions | Reconstruct the record from memory later |

If a role is unfilled, name who is covering it. An unfilled communications role is a common cause of escalation noise.

## 3. Stabilization options, least destructive first

| Option | Stops harm how | Reversible? | Typical approver |
|---|---|---|---|
| Disable the faulty feature by flag | Removes the failing path | Yes, if the flag is independent of the release | Feature owner or on-call lead |
| Shift traffic away from a bad instance, zone or version | Isolates the fault | Yes | On-call lead |
| Pause a consumer, job or queue | Stops amplification or corrupt writes | Yes, but creates a backlog | Service owner |
| Shed low-priority traffic | Protects the critical journey | Yes | On-call lead |
| Scale out | Relieves saturation | Yes, with cost | On-call lead |
| Revert the release | Removes the suspect change | Only with a known-good artifact and compatible schema | Release owner, via `reliability-rollback` |
| Restore from backup | Recovers lost or corrupted data | No; loses writes since the backup | Data owner with explicit approval |

Rules:

- Recommend the smallest option that stops the user harm. A full rollback for a flag-gated defect is unnecessary risk.
- Name the exact action, what it changes, what cannot be undone, and how you will verify it.
- Execute only after the user's explicit go-ahead for that action in this session.
- A rollback is never executed by this skill; route to `reliability-rollback` and let it obtain a confirmation naming the version.
- If no safe mitigation exists, say so and focus on communication and damage limitation.

## 4. Mitigation or investigation?

Mitigate when all of these hold:

- users are harmed or data is at risk;
- a safe action exists that can be executed and reversed;
- the action does not destroy evidence needed to diagnose.

Investigate first only when the system is stable, the impact is bounded, and a wrong guess would cause more harm. Even then, set a time limit and a trigger for switching to mitigation.

## 5. Verifying a mitigation

Check the user-facing symptom, then the supporting signals:

- Does the failing journey now succeed, from a representative location?
- Did the error rate fall, and does it stay down for a full observation window?
- Did queue depth, latency or saturation improve, or move elsewhere?
- Did the mitigation create a new failure: data mismatch, backlog, auth errors?

Record: time, action, actor, approver, observed effect, observation window. If the symptom is unchanged, the hypothesis is wrong or the mitigation did not apply. Say which.

## 6. Communication cadence

| Severity | First update | Cadence until mitigated |
|---|---|---|
| SEV1 | Within 15 minutes of declaration | Every 15–30 minutes, including "no change" |
| SEV2 | Within 30 minutes | Every 30–60 minutes |
| SEV3 | Same working day | At milestones |
| SEV4 | On request | At closure |

Every update contains: current impact, what users should do, what the team is doing, and the next update time. Do not include an unconfirmed cause or an estimate you cannot defend.

Status vocabulary:

- **Investigating** — impact confirmed, cause unknown.
- **Identified** — a cause is supported by discriminating evidence.
- **Mitigating** — an action is running or just ran.
- **Monitoring** — harm stopped; watching for recurrence.
- **Resolved** — cause fixed or risk accepted with a named owner.

## 7. Declaring mitigated and resolved

`Mitigated` requires evidence that user harm stopped, not that a dashboard looks calmer. `Resolved` requires either a fix verified against the original failure, or an explicit decision to accept the residual risk with an owner and a review date.

If the cause is still present and could recur, keep the incident at `mitigated` and open a follow-up. Do not close an incident because the room is tired.

## 8. Handover

At a responder change:

1. State current status, impact and last action.
2. Point to the record and the open questions.
3. Name the next decision and who owes it.
4. Confirm the new responder has access to the evidence sources.

A handover without the record is a restart.
