# Platform back and restoration

Back and restoration are the most platform-specific parts of mobile architecture. Test them on both platforms and on a real device where possible.

## Back behavior

### Android

- The system back gesture/button is not the app's "up" button. It pops the current destination or dismisses the topmost overlay.
- **Predictive back** (where supported and enabled) previews the destination during the gesture. It requires the app to handle back through the platform's dispatcher rather than intercepting blindly.
- Double-back-to-exit is a convention on root; if used, show the prompt.
- Back inside a modal dismisses the modal; back on a form with unsaved input needs a confirm.
- Back after a deep link should follow the stack you constructed, not an empty or splash screen.

### iOS

- Leading-edge swipe is an interactive pop on a navigation stack; do not disable it to hide a bug.
- Modals use swipe-down dismissal for page sheets; forms with unsaved changes should ask.
- There is no system back button; the navigation bar supplies it. Tab reselect convention is app-defined.
- The "back" affordance must match the presentation: push → chevron, modal → close/cancel.

### Cross-platform rules

- Define back for: root, nested stack, modal, sheet, form with unsaved input, and during an async operation.
- Never let back leave the app in a half-authenticated or half-checkout state.
- Test with a hardware/gesture back on Android and a swipe on iOS, not only a toolbar button.

## Process death and restoration

The OS may kill a backgrounded app. In-memory navigation, form drafts, queues and timers are gone.

| Data | Restore? | How |
|---|---|---|
| Top-level tab | Often | Persist route identifier |
| Scroll position of a list | Optional | Persist offset or item ID |
| Detail screen parameters | Yes, but re-authorize | Persist route + params; refetch entity |
| Unsaved form draft | Product decision | Persist a draft, clearly marked |
| Payment/confirmation in progress | No | Require an explicit restart |
| Queued mutations | Yes | Durable outbox, not navigation state |

### Test procedure

1. Navigate deep into a protected screen with a session.
2. Background the app.
3. Force-stop (Android) or use the Xcode/debugger terminate, then relaunch.
4. Observe the restored screen; confirm it does not render stale or unauthorized data.
5. Repeat with an expired session.

## Common defects

- **Splash loop:** a link is handled before the auth provider has hydrated, so the app redirects to login, then the link replays.
- **Duplicate push:** the notification handler navigates on every delivery, including redelivery.
- **Stale restoration:** a route is restored with an old entity ID that was deleted.
- **Back to login:** the stack was not replaced after authentication.
- **Gesture disabled:** the interactive pop was turned off instead of fixing a state bug.

## Evidence to capture

Record: device, OS version, build, link or notification payload, session state, the observed stack before and after, and a screen recording for gesture behavior. If a device was unavailable, say which behavior is unverified.
