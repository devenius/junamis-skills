# Failure modes

Load when an access, cost, telemetry or deletion problem is in front of you.

## Access

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Missing grant | `NotAuthorizedOrNotFound` | Effective policy, path, resource-type, condition | Ask for the narrowest grant |
| Inherited over-grant | Caller can do more than intended | Parent compartment statements | Narrow at the source |
| Domain confusion | Group exists but no access | Which identity domain the group is in | Reference the right domain/group |
| Dynamic-group mismatch | Instance principal denied | Matching rule vs instance metadata | Fix rule; test as the principal |
| Stale key | 401 | Key fingerprint, config | Rotate; use instance principal |

## Cost

| Failure | Symptom | Recovery |
|---|---|---|
| Budget mistaken for cap | Spend continues after alert | Explain soft limit; add quota if a hard cap is required |
| No budget owner | Alerts ignored | Assign an owner and a runbook |
| Quota blocks deploy | Limit error despite capacity | Review quota with the owner |
| Orphaned resources | Ongoing bill after "cleanup" | List unattached volumes, old backups, reserved IPs |
| Unattributed spend | Cannot find the owner | Enforce tags and tag defaults |

## Telemetry

| Failure | Symptom | Recovery |
|---|---|---|
| Alarm without owner | Late detection | Assign responder and runbook |
| Wrong metric stream | Alarm never fires | Verify dimensions and MQL |
| Logs overflow | Cost from log volume | Filter, shorten retention, redact |
| Audit gap | Cannot prove who deleted | Enable and retain audit |

## Termination and deletion

| Failure | Symptom | Recovery |
|---|---|---|
| Work request failed | Resource still present | Read the error; fix dependency; retry |
| Assumed delete | Volume or IP still billing | List resources and orphans |
| Boot volume lost | Data gone | Restore backup; set preserve policy |
| Attached volume deleted | Silent data loss | Confirm detach policy; restore |

## Incident and rollback

1. Stop the change and preserve evidence (logs, policy text, state).
2. Identify the last known good state.
3. Take the smallest reversible step.
4. Reverse the change; do not stack a second unrelated change.
5. Verify with read-only checks.
6. Record timeline, evidence, owner and residual risk.

## Honesty checks

- A returned API call is not a completed work request.
- A policy that looks right may not be the effective policy.
- A budget alert is not a spending stop.
- Report what you could not verify.
