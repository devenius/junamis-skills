# Back behavior

## When to load this reference

Load when hardware back, predictive back, iOS swipe-back, modal dismissal or nested navigators behave incorrectly.

## Android

- **Hardware/gesture back** is delivered to the focused screen or the host. The native stack usually pops correctly; a nested navigator can consume it or let the app exit.
- **Predictive back** (Android 13+) previews the destination. It must be enabled in the app and supported by the navigation library; verify rather than assume.
- **`beforeRemove`** lets a screen intercept removal to confirm unsaved changes. Always allow the user to confirm and proceed; never trap them.
- **Exit from root**: double-back-to-exit is a UX choice, not a default to add silently.

Checklist:

1. Back on each nested level returns to the parent, not the launcher.
2. Back from a modal dismisses the modal first.
3. Unsaved-changes guard prompts, and "discard" actually proceeds.
4. Back after logout does not reveal protected screens.
5. Predictive back preview matches the actual result.

## iOS

- **Interactive pop** is the edge swipe on a pushed screen. `gestureEnabled` controls it; `fullScreenGestureEnabled` extends it but changes the animation.
- **Modal dismissal**: swipe-down on a modal page sheet. Decide whether dismissal is allowed and whether it triggers the same guard.
- **Navigation bar back** and the gesture must produce the same state.

Checklist:

1. Swipe back works from each stack depth.
2. Swipe-down on a modal respects unsaved changes.
3. The header back button and gesture agree.
4. A horizontal list at the screen edge does not steal the gesture.

## Nested navigators

A common bug: a child stack handles back, but the parent tab or root stack does not, so the app exits. Decide which navigator owns back at each level. Keep one header owner and set `headerShown` deliberately.

## Guards are UX, not security

A `beforeRemove` guard or an auth redirect improves the experience but can be bypassed. The server must authorize every sensitive action; a deep link never authorizes a refund, delete or payment by itself.

## Testing matrix

| Scenario | Android | iOS |
|---|---|---|
| Root back | App exits/backgrounds as designed | N/A (home gesture) |
| Nested stack back | Returns to parent | Swipe/back returns |
| Modal back/dismiss | Dismisses modal | Swipe-down dismisses |
| Unsaved changes | Guard prompts | Guard prompts |
| After logout | No protected screen | No protected screen |
| Cold-start link | Back goes to a sensible parent | Same |

Record the OS versions and devices used. Simulator behavior can differ from a device for gestures and predictive back.
