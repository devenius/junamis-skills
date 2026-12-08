# Preference UI

The settings screen is where the user's mental model meets the system's taxonomy. It should tell the truth and offer choices that actually work.

## Structure

- **Group by user-facing category**, in the order users care about: Security, Messages, Orders, Activity, Product news.
- **Per category**, show the channels that exist for that user (in-app, push, email, SMS). Hide a channel that is unavailable rather than showing a dead toggle.
- **Per channel**, a control with a clear label and immediate persistence.
- **Global controls**: pause everything, quiet hours, digest frequency.
- **Permission state**: if the OS has blocked notifications, say so and link to system settings; do not show "on" when the OS says "blocked".

## Controls that work

| Control | Use |
|---|---|
| Toggle | Simple on/off for a category and channel |
| Snooze / pause | Temporary suppression with an end time |
| Digest frequency | Batch instead of mute |
| Quiet hours | Start/end in the user's time zone |
| Unsubscribe link | Legally required for many email classes; must work without login where required |

Mute, digest and unsubscribe are different. Mute is temporary, digest is lower-volume, unsubscribe is removal. Do not collapse them into one toggle without saying so.

## Honesty rules

- Explain the consequence of muting a security category; if it cannot be muted, say why.
- Reflect reality: OS permission, provider suppression and account state.
- Do not use dark patterns: no pre-checked marketing, no hidden unsubscribe, no "are you sure" maze.
- Confirm changes and persist them across devices where the model allows.

## Permission flow

1. Ask in context, after the user has seen value (following someone, placing an order, setting a reminder).
2. Explain what will be sent, not "enable notifications".
3. Handle denial: keep the in-app experience, offer email, link to settings.
4. Never loop the prompt; the OS may stop showing it.

## In-app inbox

- Group related items, show unread count, support mark-as-read and a clear empty state.
- Deep-link each item to the relevant screen.
- Keep the durable record even when push is delivered; the inbox is the source of truth for "what happened".

## Accessibility

Keyboard operable, visible focus, labeled controls, contrast, no color-only meaning, and error text tied to the field. Test with a screen reader and a keyboard only.

## Testing

- Every toggle persists and is reflected after refresh and on another device.
- OS-blocked state shows correctly.
- Quiet hours and digest settings resolve in the user's time zone.
- Unsubscribe works from a fresh browser without login where required.
- Screen-reader and keyboard pass is recorded, or marked unverified.
