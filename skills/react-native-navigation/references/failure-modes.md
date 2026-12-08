# Navigation failure modes

## When to load this reference

Load when a link, back action, redirect or restoration behaves incorrectly, or when nested navigators duplicate screens or headers.

## Link failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Opens app on home | No matching route, wrong nesting in `config`, or initial URL resolved after render | Mirror the navigator tree, add `*` fallback, buffer the URL until ready |
| Correct screen, wrong back | Navigated with `navigate` from root instead of within the stack | Push within the owning stack or set an explicit parent |
| Screen appears twice | Event replayed or handler runs on every render | Deduplicate by route identity; consume the event once |
| Params undefined | Path segment renamed or optional | Validate at the boundary and update the matrix |
| Works in dev, fails from a store install | Universal link verification | Check associated domains/asset links; test the unverified fallback |
| Warm start ignores link | No `subscribe` handler | Add `subscribe` and a custom `getInitialURL` for notifications |

## Back failures

- Nested back exits the app: the wrong navigator consumes the event; configure at the right level.
- Guard traps the user: `beforeRemove` must allow a confirmed discard.
- Modal back closes the wrong layer: dismiss the modal before the screen.
- Post-logout back shows protected content: reset the stack and unmount the tree.
- Predictive back preview differs from the result: test on a device with the feature enabled.

## Auth and state failures

- Redirect loop: alternate between login and a protected route; preserve a validated return path.
- History pollution: login screens remain after success; use `replace` or a conditional tree.
- Stale restoration: persisted state points at a deleted entity or forbidden route; revalidate and fall back.
- Role change leaves old screens: re-evaluate the tree on role change.
- State restored after logout: clear the persisted navigation state on logout.

## Header and gesture failures

- Double header: two nested navigators both show one; set `headerShown` on one owner.
- Swipe conflict: a horizontal list or custom gesture wins at the edge; test on device.
- Modal cannot be dismissed: check `gestureEnabled` and the presentation type.

## Analytics failures

- Full URLs with emails, tokens or order IDs are logged. Redact params and log a route name.
- Duplicate screen events from nested navigators. Map to one canonical route name.

## Reporting

State the navigator tree, library versions, platform/OS, the exact link or action, cold or warm start, and what remains unverified (for example, a store-installed universal link).
