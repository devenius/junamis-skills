# Interaction failure modes

Load this when an interaction is confusing, broken, or feels unreliable.

## Flow failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Users abandon mid-flow | Too many steps, unclear progress, lost data | Reduce steps, show progress, preserve drafts |
| Users loop | No clear exit or back behavior | Define exits and resumption |
| Users repeat an action | No acknowledgment | Add immediate feedback |
| Users do not know they finished | Weak success state | Explicit confirmation, next step |
| Flow breaks on refresh | State not in URL or storage | Persist or restore state |

## Feedback failures

- **Silent failure:** the action did nothing visible. Add error state and message.
- **Eternal spinner:** no timeout or error path. Add timeout, retry and cancel.
- **Misleading success:** toast says saved but the request failed. Confirm only on real success.
- **Over-notification:** alerts for everything desensitize users. Match channel to urgency.
- **Ambiguous status:** "processing…" with no detail. Say what and how long.

## Error-handling failures

- Message blames the user or shows a stack trace.
- Field error not connected to the field.
- Input cleared on validation.
- No retry, or retry that repeats the same failure silently.
- Partial success reported as total failure or total success.
- Destructive action without confirmation or undo.

## State failures

- Double submission creates duplicates.
- Out-of-order responses show stale data.
- Optimistic update never reconciles.
- Disabled control with no reason.
- Loading state causes layout shift.
- Offline state ignored; queued work lost.

## Input-modality failures

- Hover-only menu.
- Gesture with no alternative.
- Focus lost behind a modal or after a route change.
- Tiny touch target next to a destructive action.
- Custom widget with ARIA but no keyboard behavior.

## Motion failures

- Animation on the critical path delays the task.
- Large-area motion without reduced-motion handling.
- Motion conveys information available nowhere else.
- Jank on low-end devices.

## Debugging approach

1. Reproduce the exact sequence with the exact input method and device.
2. Watch the state transitions; log them if needed.
3. Identify the missing or wrong state, not just the symptom.
4. Fix the model, then the visual.
5. Re-test the failure, the neighboring states, and the recovery path.

## Reporting

When you cannot verify a behavior, state: what was attempted, what was observed, what is missing (device, AT, environment), the safest next step, and who must decide. Do not claim a fix works because the code compiles.
