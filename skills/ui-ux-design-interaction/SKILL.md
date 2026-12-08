---
name: ui-ux-design-interaction
description: "Use when designing how an interface behaves: user flows, micro-interaction state machines, feedback and status, error prevention and recovery, keyboard and touch operation, and motion with reduced-motion handling. Covers the behavior layer between a visual design and its implementation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ui-ux-design
  category: web-frontend
  kind: capability
---

# UI/UX interaction design

## Purpose and activation

Define how an interface responds to people: what happens on each action, how state changes are shown, how errors are prevented and recovered, how keyboard and touch work, and how motion supports rather than harms comprehension. The deliverable is a behavioral specification precise enough to implement and test.

Activate when:

- a multi-step flow needs structure, branches or recovery;
- a component has several states or a micro-interaction (toggle, drag, submit, optimistic update);
- feedback is missing, late or ambiguous (no loading, no confirmation, silent failure);
- errors are frequent or badly handled;
- keyboard, focus, touch, or gesture behavior is in question at the design level;
- animation or transitions need rules and a reduced-motion alternative.

## When not to use

- Visual hierarchy, type, color or spacing as the primary question: use `ui-ux-design-visual-design`.
- Research, personas or success metrics: use `ui-ux-design-discovery`.
- WCAG conformance testing, keyboard audit or screen-reader evidence: use `frontend-accessibility`; this capability designs the behavior, that one verifies conformance.
- Component implementation or library API: use `frontend` / `frontend-components`.
- Responsive layout and breakpoints: use `ui-ux-design-responsive-design`.
- Evaluating a finished design: use `ui-ux-design-design-review`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Users and context | Skill level, frequency of use, stress, device, input method, assistive technology. |
| Current flows | Existing screens, transitions, dead ends, support complaints. |
| Platform conventions | Native patterns of the target OS and browser; project design system rules. |
| States already modeled | Loading, empty, error, success, disabled, offline handling in the current build. |
| Motion budget | Existing animation tokens, performance constraints, reduced-motion support. |
| Accessibility target | WCAG version and level, keyboard requirements, focus rules. |
| Constraints | Latency, offline mode, irreversible actions, regulated data. |
| Acceptance | Who approves the flow, and how behavior is tested. |

## Workflow

1. **State the user goal and the flow.** One sentence: who is doing what, from where to where.
2. **List the steps and branches.** Happy path, decisions, interruptions, cancellation, resumption.
3. **Model each interactive element as a state machine** (see below).
4. **Define feedback** for every state change: immediate, informative, non-disruptive.
5. **Prevent errors before handling them.** Constrain input, show requirements early, confirm destructive actions.
6. **Design recovery.** What is preserved after failure, how the user retries, how they undo.
7. **Specify keyboard and touch** behavior: order, focus movement, targets, gestures and alternatives.
8. **Specify motion**: purpose, duration, easing, and the reduced-motion fallback.
9. **Prototype the risky parts** and test them with representative users.
10. **Write the behavior spec** and hand off with states, edge cases and acceptance criteria.
11. **Report.** Evidence, remaining risk, unverified behavior.

### Decision points

- **Optimistic or pessimistic update?** Optimistic only when failure is rare, reversible and clearly reported; otherwise wait for confirmation.
- **Modal or inline?** Modal for a focused, blocking decision; inline for context-preserving edits.
- **Prevent or confirm?** Prevent when you can; confirm only for destructive or irreversible actions where prevention is impossible.
- **Animate or not?** Animate to explain a change in space or state; never as decoration on a critical path.
- **Gesture or button?** Always provide a visible, non-gesture alternative.

## Micro-interaction state machines

Model every interactive element with explicit states and transitions:

```
idle --focus--> focused
focused --submit(valid)--> pending
pending --success--> success --timeout--> idle
pending --error--> error --edit--> focused
error --retry--> pending
focused --escape--> idle
disabled --reason-requested--> shows-reason
```

For each state define: trigger, visual feedback, announcement (live region), available actions, and timeout. Cover:

- **idle / hover / focus / active / disabled**;
- **pending** with progress or skeleton and a cancel path when long;
- **success** with confirmation that does not steal focus;
- **error** with the message, what is preserved, and the retry path;
- **interrupted** (network loss, session expiry, navigation away).

A state with no defined exit is a bug.

## Feedback

- Acknowledge every user action immediately, even if the result is pending; distinguish optimistic acknowledgment from confirmed completion.
- Use the right channel: inline text for local state, toast for transient non-critical, dialog only for blocking decisions.
- Announce dynamic changes politely; reserve assertive announcements for urgent errors.
- Do not rely on color or motion alone to convey status.

## Error prevention and recovery

Prevention, in priority order:

1. Remove the error-prone step.
2. Constrain input (format, allowed values, sane defaults).
3. Show requirements and examples before submission.
4. Validate inline with specific, actionable messages.
5. Confirm only when the action is destructive or irreversible.

Recovery:

- preserve user input across validation, timeout and navigation;
- explain what went wrong in plain language and what to do;
- offer retry, undo or an alternative;
- never leave a dead end.

## Keyboard, touch and focus

- Everything operable by pointer is operable by keyboard.
- Define focus order and where focus moves after actions, dialogs and route changes.
- Provide visible focus; do not rely on hover-only affordances.
- Touch targets large enough for reliable use; spacing to avoid mis-taps.
- Gestures have a visible alternative; support cancellation and accidental-touch handling.
- Respect platform conventions for back, escape and platform keys.

Verify details with `frontend-accessibility`.

## Motion

Motion should explain, orient or give feedback. For each animation define:

| Field | Example |
|---|---|
| Purpose | Show that a panel came from the right |
| Property | Transform and opacity, not layout |
| Duration | Short for small changes, longer for large transitions |
| Easing | Ease-out for entering, ease-in for leaving |
| Reduced-motion | Fade or instant, never the same vestibular-triggering motion |

- Honor `prefers-reduced-motion`.
- Keep motion interruptible and never block input; avoid large-area scaling, parallax and spin on the critical path.
- Do not use motion to convey information that is not also available another way.

## Correctness, security and operations

**Correctness**

- Handle double submission, out-of-order responses and race conditions at the design level.
- Define what happens on refresh, back and deep link mid-flow.
- Make timeouts and session expiry recoverable.

**Safety and security**

- Destructive actions need clear consequence text, a deliberate target, and undo or confirmation.
- Do not leak sensitive data in toasts, URLs, logs or error messages.
- Sensitive flows (payment, authentication) follow the platform and the `frontend-security` guidance.

**Performance**

- Interactions must respond within a perceptible threshold; use optimistic feedback or skeletons rather than blocking.
- Motion and effects must not cause jank on low-end devices.

**Accessibility**

- Respect reduced motion, provide keyboard paths, keep focus visible, and announce status.
- Do not trap focus except in a modal, and then return it on close.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Silent failure | Add error state, message and retry. |
| Spinner forever | Add timeout, error and cancel. |
| Lost form input | Preserve draft across errors and navigation. |
| Double submit | Disable or debounce, and make the result idempotent. |
| Focus lost after modal or route change | Move focus deliberately and test with a keyboard. |
| Motion without reduced-motion path | Add `prefers-reduced-motion` handling. |
| Confirmation fatigue | Reserve confirmation for destructive actions; prevent elsewhere. |
| Gesture-only action | Add a visible alternative. |
| Optimistic lie | Reconcile or roll back visibly on failure. |

Report blocked work: cannot test with the real device, no assistive technology available, latency unknown.

## Verification and completion criteria

Complete when:

- every flow has branches, cancellation and recovery;
- every interactive element has a defined state machine with exits;
- feedback exists for every state change;
- error prevention is attempted before error handling;
- keyboard and touch paths are specified, with focus behavior;
- motion has a purpose and a reduced-motion alternative;
- the behavior spec is testable and has been reviewed or prototyped.

Useful evidence: annotated flow diagrams, state tables, a clickable prototype, keyboard walkthrough notes, and recorded reduced-motion behavior. Never claim a test was run unless it was.

## Related first-party skills

- `ui-ux-design` — family framing and capability selection.
- `ui-ux-design-discovery` — users, jobs and goals that constrain the flow.
- `ui-ux-design-design-review` — evaluate the interaction after design.
- `frontend-accessibility` — conformance, keyboard patterns and AT evidence.
- `frontend` / `frontend-feedback` / `frontend-forms` / `frontend-navigation` — implementation of states, forms and navigation.

## External recommendations

None. The WAI-ARIA Authoring Practices and the project's own design system are authoritative. Recommendations are optional, disabled by default and never bundled.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024: https://www.w3.org/TR/WCAG22/ (checked 2026-12-08).
- W3C WAI, *ARIA Authoring Practices Guide (APG)*: https://www.w3.org/WAI/ARIA/apg/ (checked 2026-12-08).
- MDN, *prefers-reduced-motion*, last modified 10 June 2026: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion (checked 2026-12-08).
- Nielsen Norman Group, *10 Usability Heuristics for User Interface Design*, 1994, last reviewed 30 January 2024: https://www.nngroup.com/articles/ten-usability-heuristics/ (checked 2026-12-08).
- Apple, *Human Interface Guidelines*: https://developer.apple.com/design/human-interface-guidelines (checked 2026-12-08).
- Google, *Material Design 3*: https://m3.material.io/ (checked 2026-12-08).

## Reference map

| File | Load when |
|---|---|
| [Flows and states](references/flows-and-states.md) | Structuring a multi-step flow, modeling state machines, handling races and interruption |
| [Feedback and errors](references/feedback-and-errors.md) | Designing status feedback, validation, error prevention and recovery |
| [Keyboard, touch and motion](references/keyboard-touch-and-motion.md) | Specifying focus, input modalities and animation with reduced-motion rules |
| [Failure modes](references/failure-modes.md) | Diagnosing broken or confusing interactions |
| [Sources](references/sources.md) | Checking the standard or guideline behind a behavior |
