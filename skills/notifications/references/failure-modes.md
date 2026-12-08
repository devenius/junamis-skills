# Failure modes

Diagnostics for the family-level mistakes. Provider-specific failures are in `notifications-delivery`; operational failures are in `notifications-operations`.

## Over-notification

**Symptom:** users disable notifications at the OS level, ignore everything, or churn.
**Causes:** every event treated as important; no grouping; no digest; marketing mixed with transactional; duplicate channels.
**Diagnosis:** count notifications per user per day by class; compare to the actions they take; inspect opt-out reasons.
**Recovery:** demote classes, add grouping and digesting, separate marketing, and reserve interruptive channels for the top class. Do not "fix" it by adding a channel.

## Under-notification

**Symptom:** users miss security events, deliveries or reminders.
**Causes:** permission denied and never handled; quiet hours too broad; no fallback; email in spam; token silently invalid.
**Diagnosis:** inspect permission state, provider status, bounce and complaint events, and whether the event has a durable record anywhere.
**Recovery:** add an in-app record, handle denied permission, repair the token, and design fallback from evidence rather than adding SMS everywhere.

## Duplicate delivery

**Symptom:** the same event arrives twice, or a fallback adds a second copy.
**Causes:** no shared dedupe key; retries creating new keys; multiple producers; preference change mid-send.
**Recovery:** one key per logical event, an idempotent send record, and a fallback rule that replaces rather than appends.

## Preference / consent confusion

**Symptom:** marketing reaches users who never opted in, or a legal notice is suppressed by a product toggle.
**Causes:** one store for both models; provider suppression not reconciled; no audit trail.
**Recovery:** separate the records, enforce consent before preference, and keep an immutable history of changes.

## Permission loss

**Symptom:** push silently stops.
**Causes:** OS permission revoked, app uninstalled, token rotated, browser subscription expired, user disabled a channel.
**Diagnosis:** check permission state, token validity and provider response codes before blaming the send path.
**Recovery:** re-request in context, handle denial gracefully, and never loop the permission prompt.

## Privacy leak

**Symptom:** sensitive content on a lock screen, in an SMS, in logs or in a push payload.
**Causes:** full payload pushed, tokens or phone numbers logged, no sensitive-content mode.
**Recovery:** minimize payloads, add a private-content mode, redact logs, and review retention. Treat as a security incident if real user data was exposed.

## Unverified claim

**Symptom:** "delivered" asserted when only "accepted" is known, or "it works on iOS" without a device.
**Recovery:** record the exact state observed, mark the rest unverified, and name the test the user must run.

## Blocked work

Report a blocker when the installed provider, OS, SDK or permission state cannot be established and the advice depends on it. Do not guess a default. A blocker report names what is missing, why it matters, and the smallest evidence that would unblock the task.
