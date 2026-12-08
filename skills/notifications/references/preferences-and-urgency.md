# Preferences and urgency

Two models are often conflated. Keep them separate or the system will either over-send or violate consent.

- **Consent** is a legal and ethical permission for a class of communication. It has a basis, a record, an expiry where applicable, and an audit trail. It is not optional and cannot be inferred from a preference toggle.
- **Preference** is a user's choice about how they receive something they are already entitled to receive. It is reversible, per-category and often per-channel.

A user may consent to account email but prefer push for the same event. A user may have a legal right to a receipt even if they muted a category. Security messages may have a different consent basis than marketing.

## Preference model

Decide and document:

| Question | Options | Notes |
|---|---|---|
| Granularity | Global, category, channel, per-device | Too fine is unusable; too coarse forces OS-level muting |
| Default | On, off, channel-dependent | Transactional defaults differ from marketing |
| Mute vs disable | Per category, per channel, temporary | Offer quiet hours and snooze where useful |
| Security exemption | Always on, limited, none | State the policy and the legal reasoning |
| Source of truth | App database, provider, both | Provider suppression must reconcile with your store |
| Sync | Which devices and channels share a setting | A phone mute should not necessarily mute email |

Store preferences with the account, not only the device, so a reinstall does not reset intent. Keep a snapshot per send for investigation.

## Urgency taxonomy

Urgency describes the content; interruptiveness describes the channel and user setting. Classify every event.

| Class | Meaning | Default behavior |
|---|---|---|
| Critical | Action needed now; ignoring has serious consequence | Interruptive channel if consented; bypass quiet hours under a stated policy |
| Time-sensitive | Useful soon, not dangerous | Push if opted in, else in-app plus email |
| Informational | Record or state change | In-app; email or digest |
| Promotional | Optional value | Only with marketing consent; digest |

Rules:

- Critical is rare. If everything is critical, nothing is.
- Urgency is a property of the event, not of the sender's desire for engagement.
- The user's quiet hours and the OS's focus modes can still suppress a "critical" message. Design a fallback for the truly critical case and be honest about its limits.

## Quiet hours and digesting

- Resolve the user's local time zone, not the server's.
- Decide which classes are delayed, batched or delivered anyway.
- A delayed notification must remain true when it finally arrives; drop stale ones.
- A digest needs a stable window, a de-duplication rule and a cap on items.
- Quiet hours are a preference, not a guarantee; document what can still break through.

## Preference UI (summary)

The UI implementation is in the `notifications-design` skill; this section records what the model must expose.

- Group by what the user recognizes (e.g. "Messages", "Billing"), not by internal event names.
- Show the channel choices that actually exist for that user.
- Explain the consequence of muting, especially for security categories.
- Reflect OS permission state and offer a path to settings when denied.
- Confirm changes, persist immediately and expose the same choices on every platform where possible.
