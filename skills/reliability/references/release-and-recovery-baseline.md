# Release and recovery baseline

Use this reference to review whether a service can be changed safely and recovered predictably. It is a checklist with evidence requirements, not a certification.

## 1. Artifact identity

Every deploy must be identifiable without ambiguity.

- Record the immutable artifact: image digest, package version plus checksum, or commit SHA plus build number.
- Record the configuration version and feature-flag state that accompanied it.
- Keep the previous known-good artifact available for at least the rollback window, and state that window.
- Confirm the artifact can be fetched after the fact. A tag that can be moved is not an identity.

Evidence: the deploy record, the registry or artifact store entry, and the command that resolves the digest.

## 2. Reversibility

For each change, answer in writing:

1. What is the last known-good state (artifact, tag, snapshot)?
2. What is the exact reversal step, in order?
3. How long does reversal take, and who may authorise it?
4. What data written after the deploy will not be undone?
5. What schema or configuration state has moved forward, and is the old artifact compatible with it?

If any answer is missing, the change is not reversible. Say so before the deploy, not during the incident.

## 3. Schema compatibility

Code rollback does not undo a migration. Before deploying:

- New schema changes are backward compatible with the running version (expand before switch, contract later).
- Destructive steps (drop column, rename, narrow a type, add a non-null constraint without a default) are deferred until no deployed version reads the old shape.
- A down migration exists only if it is genuinely safe; many are not, and a down migration that drops data is a data-loss event.
- The rollback plan states whether it reverses schema, leaves it forward, or requires a restore.

## 4. Detection

- Alerts fire on user-visible symptoms: error rate, latency, failed journeys, queue age.
- Each alert links to a runbook with the first diagnostic commands and the escalation path.
- The alert path was tested end to end within the last review period, or is marked untested.
- Dashboards show the deployed version, so a regression can be correlated with a release.

## 5. Recovery evidence

| Asset | Evidence required | Common gap |
|---|---|---|
| Backup | Restore into an isolated environment produced usable data, with a date | Green backup job, failed restore |
| Failover | Traffic moved and the survivor held capacity, with a date | Failover assumed, never exercised |
| DR runbook | Steps are current, tested and name decision authority | Runbook references decommissioned systems |
| Break-glass access | Account exists, is audited, and credentials are rotated after use | Access works only for one person |
| Restore time | Measured restore duration against the stated RTO | RTO stated, never measured |

RPO and RTO are claims until measured. Record the measured value and the date; otherwise write `not measured`.

## 6. Change management

- Risky changes have an owner, a window, a rollback trigger and a monitoring period.
- A change freeze is explicit and has an exception path with an approver.
- Deploys are gated on the checks that actually predict failure; a green pipeline that never exercises the critical journey is weak evidence.
- Canary or staged rollout has a defined abort condition and a person empowered to abort.

## 7. Operational readiness questions

1. Who is on call, and how are they paged?
2. What is the first diagnostic command for the top three alerts?
3. Which dependency failure would take the service down, and what happens then?
4. How is a bad release reversed, and has that been rehearsed?
5. Where is the incident record written, and what must be redacted?
6. Who may authorise a rollback, a restore or a data change?
7. What is the residual risk that the owner has accepted?

Unanswered questions are findings. Report them as `open`, not as passed.

## 8. Review output

Produce a short record with: service, version, date, reviewer, each checklist item as `pass`, `fail`, `not applicable` or `unverified`, the evidence location, and the residual risks with owners.

Never mark an item `pass` because the mechanism exists. Mark it `pass` only when the evidence shows it worked.
