# Rollback readiness

Use before a rollout, or when a deployment has failed and the user must decide whether to revert. This reference prepares and verifies; it never executes a rollback. During an active incident, `reliability-incident-response` owns coordination and `reliability-rollback` owns the reversal.

## 1. What makes a deployment reversible

All of these must be true:

1. **Known-good artifact.** The previous artifact still exists, is addressable and is the one that served successfully.
2. **Reversal order.** The steps are written, ordered and do not depend on the failed version.
3. **Schema compatibility.** The old application version can read and write the current schema, or the data-loss boundary is explicit and accepted.
4. **Data boundary.** Writes made after the deploy are identified: preserved, replayed, reconciled or knowingly lost.
5. **Authority.** A named person can decide and execute inside the recovery-time target.
6. **Verification.** After rollback, identity, health and the critical smoke path will be checked again.
7. **Exercise.** The path has been rehearsed in a non-production environment, or is clearly marked unexercised.

If any item is missing, the deployment is not fully reversible. Say so before the rollout, not during the incident.

## 2. Rollback or fix forward

| Condition | Prefer | Reason |
|---|---|---|
| Release is the suspected cause and prior artifact is known-good | Roll back | Fastest restoration of a known state |
| Schema has moved and old code cannot read it | Fix forward | Reverting code may corrupt or fail against new data |
| Data was written in a format only the new version understands | Fix forward, or restore with reconciliation | Blind rollback loses or misreads data |
| Failure is isolated to a feature flag or configuration value | Disable or revert the value | Smaller blast radius than a full deployment rollback |
| Failure is in a dependency or external service | Mitigate or fail over, then decide | Rolling back your code may not help |
| Security compromise is suspected | Contain first, then follow the security process | Rollback alone may preserve the attacker's access |

State the choice and the reason. "Roll back" is not a complete answer when data has moved.

## 3. Artifact retention

- Keep at least the last known-good artifact for the full rollback window plus the verification window.
- Record the digest, version, source commit and location. A tag that can be rebuilt is not a retained artifact.
- Confirm the artifact store's retention policy and access control before relying on it.
- For containers, confirm the exact digest is still pullable and the registry has not garbage-collected it.
- For packages, confirm the registry version is still installable and the lockfile allows the prior version.
- For static assets, confirm the previous bundle is addressable and the CDN can serve it.

## 4. Database and configuration compatibility

- Prefer expand/contract so the previous application version remains compatible with the schema during the rollout window.
- A down migration is not a data restore. It may remove a column while leaving the data written after deploy unrecoverable.
- Record migrations included in the release, whether they are reversible, and the exact data-loss statement.
- Configuration changes need the previous effective value and a way to restore it. Do not rely on memory.
- Feature flags need a known state and an owner; a flag flip may be a safer reversal than an artifact rollback.
- Secrets and certificates need an overlap window so a rotation does not strand the old version.

## 5. Stop and decision thresholds

Define before the rollout:

- which critical path failing triggers a stop;
- the error-rate, latency or saturation threshold and the observation window;
- who may call the rollback and who must be informed;
- the maximum time to restore;
- what evidence is required before and after the reversal.

When a threshold triggers, stop the rollout and report. Do not keep a failing version serving while waiting for a perfect diagnosis.

## 6. User-executed rollback handoff

Prepare a handoff rather than running the command:

```markdown
# Rollback readiness: <release>

Environment: <name>
Current artifact: <version/digest/commit>
Target artifact: <version/digest/commit>
Reason: <failed check or threshold>
Reversal steps: <ordered commands or platform actions>
Schema state: <compatible | incompatible | unknown>
Data boundary: <what is preserved or lost>
Decision owner: <name or role>
Estimated time to restore: <duration>
Verification after rollback: <identity, health, smoke path, error rate>
Risks and unknowns: <list>
```

The user reviews and performs the action. Afterward, verify read-only: artifact identity, health, readiness, the failed critical path and the error rate. Record whether the rollback restored service and whether any data needs reconciliation.

## 7. Common mistakes

- Calling a deployment reversible because the pipeline has a "rollback" button, without a retained artifact.
- Rolling back code while leaving an incompatible schema in place.
- Assuming a down migration restores data.
- Rolling back without a verification step, then declaring success.
- Letting the skill execute a production rollback without explicit approval; that is the user's action.
- Forgetting the observation window and reintroducing the failed version immediately.
