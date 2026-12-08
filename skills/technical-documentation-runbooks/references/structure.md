# Runbook structure

## When to load this reference

Load when drafting a runbook from scratch, converting an incident timeline into a procedure, or checking that an existing runbook has every section a stressed reader needs.

## Skeleton

```markdown
# <Service> — <failure or operation>

- Owner: <team, rotation>
- Version: <runbook version> (covers <service version>)
- Last reviewed: <YYYY-MM-DD> by <name>
- Next review trigger: <release, schema change, incident, quarterly>
- Severity / impact: <user-visible effect>
- Expected duration: <minutes>

## Purpose and trigger
What this runbook handles and the exact alert or symptom that starts it.

## Prerequisites and access
Accounts, roles, VPN, bastion, tools and versions, approvals, second-person rule,
where secrets come from (never the secret itself).

## Symptoms and dashboards
Evidence of the failure: dashboard links, metrics with thresholds, log query,
healthy baseline, and what this is not.

## Decision tree
If <signal> -> <branch>. If <signal> -> <branch>. Otherwise -> escalate.

## Recovery steps
### Phase 1 — Assess [READ-ONLY]
### Phase 2 — Mitigate [REVERSIBLE]
### Phase 3 — Restore [DESTRUCTIVE if so]

## Verification
How to prove the service is healthy, not merely that the command exited 0.

## Rollback
Exact commands, pre-state, what cannot be undone.

## Escalation and ownership
When to stop, whom to page, what to include in the handoff.

## Post-incident update loop
Where corrections go, who reviews, when the next drill is.
```

Adapt the order to the situation, but do not drop rollback or escalation.

## Purpose and trigger

Write the trigger as a condition a pager or a human can recognize: the alert name, the metric and threshold, or the observed symptom. Add impact in user terms ("checkout returns 5xx for EU users"). Name the environments the runbook applies to and the ones it does not.

## Prerequisites and access

List everything needed before the first command: role, permission, tool and version, network path, approval, and a communication channel. State how to get access when it is missing, and what to do if approval will take longer than the incident allows. Break-glass access is named with its approver and review process, never its credential.

## Symptoms and dashboards

- Link the dashboard and name the panels that matter.
- Give the metric, threshold and healthy baseline.
- Give a log query and what a matching line looks like.
- List look-alike failures that belong to another runbook.
- Say what evidence means "this is not the problem you think".

## Decision tree

Use a small tree, a table, or both. Every node must be decidable from evidence the reader can see, and every leaf must be an action or an escalation.

| Signal | Meaning | Go to |
|---|---|---|
| Error rate high, latency normal | Dependency returning errors | Branch A |
| Error rate and latency high | Saturation | Branch B |
| One region only | Regional failure | Branch C / escalate |
| None of the above | Unknown | Escalate |

Avoid trees that require knowledge the reader has no way to obtain mid-incident.

## Ordered steps with commands

Each step has:

1. **Intent** in one line.
2. **Safety class** (`[READ-ONLY]`, `[REVERSIBLE]`, `[DESTRUCTIVE]`, `[BREAK-GLASS]`).
3. **Command**, with placeholders defined above it.
4. **Expected output** or exit status, copied from a real run.
5. **If it differs**: what the difference usually means and whether to stop.

```bash
# [READ-ONLY] Show rollout state for the affected deployment.
kubectl -n "$NAMESPACE" rollout status deployment/"$SERVICE"
# Expected: `deployment "<service>" successfully rolled out` and exit 0.
# If it hangs or reports a failed pod, stop and go to Branch B.
```

Do not chain a check and a mutation in one command. Do not use `--force`, `--now`, or `rm -rf`-style flags without a destructive marker, a captured pre-state and a rollback.

## Verification

Verification is separate from "the command returned 0". Check the user-facing signal: the SLO metric back in range, a synthetic request succeeding, the queue draining, replication caught up, and the error budget no longer burning. State how long to watch before declaring recovery, and what to monitor after the runbook ends.

## Rollback

For each mutation: the exact reverse command, the pre-state it depends on, the check that rollback worked, and the part that is irreversible. If a rollback is impossible, say so before the step and require escalation.

## Escalation and ownership

State the primary and secondary on-call, the team that owns each dependency, and the severity threshold that forces escalation. A handoff includes: impact, start time, timeline of actions, commands run and their results, current system state, and what has been ruled out. Name a monitored channel, not a personal alias.

## Post-incident update loop

After an incident or drill: collect corrections, assign each an owner and date, re-test changed commands, update the last-reviewed date and version, and schedule the next drill. A runbook that is not updated after use decays.
