---
name: react-hooks
description: "Use when a React effect runs too often, never, with stale data, after unmount or in a loop; when extracting or reviewing a custom hook; when managing subscriptions, timers, observers, async requests or refs; or when dependency, cleanup and StrictMode behavior is the question. Owns hook lifecycle correctness and the decision between event, derived value, effect and external-store subscription."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react
  category: web-frontend
  kind: capability
---

# React hooks

## Purpose and activation

Make React effects correct by deciding what is an event, what is derived during render, what synchronizes with an external system, and what belongs in a store subscription. The capability owns the lifecycle of hooks: dependency arrays, cleanup symmetry, cancellation, refs, custom-hook design and the difference between development-only StrictMode behavior and production behavior.

The outcome is a root cause, a corrected owner for the logic, an effect whose setup and cleanup are symmetric, and a test that fails before the change and passes after it.

Activate when:

- an effect fires on every keystroke, not at all, with stale values or after unmount;
- a request races and an older response overwrites a newer one;
- a subscription, timer, observer or event listener leaks or reconnects unnecessarily;
- duplicated focus, media-query, intersection or subscription logic should become a custom hook;
- a dependency lint warning is being suppressed and the invariant is unclear;
- `useEffectEvent`, `useSyncExternalStore`, layout effects or ref timing need version-aware guidance.

## When not to use

- Focus trapping and dialog keyboard behavior are wrong: use `frontend-accessibility`; a hook can implement mechanics but does not define the pattern.
- State is owned in the wrong place, duplicated or derived unnecessarily: use `react-state`.
- Hydration mismatch, Suspense, transitions or RSC boundaries dominate: use `react-rendering`.
- The issue is measured render cost or bundle size: use `react-performance`.
- The component's prop contract, keys or controlled behavior is the question: use `react-components`.
- Data-fetching architecture, caching and invalidation are the question: use `frontend-data-fetching`, `react-rendering` or the router's data layer.
- The internals of a third-party hook cannot be inspected: use its documented API and report the limitation.
- The task is a class-component lifecycle migration with no hook question: use the framework or migration guidance.

## Project discovery

| Area | Evidence to collect |
|---|---|
| React major | Installed `react` and `react-dom` versions. This decides whether `useEffectEvent`, `useSyncExternalStore`, `useId`, ref cleanup and modern StrictMode behavior are available. |
| StrictMode | Whether the app is wrapped in `<StrictMode>` in development, and whether tests do the same. Do not disable it to hide a symptom. |
| Compiler and lint | Whether React Compiler is enabled and its target; `eslint-plugin-react-hooks` version and preset (`recommended`, `recommended-legacy` or flat config). |
| Rendering model | SPA, SSR, RSC or hybrid. Effects do not run on the server; `useLayoutEffect` and browser globals need care. |
| Reproduction | Exact interaction, component tree, network/timer conditions, console warnings and whether the bug occurs in development, production or both. |
| Data layer | Router loaders, server cache, client store, form actions and abort support. Prefer the project's data mechanism over an effect fetch. |
| Existing hooks | Naming, return shape, file location, test style and whether effects are hidden inside shared hooks. |
| Tests | Runner, DOM environment, fake-timer support, `act` usage and how async UI is awaited. |
| Acceptance | The observable symptom that must disappear and the evidence that proves cleanup and ordering. |

If the React major or StrictMode state is unknown where effect timing differs, stop before prescribing an API. Report the missing evidence.

## Workflow

1. **Reproduce and restate.** Record the exact sequence: what renders, what triggers the effect, what is observed and what was expected. Separate development-only behavior from production behavior.
2. **Discover the environment.** Complete the table above. Capture the current lint and test result before editing.
3. **Classify the symptom.** Runs too often, never runs, sees stale values, runs after unmount, causes a loop, leaks a subscription or reconnects unnecessarily. Each maps to a different cause.
4. **Identify the owner.** Decide whether the logic is a user event, a derived render value, an external synchronization effect or an external-store subscription. Move it before changing dependencies.
5. **Write the minimal effect.** Put setup and cleanup in the same effect, declare every reactive value, include cancellation, and return nothing else. Never pass an async function directly as the effect callback.
6. **Check identity.** Confirm dependencies are stable or intentionally changing. Prefer moving values inside the effect or using a functional state update over memoizing everything.
7. **Test the hard cases.** Render under StrictMode, unmount and remount, resolve requests out of order, advance fake timers, and assert no state update or side effect after cleanup.
8. **Verify and report.** Type check, hooks lint, focused tests, then the project's broader checks. Report the root cause, the corrected owner, cleanup guarantees, version-dependent behavior and remaining edge cases.

### Hook decision model

| Need | Correct owner | Typical tool |
|---|---|---|
| Respond to a click, submit, key or other user action | Event handler | Plain function; no effect |
| Compute a value from props or state | Render | Inline expression or a pure helper; `useMemo` only for measured cost or identity |
| Reset state when a prop changes | Identity or event | `key` to remount, or update in the handler; avoid an effect that syncs state from props |
| Synchronize with a DOM API, network connection, timer or non-React widget | Effect | `useEffect` with symmetric cleanup; `useLayoutEffect` only for pre-paint measurement |
| Subscribe to an external store or browser value | External-store subscription | `useSyncExternalStore` with a cached snapshot and server snapshot |
| Read the latest value inside an effect without re-running it | Effect Event (React 19.2+) | `useEffectEvent` for genuinely non-reactive event logic only |
| Share stateful logic between components | Custom hook | `use`-prefixed function with explicit inputs and return shape |

If no external system is involved, an effect is probably the wrong tool. Derived state in an effect creates an extra render and a second source of truth.

### Dependencies and stale values

- The dependency array is determined by the code, not chosen for convenience. Every reactive value read by the effect belongs in it; React compares with `Object.is`.
- Do not suppress `react-hooks/exhaustive-deps` to make a warning disappear. Either add the dependency, move the value inside the effect, remove it from the component, or use a functional state update.
- An object or function created during render is a new dependency every time. Move its creation inside the effect, narrow it to primitives, or stabilize it only when identity is the real requirement.
- A stale closure in a timer, listener or async callback means the closure captured an old render. Use a functional updater for state derived from previous state; use `useEffectEvent` when the latest value is intended and the effect must not restart.
- `useEffectEvent` functions are not stable, must not be in dependency arrays, can only be called from effects or other Effect Events in the same component, and must not be passed to children or other hooks.
- Prefer the project's data layer over a manual effect fetch. If an effect fetch is unavoidable, tie the request to its input and cancel or ignore late results.

### Cleanup and cancellation

Cleanup must mirror setup. For every subscription, timer, observer, listener or request started in setup, stop or undo it in cleanup.

- Abort fetches with `AbortController` and pass the signal to `fetch`; handle the abort error without surfacing it as a user failure.
- Remove the exact listener and options used to add it. Clear the exact timer handle. Disconnect observers and unsubscribe stores.
- Ignore late results with a per-run flag when cancellation is not supported, and reset loading/error state at the start of the next run.
- A `mounted` flag that only suppresses the warning is usually a smell. It does not cancel work, and it hides the ownership problem. Prefer abort or an explicit stale-result guard.
- Setup and cleanup must be idempotent because development StrictMode runs an extra setup → cleanup → setup cycle. The user must not be able to distinguish one setup from that sequence.
- `<Activity mode="hidden">` (React 19.2+) cleans up effects while preserving state; hidden content must therefore clean up subscriptions and media playback correctly.

### Refs, layout and external stores

- Refs are for imperative behavior that cannot be expressed as props: focus, scroll, measurement, animation, selecting text. Do not use a ref to avoid a dependency you do not understand.
- Do not read or write `ref.current` during render, except the narrow lazy-initialization pattern where the value is created once and never read for rendering logic.
- Callback refs may return a cleanup function in React 19. Do not return any other value from a callback ref.
- Use `useImperativeHandle` to expose a constrained object instead of the whole DOM node from a reusable component.
- `useLayoutEffect` runs before paint and is appropriate for synchronous measurement that would otherwise flicker. It still does not run on the server; do not use it for data fetching.
- `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)` is the React adapter for external stores and browser values. `getSnapshot` must return a cached, immutable snapshot; returning a new object every call causes an infinite loop. Provide `getServerSnapshot` for SSR and hydration, and keep `subscribe` stable or declare it with `useCallback`.
- Do not suspend based on a `useSyncExternalStore` value; mutations to an external store cannot be marked as transitions.

### Custom hooks and memoization

- Name custom hooks `use*`, call them only at the top level, and keep their rules-of-hooks compliance visible.
- Choose a tuple for one or two positional values and an object for several named values. Document the return shape and whether it is stable.
- Accept an options object when the hook has more than two inputs. Do not hide required behavior behind defaults the caller cannot see.
- A custom hook must not start a subscription or fetch that the caller cannot control or clean up. Return the state or an explicit action, not a hidden side effect.
- Test a custom hook through a consumer component or the project's `renderHook` utility, including mount, update, unmount and error paths.
- `useMemo` and `useCallback` are correctness tools when identity controls an effect or subscription, and performance tools only when measured. With React Compiler enabled, rely on automatic memoization for new code and keep existing memoization unless a tested change justifies removal.
- The compiler does not fix impure render, wrong state ownership or missing cleanup. It also does not replace profiling.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Effect used for derived data | Compute during render or in the event; delete the state copy |
| Missing or lying dependencies | Add the dependency, move the value inside the effect, or use a functional update; remove the lint suppression |
| Unstable object/function dependency | Move creation inside, depend on primitives, or stabilize with a justified `useMemo`/`useCallback` |
| Cleanup asymmetry | Remove the listener, clear the timer, disconnect the observer, abort the request; add an unmount test |
| Stale closure in a timer or listener | Use a functional updater for previous state, or `useEffectEvent` (19.2+) for latest-value event logic |
| Race condition | Key the request to its input, abort the previous request, ignore late results, and test out-of-order resolution |
| StrictMode suppression | Restore StrictMode, make setup idempotent and cleanup symmetric; do not remove the development check |
| Ref misuse | Move reads/writes out of render, use a callback ref or imperative handle, and explain any ref used to bypass reactivity |
| Hidden effects in a custom hook | Expose lifecycle control or return cleanup; do not fetch or subscribe invisibly from a shared hook |
| SSR crash | Guard browser globals at the effect or event boundary; do not access `window`, `document` or `localStorage` during render |
| PII or secrets logged from an effect | Remove production logging, redact fields, or restrict to development with an explicit opt-in |
| Version mismatch (`useEffectEvent`, `useSyncExternalStore`, ref cleanup) | Check the installed major; use the version-valid alternative or state the upgrade prerequisite |

Report blocked work explicitly: no reliable reproduction, unknown React major where effect or ref semantics differ, or a third-party hook whose behavior cannot be inspected.

## Verification and completion criteria

Use the project's commands. Record exact commands and results, and distinguish passed, failed and not run.

```bash
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm test -- <hook-or-component-test-pattern>
pnpm build
```

Add tests for:

- the original symptom, failing before the change and passing after;
- StrictMode mount and the extra setup → cleanup → setup cycle;
- unmount while a request, timer or subscription is active;
- out-of-order responses and rapid input changes;
- dependency changes that must re-run versus changes that must not;
- SSR rendering when the component is server-rendered;
- custom-hook behavior through a consumer, including error and cleanup paths.

Complete when:

- the symptom and root cause are stated, not just the changed dependency array;
- the logic sits in the correct owner (event, render, effect or store);
- setup and cleanup are symmetric and cancellation is explicit;
- every reactive value is declared, with no unexplained lint suppression;
- StrictMode, unmount and race conditions are covered by tests;
- the installed React major supports every API used, or the fallback is documented;
- the relevant checks ran and remaining edge cases are reported.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent in the installed set, apply this capability and record the gap.

- `react` — parent when the problem spans state, rendering or component design.
- `react-components` — component API, controlled behavior, keys and ref exposure.
- `react-state` — when the effect is compensating for wrong state ownership or a missing store.
- `react-rendering` — Suspense, transitions, hydration and server/client constraints.
- `react-performance` — when effect churn or re-rendering is a measured cost.
- `react-testing` — harness, fake timers, network mocks and StrictMode rendering.
- `frontend-accessibility`, `frontend-feedback` — correct focus/keyboard behavior and loading/error UX.
- `frontend-data-fetching` — caching, retries, invalidation and race handling beyond a local effect.
- `state-management` (planned) — external store design when the hook is an adapter.
- `typescript` — hook generics, tuple return types and event typing.

## External recommendations

None for this capability. The React family records an optional `vercel-react` recommendation; do not load or bundle it for a hook task unless the user explicitly opts in, its license is checked and its version matches the project. First-party fallback: this capability and the official React effect/reference documentation.

## Sources

- React documentation, "Synchronizing with Effects", "You Might Not Need an Effect", "Lifecycle of Reactive Effects", "Separating Events from Effects" and "Removing Effect Dependencies". Accessed 2026-12-07.
- React reference, `useEffect`, `useLayoutEffect`, `useRef`, `useImperativeHandle`, `useMemo`, `useCallback`, `useSyncExternalStore` and `useEffectEvent`. Accessed 2026-12-07.
- React reference, `<Activity>` (React 19.2): hidden boundaries clean up effects while preserving state. Accessed 2026-12-07.
- React blog, "React 19.2" (2025-10-01): stable `useEffectEvent`, `eslint-plugin-react-hooks` v6 and `useId` prefix change. Accessed 2026-12-07.
- React blog, "React Compiler v1.0" (2025-10-07): automatic memoization, compiler-powered lint rules and guidance on existing `useMemo`/`useCallback`. Accessed 2026-12-07.
- React blog, "React 19 Upgrade Guide" (2024-04-25): ref cleanup, `useRef` typing and StrictMode changes. Accessed 2026-12-07.
- React blog, "React 19.3" (2026-09-09): StrictMode double-invokes effects during hydration, matching client-rendered roots. Accessed 2026-12-07.
- The project's installed React version, lint configuration and StrictMode setup are authoritative for the project.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Running the effect decision tree, diagnosing dependencies, writing cleanup, designing a custom hook or reproducing StrictMode behavior |
| [Failure modes](references/failure-modes.md) | A loop, race, stale closure, leak, SSR crash or suppressed lint warning needs a cause and recovery path |
| [Sources](references/sources.md) | Checking which React effect, ref or release note supports a hook claim, or recording dated evidence |
