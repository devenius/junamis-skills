# Flows and states

Load this when structuring a multi-step flow or modeling a component's behavior.

## Flow anatomy

For each flow, capture:

- **Entry points:** navigation, deep link, notification, return visit, resumption.
- **Steps:** ordered, each with a goal and a completion condition.
- **Branches:** decisions, optional steps, role or permission differences.
- **Interruptions:** timeout, session expiry, network loss, external dependency, user distraction.
- **Exits:** success, cancel, save-for-later, abandon.
- **Recovery:** what is preserved and how the user resumes.

Draw it as a diagram before writing details. A flow that cannot be drawn is not understood.

## Step design

- One primary action per step.
- Show progress for long flows and allow going back without losing data.
- Prefer incremental disclosure over a wall of fields.
- Group related inputs; validate at the right moment.
- Make the consequence of the final action explicit.

## State machine template

```
states:    idle, focused, pending, success, error, disabled, interrupted
triggers:  focus, blur, submit, response(ok|fail), timeout, cancel, retry, escape
```

For each state record:

| Field | Question |
|---|---|
| Entry trigger | How do we get here? |
| Visual | What changes on screen? |
| Announcement | What is read to assistive technology? |
| Actions | What can the user do now? |
| Exit | What leaves this state, and to where? |
| Timeout | Does it expire? |

## Races and idempotency

- Disable or debounce double submission, and make the operation idempotent where possible.
- Guard against out-of-order responses: the last request the user made should win, not the last one to return.
- Cancel in-flight work when the user navigates away or changes input.
- Reconcile optimistic updates against the server result and roll back visibly on failure.

## Interruption and resumption

- Persist drafts across validation errors, timeouts and navigation.
- On session expiry, explain, preserve work, and return the user to where they were after re-authentication.
- Offline: queue what can be queued, say what is queued, and sync visibly.

## Long-running work

- Show determinate progress when you can, indeterminate when you cannot.
- Offer cancel if the operation is safe to cancel.
- Allow the user to keep working when the result is not needed immediately.
- Notify on completion without stealing focus.

## Onboarding and empty states

- First use: what the user needs to succeed once, not a tour of every feature.
- Empty state: explain the absence and offer the first useful action.
- Returning user: resume, do not re-onboard.

## Review checklist

- Every step has an exit.
- Every failure has a recovery.
- Nothing the user typed is lost without warning.
- The flow works at the slowest network and the smallest screen.
- The flow is testable as a scripted scenario.
