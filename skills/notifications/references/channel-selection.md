# Channel selection

Choosing a channel is a product decision constrained by platform, consent and cost. This reference gives a decision procedure and per-channel notes; it does not replace the provider mechanics in `notifications-delivery`.

## Decision procedure

1. **Write the event as a sentence.** "When <trigger>, tell <person> that <fact>, so they can <action>." If there is no action and no time value, do not notify.
2. **Score urgency** (critical, time-sensitive, informational, promotional) and **interruptiveness tolerance** (must interrupt, may interrupt, must not interrupt).
3. **Check the constraint set**: is the user in the app now, do they have the app installed, is there an OS permission, is there a phone number, is there an email address, is there consent for this class?
4. **Pick one primary channel** and at most one durable fallback. More than two channels for one event is usually a design error.
5. **Define the dedupe key** across the chosen channels before implementing.

## Per-channel notes

### In-app

- Use for history, state changes, reminders and anything the user should see when they return.
- Persist it. An in-app notification that disappears on reload is a toast, not a notification center.
- It still needs unread semantics, grouping and a way to mark as read; otherwise it becomes a noisy wall.
- Realtime transport is a `realtime` concern; this family decides the event and the store.

### Push (mobile and web)

- Use when the event is time-sensitive AND relevant to the device.
- Respect OS permission and per-app channels. Android 13+ needs the runtime permission; the user can also disable a specific channel.
- The payload is displayed on a lock screen. Assume the content is public unless the platform provides a private-preview option.
- Push is best-effort. Treat it as a nudge toward state that also exists in the app, not as the only copy of the truth.
- Collapse or replace related notifications with a stable tag/topic so ten messages become one.

### Email

- Use for durable records, receipts, security actions, long-form content and digests.
- Email is a separate consent and deliverability world; load `email` when email is a primary channel.
- Distinguish transactional from marketing. A receipt is not a campaign.
- A missing email is often silent. Track bounces and complaints or you will not know.

### SMS

- Reserve for high-urgency, identity-critical or no-app fallback cases with explicit consent.
- Cost is per segment and per region; content length and encoding change the segment count.
- It is highly interruptive and hard to make private on a shared phone.
- Regional consent and quiet-hour rules are strict; the compliance owner decides, this skill names the control.

## Fallback patterns

| Pattern | Behavior | Use when |
|---|---|---|
| Single channel | Send once to the best channel | Low-stakes events, clear channel fit |
| Replace | A newer event supersedes an older one on every channel | Chat messages, status updates |
| Escalate on silence | If not acknowledged within a window, try the next channel | Critical alerts, on-call, security |
| Mirror to inbox | Push nudges, in-app keeps the durable record | Product notifications |
| Digest | Collect and send on a schedule | Informational and promotional mail |

Escalation needs an acknowledgement signal. Without one you will send the same alert on every channel, which trains users to mute all of them.

## Anti-patterns

- Sending the same event to push, email and SMS "for reach".
- Using push for marketing without a separate consent.
- Using SMS for a one-time code without rate limiting and abuse controls.
- Treating a granted OS permission as consent for every category.
- Adding a channel before anyone owns its failures.
