# Keyboard, touch and motion

Load this when specifying focus behavior, input modalities or animation rules.

## Keyboard and focus

- Every pointer action has a keyboard equivalent.
- Tab order follows the visual and DOM order; no positive `tabindex` reordering.
- A visible focus indicator is always present.
- Composite widgets (tabs, menu, listbox, dialog, combobox) follow their expected arrow-key model.
- Modal dialogs: move focus in on open, keep it inside, close on Escape, and return focus to the trigger.
- Route changes: move focus to the new main heading or region and announce the change.
- After an action, decide deliberately where focus goes.

Test with the keyboard alone, including Shift+Tab, Enter, Space, Escape and arrow keys.

## Touch

- Provide targets large enough and spaced enough to avoid mis-taps.
- Do not place destructive actions in the easy-to-hit zone.
- Support the platform's expected gestures (swipe back, pull to refresh) or avoid conflicting ones.
- Every gesture has a visible alternative.
- Handle accidental touch: cancellation, undo, and a clear exit.
- Consider one-handed reach on large screens.

## Pointer, hover and hybrid devices

- Hover-only affordances fail on touch and for keyboard users; always provide a non-hover path.
- Respect `pointer: coarse` and `any-hover` where behavior differs.
- Do not rely on drag without a keyboard/tap alternative (WCAG 2.5.7 Dragging Movements).

## Input modality matrix

| Action | Keyboard | Touch | Pointer | Voice |
|---|---|---|---|---|
| Open menu | Enter/Space/Arrow | Tap | Click | "open menu" |
| Select item | Arrows + Enter | Tap | Click | item name |
| Dismiss | Escape | Swipe or close button | Click outside or close | "close" |

A pattern that only works in one column is incomplete.

## Motion principles

Motion should:

- **explain a change** in space or state (where did this panel come from?);
- **orient** the user after navigation;
- **give feedback** for an action;
- **express brand** without obstructing.

It should not delay a task, distract, or trigger discomfort.

## Animation spec

For each animation record:

| Field | Guidance |
|---|---|
| Purpose | Explain, orient, feedback, delight |
| Property | Animate transform and opacity; avoid layout-triggering properties |
| Duration | Short for small changes, longer for large transitions; feel, don't guess |
| Easing | Ease-out for entering, ease-in for leaving, ease-in-out for repositioning |
| Trigger | What starts and stops it |
| Reduced motion | The alternative behavior |

## Reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  .panel { transition: opacity 120ms linear; }
}
```

- Replace large motion with a fade or an instant change.
- Never re-enable the vestibular-triggering motion under a different name.
- Provide pause/stop for auto-playing motion (WCAG 2.2.2).
- Cover parallax, scaling, spinning and auto-scrolling.

## Performance

- Keep animations on the compositor (transform, opacity).
- Measure on low-end devices.
- Avoid jank by not animating during heavy work.
- Never block input while animation runs.

## Checklist

- Keyboard path complete and focus managed.
- Touch targets and gesture alternatives present.
- Hover has a non-hover equivalent.
- Motion has purpose, spec and reduced-motion fallback.
- Behavior verified with `frontend-accessibility`.
