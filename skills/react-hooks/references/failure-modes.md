# React hook failure modes

## When to load this reference

Load when an effect or custom hook loops, races, leaks, sees stale data, crashes during SSR, reconnects unnecessarily, or is being "fixed" by suppressing the lint rule or removing StrictMode.

## Symptom-to-cause table

| Symptom | Likely cause | Recovery |
|---|---|---|
| Effect runs after every render | Object or function created during render is a dependency; or no dependency array | Move creation inside the effect, depend on primitives, or add the intended dependency list |
| Effect runs twice in development | StrictMode setup → cleanup → setup | Make setup idempotent and cleanup symmetric; do not disable StrictMode |
| Effect runs once but should react to a change | Missing dependency | Add the value, or move the effect boundary so the value is inside |
| Effect reconnects on unrelated state | Unstable dependency or an effect that combines unrelated synchronization | Split the effect, narrow dependencies, or move non-reactive values out |
| Timer or listener sees old state | Stale closure | Functional state updater for previous state; `useEffectEvent` (19.2+) for latest-value event logic |
| Infinite render loop | Effect sets state it depends on | Remove the derived state, use a functional update, or move the update to an event |
| State update after unmount | Request or timer not cancelled | Abort or clear in cleanup; guard the continuation with a per-run check |
| Older response overwrites newer | No request identity or cancellation | Abort the previous request, key the result to its input, ignore stale results |
| Subscription count grows | Listener, observer or connection not removed | Remove the exact listener/observer/connection in cleanup; add an unmount test |
| Custom hook fetches invisibly | Hidden effect with no caller control | Return state plus an explicit action, or let the caller own the fetch lifecycle |
| SSR crash (`window is not defined`) | Browser global read during render or module initialization | Move it into an effect or event, guard it, or isolate behind a client boundary |
| Hydration warning after effect | Browser-only value used for initial markup | Make the first render deterministic; see `react-rendering` |

## Loops

A loop is almost always a state write inside an effect that the effect also reads. Common forms:

- `setItems([...items, next])` in an effect that depends on `items`; use the functional updater and reconsider whether the effect is needed.
- An effect that sets a "derived" value, which triggers the effect again.
- A parent effect that updates a child prop, which updates the parent, and so on.
- A store snapshot that returns a new object every call; `useSyncExternalStore` re-renders forever.

Recovery: remove the state copy, derive during render, move the update to the event that caused it, or stabilize the snapshot. Do not add a guard that hides the loop without fixing ownership.

## Races and cancellation

| Failure | Recovery |
|---|---|
| Search results show an older query | Abort the previous request with `AbortController` or compare a request id before setting state |
| Component unmounts during a request | Abort in cleanup; ignore the abort error in the UI |
| Rapid tab switches show the wrong tab's data | Tie the request to the current input, not only to mount |
| Retry overlaps with the original request | Cancel the prior attempt or serialize with an explicit state machine |
| Cleanup runs but a promise still resolves | Use both cancellation and a per-run `current` flag when the API cannot abort |

Test by resolving promises out of order. A test that only resolves in order will not catch the race.

## Stale closures

A closure captures the render in which it was created. Timers, global listeners, subscriptions and async callbacks can outlive that render.

- For state derived from previous state, use `setState(previous => next)`.
- For the latest prop or state inside an effect that must not restart, use `useEffectEvent` (React 19.2+).
- Do not use a ref to silently bypass the dependency system. A ref is appropriate when latest-value semantics are genuinely intended and documented.
- Do not include an Effect Event in dependencies; its identity changes every render by design.
- Do not pass an Effect Event to a child or another hook; it can only be called from effects or other Effect Events in the same component.

## Leaks and cleanup asymmetry

- `addEventListener` without the matching `removeEventListener`, using the same options.
- `setInterval` cleared with the wrong handle, or only on unmount when dependencies change.
- `IntersectionObserver`, `ResizeObserver`, `MutationObserver` or a WebSocket not disconnected.
- A subscription that re-subscribes on every render because `subscribe` is recreated.
- A timer that continues after the component is hidden by `<Activity>` because cleanup only handles unmount.
- A media element (`video`, `audio`, `iframe`) that keeps playing when hidden; use a layout effect cleanup to pause it.

Cleanup must undo setup, not merely run at unmount. If cleanup only runs on unmount, the component still leaks on every dependency change.

## StrictMode and Activity

- Development StrictMode double-invokes effects (React 18+) to expose missing cleanup. Treat the extra cycle as a correctness test.
- Removing StrictMode, disabling the check, or adding a `mounted` flag hides the problem. Fix setup and cleanup instead.
- React 19.2+ `<Activity mode="hidden">` cleans up effects while preserving state. A component that relies on effects staying mounted breaks when hidden.
- React 19.3 double-invokes effects in StrictMode during hydration as well, matching client-rendered roots.
- React 16/17 do not have the React 18+ effect double-invocation behavior. Verify the major instead of assuming either way.

## SSR and browser boundaries

| Failure | Cause | Recovery |
|---|---|---|
| `window`/`document`/`localStorage` error during render | Browser global read at module scope or in render | Move to an effect or event; guard with a client boundary |
| Different markup on first client render | Browser-only value used for initial output | Render a stable fallback or defer the browser value until after hydration |
| `useSyncExternalStore` throws on the server | No `getServerSnapshot` | Provide a server snapshot or force client rendering with a documented fallback |
| Layout effect warning or missing measurement on the server | `useLayoutEffect` expected to run server-side | Effects do not run during SSR; measure after mount or use a client-only boundary |

## Privacy, security and observability

- Logging a full user object from an effect can write PII, tokens or request bodies to production logs. Redact fields, use a development-only logger, or log identifiers.
- Do not put secrets in effect dependencies or URLs; they can appear in traces and logs.
- An effect that syncs to `localStorage` must validate what it reads; stored values are untrusted input.
- A custom hook that wraps an analytics or error-reporting SDK must not send raw form data or credentials.
- Authorization does not belong in an effect that hides UI. Enforce it on the server.

## Suppression and false fixes

| "Fix" | Why it fails | Better action |
|---|---|---|
| `// eslint-disable-next-line react-hooks/exhaustive-deps` | The effect still sees stale values or re-runs incorrectly | Add the dependency or move the value |
| Remove `<StrictMode>` | Hides cleanup bugs and future Activity bugs | Fix cleanup and idempotence |
| Add `mounted` flag | Suppresses the warning but does not cancel work | Abort or guard the continuation |
| Wrap everything in `useMemo`/`useCallback` | Adds complexity and may change effect firing | Identify the identity requirement or measure |
| Add a ref to bypass reactivity | The effect no longer reacts when it should | Confirm latest-value semantics; otherwise declare the dependency |
| Move logic into a custom hook | Hides the effect from the caller | Expose lifecycle control and document behavior |

## Stop conditions

Report `blocked` when:

- there is no reliable reproduction;
- the React major is unknown where `useEffectEvent`, `useSyncExternalStore` or ref cleanup differs;
- a third-party hook's internals cannot be inspected and its behavior is the cause;
- the fix requires an authorization or product decision;
- production-only data or credentials are needed to reproduce.

State what was tried, the exact missing evidence, the smallest decision needed and what remains unverified.

## Sources

- React documentation, "Synchronizing with Effects", "You Might Not Need an Effect", "Lifecycle of Reactive Effects", "Separating Events from Effects" and "Removing Effect Dependencies", accessed 2026-12-07.
- React reference, `useEffect`, `useSyncExternalStore`, `useEffectEvent` and `<Activity>`, accessed 2026-12-07.
- React 19.2 release (2025-10-01), React 19.3 release (2026-09-09) and React Compiler v1.0 (2025-10-07), accessed 2026-12-07.
