# Verification and record

Use this reference after the rollback steps run. A rollback is not finished when the deploy command exits; it is finished when the user-facing result is verified and recorded.

## 1. Verification order

1. **Artifact** — the running deployment resolves to the target identity (digest, version plus checksum, commit plus build).
2. **Symptom** — the original failing journey now succeeds, checked the same way it was observed.
3. **Signals** — error rate, latency, saturation and queue depth return to the pre-deploy baseline, or the difference is explained.
4. **Data** — rows and messages written by the new version are read correctly by the old version.
5. **Edges** — CDN, proxy, service worker and client caches serve the target build.
6. **Dependencies** — downstream consumers and upstream providers behave correctly with the older contract.
7. **Observation** — the result holds for a full window, not one sample.

## 2. Checks that produce evidence

| Check | Evidence to record |
|---|---|
| Version endpoint or deploy record | Response body or deploy ID showing the target identity |
| Critical journey | Request or test output from a representative location, with timestamp |
| Error rate | Query and result over the observation window, compared to baseline |
| Queue health | Depth and age at start and end, plus drain rate |
| Data read | Sample query showing the old code reads a post-deploy row correctly |
| Cache state | Purge action and a response header or build hash from a clean client |
| Dependency contract | Consumer test or log line showing successful handling |
| Alert state | Alerts resolved and not flapping |

For each, write the command, the time, and the result. "Looks good" is not evidence.

## 3. Observation window

- Keep the window at least as long as the release's normal traffic cycle, and long enough to cover a peak if one is near.
- For a low-traffic service, use a fixed minimum (for example one hour) rather than a request count that may never arrive.
- If the symptom is intermittent, agree the number of clean cycles required before declaring success.
- Do not reduce monitoring because the rollback "obviously worked".

State `monitoring` until the window passes. A rollback in monitoring is not yet complete.

## 4. When verification fails

Do not declare completion. Classify the failure:

| Failure | Meaning | Next action |
|---|---|---|
| Artifact mismatch | Wrong version running | Re-run the deploy step; check for multiple targets or stuck instances |
| Symptom persists | The release is probably not the cause | Return to incident evidence; do not roll further back blindly |
| New errors after rollback | Old code incompatible with schema or data | Forward-fix or restore; see database compatibility |
| Partial rollout | Mixed versions serving traffic | Complete the rollout or drain the old instances |
| Cache still new | Edge or client cache serves the previous build | Purge deliberately, then re-verify from a clean client |
| Data missing | Writes were lost or hidden | Notify the data owner; restore is a separate approval |

Report the observed state and the remaining options. A failed rollback is a valid, useful outcome when recorded accurately.

## 5. Rollback record

Write to `docs/releases/rollback-<version>.md`, or append a dated section if the file already exists.

```markdown
# Rollback — <version> to <target>

Date: <date and timezone>
Actor: <role>            Approved by: <role> at <time>
Reason: <symptom and incident reference>

## Identities
From: <artifact identity>
To:   <artifact identity>
Target previously verified good on: <date and evidence>

## Schema
Migrations since target: <list>
Verdict: compatible | forward-only | unsafe
Down migration run: no | yes (<name>, reason, approver)

## Steps run
1. <time> — <action> — result: <output summary>
2. ...

## Data loss
<None identified, checked against: ...> or <what was lost / unreadable, and who accepted it>

## Verification
- <check> — <result> — <time>
Observation window: <duration> — result: <pass/fail>

## Residual risk
<what remains, owner, follow-up>

## Follow-ups
- [ ] <action> — owner: <role>, due: <date>
```

Keep secrets, tokens, connection strings and customer data out of the record.

## 6. Communication

Send a short closure to the responders and stakeholders:

- what was rolled back, from which version to which;
- whether the symptom is gone and what remains degraded;
- the data-loss statement, in plain language;
- what happens next: forward fix, investigation, review;
- when the next update is due.

If the rollback fixed the symptom, still state that the cause is not necessarily fixed. The bad artifact is out of service; the defect still exists in the codebase.

## 7. Completing the incident link

If an incident is open:

1. Update its timeline with the rollback start, each step and the verification result.
2. Mark the mitigation time, not the resolution time.
3. Add follow-ups: remove the defect, add a regression test, restore artifact retention, fix the missing plan.
4. Keep the incident at `mitigated` until the cause is fixed or accepted.

## 8. Rehearsal record

For a drill, use the same record with `Rehearsal: yes`, the environment, and what differed from production. A rehearsal against an empty database proves the command sequence, not the data compatibility. Say which was tested.

## 9. Completion checklist

- [ ] Target identity confirmed on the running system.
- [ ] Original symptom verified gone by the same method used to observe it.
- [ ] Signals within baseline over the full window, or difference explained.
- [ ] Data compatibility verified with a concrete sample.
- [ ] Caches and edges checked.
- [ ] Schema verdict and any down migration recorded.
- [ ] Data loss stated honestly, including "none identified, checked against ...".
- [ ] Steps, outputs, approvers and times recorded.
- [ ] Residual risk and follow-ups owned.
- [ ] No secret or personal data in the record.
