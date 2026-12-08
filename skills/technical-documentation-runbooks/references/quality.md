# Runbook quality checklist

## When to load this reference

Load before reviewing, drilling or publishing a runbook, and when auditing an on-call playbook for safety and freshness.

## Test evidence

- Every command was run in the environment the runbook names, or is explicitly marked untested.
- Expected output comes from a real run, not from memory.
- The decision tree was exercised on at least one real or simulated signal.
- Rollback was exercised outside production, or its untested status is stated.
- A drill or tabletop was completed by someone other than the author.

Record: environment, tool versions, date, tester, and what was simulated versus real.

## Safety

- Every step has a safety class, and destructive steps are visibly marked.
- Each `[DESTRUCTIVE]` step has a captured pre-state, a confirmation point and a named rollback.
- Steps that need a second person say so.
- Break-glass actions have an approver and a post-use review.
- Blast radius is stated: instance, cluster, region or all users.
- The runbook never asks the reader to paste a secret or customer data.
- Commands avoid silent data loss: no unbounded deletes, no overwrite without a backup check.

## Reader fit

- The trigger is recognizable from the alert or symptom.
- Prerequisites appear before the first command.
- One action per step; no compound commands that hide a mutation.
- Placeholders are defined and obviously fake.
- The decision tree has a default escalation.
- Escalation names a monitored rotation or channel and says what to include.
- The expected duration and severity are stated.

## Verification

- Each phase has a checkpoint with an observable healthy result.
- Final verification checks the user-facing signal, not only process exit status.
- The runbook says how long to watch after recovery.
- Post-recovery monitoring and cleanup are listed.

## Rollback

- Every mutation has a reverse path or an explicit "irreversible" warning.
- Rollback commands are as tested as the forward path.
- The pre-state needed by rollback is captured before the change.
- Data-loss risk is stated for restores and migrations.

## Maintenance state

- Owner, version, last-reviewed date and next review trigger are present.
- The service version covered is named.
- Post-incident corrections have owners and dates.
- Adjacent or superseded runbooks are linked or archived.
- Alerts link to this runbook and this runbook names its alerts.

## Communication

- When to declare an incident, update the status page and notify stakeholders is stated.
- The runbook does not duplicate incident-command roles; it links to them.
- Handoff content is specified.

## Completion statement

Report with real results:

```text
Verified: <commands run, drill performed, rollback tested, pager path checked>
Not verified: <steps or environments not covered>
Gaps: <question, owner, risk>
```

Never report a drill as passed unless it was performed and observed.
