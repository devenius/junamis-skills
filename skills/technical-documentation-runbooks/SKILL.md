---
name: technical-documentation-runbooks
description: "Use when writing, reviewing or testing an operational runbook or playbook: the procedure an on-call engineer follows for an alert, deployment, migration, failover or recovery. Covers purpose and trigger, prerequisites and access, symptoms and dashboards, a decision tree, ordered steps with exact commands and expected output, verification, rollback, escalation and ownership, and the post-incident update loop. Do not use for API reference, general how-to guides, or incident command itself."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: technical-documentation
  category: foundation
  kind: capability
---

# Runbooks

## Purpose and activation

Produce a runbook that a half-awake on-call engineer can execute under pressure: it says when to use it, what access is needed, how to tell which branch of the problem you are in, what to run, what output to expect, how to verify, how to undo, and whom to wake. A runbook is finished when someone who did not write it can follow it safely in a drill.

Activate for:

- "Write a runbook for this alert", "our on-call playbook is stale".
- "Document the failover / rollback / restore procedure".
- "Review this runbook before we put it in the pager".
- "Turn this incident timeline into a repeatable procedure".
- "Add escalation and ownership to this operations guide".
- A deployment, migration or maintenance procedure that must be reversible.

The deliverable is a reviewed, versioned procedure plus the evidence from its dry run, not a chat summary. Do not activate for a routine task guide with no operational risk, for the API reference itself, or for commanding an incident in progress.

## When not to use

| Situation | Use instead |
|---|---|
| The document is an API reference, auth guide or error catalog | `technical-documentation-api-documentation` |
| The task is a normal how-to with no recovery or escalation need | `technical-documentation` |
| Existing runbooks drift and the tree needs ownership or deprecation cleanup | `technical-documentation-documentation-maintenance` |
| An incident is happening now and needs command, roles and communication | `reliability-incident-response` |
| The task is to design or verify the rollback mechanism itself | `reliability-rollback` |
| The question is about deployment mechanics | `devops-deployment` |
| The procedure depends on host, network or proxy configuration | `linux`, `networking-diagnostics`, `reverse-proxy` |

## Project discovery

Establish these before writing. Record the answers in the runbook header.

1. **Service and scope.** Which system, environment and failure does this runbook cover? Name the alert or trigger.
2. **Owner and escalation.** The owning team, primary and secondary on-call, the escalation path and the contact method. A runbook with no owner is abandoned.
3. **Access model.** Accounts, roles, VPN, bastion, break-glass credentials and approval process the reader needs. Do not put secrets in the runbook; say where they come from.
4. **Current architecture.** Components, dependencies, data stores, regions and the blast radius of each action. Read the real configuration, not a memory of it.
5. **Tooling and versions.** CLI, orchestrator, database and cloud tooling versions, because flags and output differ between majors.
6. **Observability.** The dashboards, metrics, logs and traces that show the symptom and the recovery.
7. **Recovery model.** Backups, replicas, failover, rollback artifacts and the tested restore time.
8. **Constraints and acceptance.** Change freeze, compliance, data-handling rules, and the drill that proves the runbook works.

## Workflow

1. **Define the trigger.** State the exact alert, symptom or scheduled operation that starts this runbook, and the impact in user terms. If the trigger is ambiguous, the reader will guess.
2. **State the outcome.** One sentence: "API latency is back under the SLO and the error rate is normal, with no data loss."
3. **List prerequisites before the first command.** Access, tools, a second pair of eyes for risky steps, a way to communicate, and the expected time.
4. **Describe the symptoms with evidence.** Link the dashboard, the metric, the log query and the healthy baseline. Include what this is *not*, so adjacent failures route elsewhere.
5. **Draw the decision tree.** A short tree or table: if this signal, go to branch A; if that signal, go to B; if neither, escalate. Every branch ends in an action or an escalation.
6. **Write ordered steps with exact commands and expected output.** Copy commands from a tested session. Show the command, the expected output or exit status, and what to do if it differs. Use placeholders in caps or shell variables, never real secrets.
7. **Mark the safety class of every step.** Use the convention below. Put the warning immediately before the step it protects.
8. **Add verification after each phase.** A command or observation that proves the phase worked before moving on. Do not continue past a failed checkpoint.
9. **Write rollback for every destructive path.** The exact command, the check that it worked, and what is not recoverable.
10. **Write escalation.** When to stop, whom to page, what to include (impact, timeline, commands run, current state), and how to hand off.
11. **Dry-run it.** Execute in a staging or game-day environment, or walk every command against a read-only replica. Record what was tested, by whom, on which date and version.
12. **Record review state and the update loop.** Owner, last-reviewed date, version, next review trigger, and where post-incident corrections go.
13. **Report.** Name the procedure, what was exercised, what was not, and the remaining risk.

### Safe-action convention

Label every step, especially the destructive ones:

- `[READ-ONLY]` — observes state; safe to repeat.
- `[REVERSIBLE]` — changes state but has a tested rollback.
- `[DESTRUCTIVE]` — can lose data, drop traffic or break a dependency. Requires: a captured pre-state, an explicit confirmation, a named rollback, and a second person where the team requires it.
- `[BREAK-GLASS]` — bypasses normal controls. Requires an approver, a reason recorded in the incident channel, and a post-use review.

Never present a destructive command as a plain step, and never combine a check and a destructive action in one line.

State the blast radius and the time of day each step is safe in. A restore that is fine during a maintenance window may be unacceptable at peak; a failover that is routine for one region may take down all users. When a step changes user-visible behavior, say when to update the status page and notify stakeholders, and link to the incident-command procedure instead of reproducing it.

## Correctness, security and operations

- **Correctness.** Commands must be copied from a real session and match the installed tool versions. Mark version-dependent flags. Do not invent output.
- **Security.** Never store credentials, tokens or private keys in a runbook. Reference the secret store or break-glass process. Redact customer data from example output.
- **Least privilege.** Prefer read-only diagnosis first, then the smallest reversible change, then destructive operations. Name the permission each step needs.
- **Blast radius.** State whether a step affects one instance, a cluster, a region or all users, and whether it is safe during peak traffic.
- **Data safety.** For migrations and restores, state the backup point, the restore test and whether the operation is reversible at all.
- **Communication.** Say when to open an incident, update the status page and notify stakeholders, without duplicating incident-command procedure.
- **Accessibility and clarity.** Short numbered steps, one action each, real headings, and output in fenced code blocks with a language.
- **Dry run.** Exercise the procedure in staging or a game day before calling it done; a tabletop walk-through is the minimum when the environment is unavailable.
- **Ownership.** A runbook without a named rotation is a draft; assign an owner or archive it with a link to the replacement.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Runbook assumes undocumented access | List every role and approval; add a setup section or escalate |
| Commands are stale or wrong | Re-run in staging, correct, and date the version tested |
| No rollback for a destructive step | Stop; add a tested rollback or require explicit escalation before proceeding |
| Steps mix diagnosis and mutation | Split into read-only check, decision, then action |
| Expected output missing | Add the real output and exit status; note how to recognize a different failure |
| Decision tree has no default | Add an else branch that escalates |
| Escalation path is a dead alias | Name a rotation and a monitored channel; test the page |
| Runbook duplicates incident command | Link to the incident-response skill and keep only the technical recovery |
| Post-incident fixes never land | Assign each correction an owner and date; update at review |
| Secrets pasted into examples | Remove, rotate if real, and reference the secret store instead |

If the environment is unavailable or the procedure cannot be tested, label it untested, state the risk, and report a blocker. Never present a drill you did not run as a drill that passed.

## Verification and completion criteria

Run the checks that apply and report exact commands and results.

- Every command was executed in the stated environment or explicitly marked untested.
- Each phase has a checkpoint with observable healthy output.
- Every `[DESTRUCTIVE]` step has a pre-state capture, confirmation and named rollback.
- The decision tree covers the known symptoms and has a default escalation.
- The escalation path was verified: the page reaches a real rotation.
- Rollback was exercised in a non-production environment, or its untested status is stated.
- A drill or tabletop walk-through was completed by someone other than the author.
- Owner, version, last-reviewed date and next review trigger are present.
- The runbook contains no secrets or customer data.

Completion is measurable: the drill participant reaches the stated outcome without asking the author, or the gaps are listed with owners.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `technical-documentation` — the family entry point for audience, evidence and document type; load it when the runbook is part of a broader docs task.
- `reliability-incident-response` — load when the reader must also manage an incident: severity, roles, communication and handoff. This skill covers the technical procedure only.
- `reliability-rollback` — load when the rollback mechanism itself must be designed or verified.
- `devops-deployment` — load when the procedure is a deployment or release operation.
- `technical-documentation-api-documentation` — load when the runbook depends on an API reference, auth or error catalog.
- `technical-documentation-documentation-maintenance` — load when runbooks have drifted or ownership is unclear.
- `networking-diagnostics` / `reverse-proxy` / `linux` — load only when the recovery involves those layers.
- `security-secrets` — load when credentials, break-glass access or rotation are part of the procedure.

## External recommendations

None. Runbook quality comes from tested commands, explicit safety classes, rollback and escalation, not from another skill. If the host provides a documentation co-authoring skill it may assist drafting, but the procedure and testing rules here remain authoritative.

## Sources

- Google SRE Workbook, Chapter 8 "On-Call", https://sre.google/workbook/on-call/ , checked 2026-12-08. Playbooks accompany alerts; they reduce stress, MTTR and human error, and they go stale at the same rate as production.
- Google SRE Workbook, Chapter 9 "Incident Response", https://sre.google/workbook/incident-response/ , checked 2026-12-08 (listed in the workbook index).
- Google SRE Workbook, Chapter 10 "Postmortem Culture", https://sre.google/workbook/postmortem-culture/ , checked 2026-12-08 (listed in the workbook index).
- Google SRE Book, "Being On-Call", https://sre.google/sre-book/being-on-call/ , checked 2026-12-08.
- Diátaxis, https://diataxis.fr/ , checked 2026-12-08, for separating how-to procedure from reference and explanation.
- Write the Docs, https://www.writethedocs.org/ , checked 2026-12-08.

## Reference map

- `references/structure.md` — load when drafting the runbook sections or the safe-action markers.
- `references/quality.md` — load before review, drill or publication to check testability, safety, escalation and maintenance.
- `references/failure-modes.md` — load when a runbook is stale, untestable, unsafe or has no rollback.
- `references/sources.md` — load when you need the source table with versions, dates and what each source supports.
