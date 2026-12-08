# Feedback and errors

Load this when an interface fails silently, gives ambiguous feedback, or produces frequent errors.

## Principles

1. Every action gets an immediate acknowledgment.
2. Feedback matches the significance of the event.
3. The user is told what happened, what it means, and what to do next.
4. Errors never blame the user or leak internals.

## Feedback channels

| Channel | Use for | Avoid |
|---|---|---|
| Inline text | Field validation, local state | Global errors buried in a form |
| Skeleton / progress | Loading with known structure | Spinner with no layout |
| Toast / snackbar | Transient, non-critical confirmation | Errors that need action |
| Banner | Persistent, page-level status | Routine success |
| Dialog | Blocking decision or urgent error | Everything |
| Live region | Dynamic status for AT | Spammy, assertive-by-default updates |

Match channel to urgency and to whether the message must persist.

## Writing error messages

A good message answers three questions:

- **What happened?** ("We couldn't save your changes.")
- **Why?** in plain language ("The connection dropped.")
- **What now?** ("Your draft is safe. Retry, or copy it somewhere else.")

Rules:

- Plain language, no error codes or stack traces in the primary message (log them separately).
- Be specific: which field, which limit, which file.
- Suggest a fix, not just a verdict.
- Keep the tone neutral and helpful.
- Never say "invalid input" when you can say what is wrong.

## Validation timing

- Validate format on blur, not on every keystroke.
- Validate constraints that need the server after submission, then map back to the field.
- Show requirements before the user fails: hints, examples, counters.
- Do not clear a field because it is invalid; keep what the user typed.

## Error prevention ladder

1. Remove the possibility of error.
2. Constrain and default.
3. Guide and show examples.
4. Validate early with actionable messages.
5. Confirm only for destructive or irreversible actions.

## Destructive and irreversible actions

- Name the object and consequence ("Delete 3 invoices").
- Require a deliberate action; avoid accidental activation.
- Offer undo where possible; confirmation where not.
- For high-stakes actions, consider typed confirmation or a delay.
- Do not use dark patterns to trap the user.

## Status messages for assistive technology

- Use a polite live region for status and an alert only for urgent errors.
- The region must exist before the update and receive a real text change.
- Do not move focus to announce routine updates.
- Move focus deliberately for blocking errors, and return it after resolution.

## Recovery

- Preserve input.
- Provide retry, undo or an alternative path.
- Explain partial success: what saved and what did not.
- If unrecoverable, give the user their data and a way forward.

## Anti-patterns

| Anti-pattern | Problem | Fix |
|---|---|---|
| Alert on every action | Interrupts and desensitizes | Match channel to urgency |
| Generic "Something went wrong" | No path forward | Say what failed and what to do |
| Error clears input | Rework and frustration | Keep the value, mark the field |
| Success toast for a failed request | False confidence | Confirm only on real success |
| Confirmation for everything | Fatigue, reflexive approval | Prevent instead; confirm only destructive |
| Color-only error | Invisible to some users | Text, icon and programmatic state |
