# Incident handling

Notification incidents damage trust quickly. The goal is to stop the harm, tell the truth, and restore the smallest safe path before optimizing.

## Detection

- Alert: queue age, provider error rate, credential expiry, complaint spike, spend anomaly.
- Report: users say they never received a code; a strange push arrives; unsubscribe does not work.
- Provider status page or webhook.

## First 15 minutes

1. **Declare and scope.** Which channel, which class, which region, since when, who is affected.
2. **Protect security traffic first.** If a backlog threatens resets or MFA, pause marketing and informational streams before adding capacity.
3. **Stop the bleeding.** Disable the affected stream, template or campaign; revoke a leaked credential; pause a fan-out.
4. **Preserve evidence.** Do not delete queue contents, logs or tokens before capture.
5. **Communicate.** A short status with impact, workaround and next update time.

## Common incidents

| Incident | Immediate action | Recovery |
|---|---|---|
| Provider outage | Fail over if a tested fallback exists; otherwise pause and queue | Replay with idempotency; watch for duplicates |
| Credential expired/leaked | Rotate, revoke, redeploy | Verify sends per platform; audit for abuse |
| Runaway campaign | Pause the campaign and the fan-out | Count sent, suppress duplicates, apologize if needed |
| Complaint spike | Pause the stream, suppress complainers | Review content and consent before resuming |
| Queue backlog | Shed low priority, add capacity, check provider limits | Drain, verify age returns to target |
| Duplicate storm | Disable the producer or retry path | Dedupe, reconcile, notify if visible |
| Abuse / SMS pumping | Velocity limits, verification, block list, caps | Tighten controls, review cost |
| Bad template | Roll back the template version | Re-send corrected notice if material |

## Rollback

Keep a tested path to disable a stream, revert a template, switch a provider and restore a prior queue configuration. A rollback that has never been rehearsed is a hope, not a plan.

## Communication

- Say what is known, what is unknown and when you will update.
- Do not promise delivery that has not happened.
- Distinguish "accepted" from "delivered" in any user-facing statement.

## After

- Timeline, impact (messages affected, users), root cause, contributing factors.
- What was detected late and why.
- Concrete follow-ups with owners and dates: limits, alerts, runbooks, tests.
- Replay or resend decisions with a duplicate-prevention check.

## Rehearsal

At least once, walk a scenario in staging: revoke a credential, kill a worker, pause a campaign. Record what broke. The findings are more valuable than the drill.
