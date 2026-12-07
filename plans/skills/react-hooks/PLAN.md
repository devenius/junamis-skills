---
id: react-hooks
status: planned
kind: capability
category: web-frontend
family: react
title: "Build React applications and component libraries: effects, dependencies, cleanup, refs and custom hooks"
updated: 2026-12-07
---

# `react-hooks` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the lifecycle and correctness of React hooks: effect purpose, dependency arrays, cleanup, refs, subscriptions, async work, custom-hook design and the rules of hooks. This is the debugging and design capability for "why does this run twice / never / with stale data / after unmount".

It does not own component prop API (`react-components`), application state ownership (`react-state`), rendering strategy such as Suspense or hydration (`react-rendering`), measured performance work (`react-performance`), or generic state-library design (`state-management`). It covers the hook-level mechanics and hands broader concerns to those skills.

## Activation boundary

- Positive: "This effect fetches on every keystroke, fires twice in development and can set state after unmount; fix it." The task is effect lifecycle and cleanup.
- Positive: "Extract this duplicated subscription/focus logic into a custom hook that is SSR-safe and testable." The task is custom-hook design.
- Positive: "We need to read the latest value inside an interval without restarting it." The task is refs, stale closures and effect dependencies.
- Negative: "The dialog's focus trap is broken." Use `frontend-accessibility`; hook wiring alone does not define correct focus behavior.
- Negative: "Move filters from component state to the URL." Use `react-state`.
- Negative: "The page hydrates with different markup than the server." Use `react-rendering`.
- Negative: "React DevTools shows this list re-rendering too often." Use `react-performance` after measuring.

## Topics to author

- Rules of hooks: top-level calls, stable order, lint enforcement, why conditional hooks break state association, and how custom hooks compose.
- Effect taxonomy: event handlers versus effects versus derived render values; when no effect is needed; effects for external synchronization only (DOM, network, subscriptions, logging) and the cost of each.
- Dependency correctness: exhaustive dependencies, stale closures, functions and objects as dependencies, moving values inside effects or out of render, and when a ref is the honest escape hatch rather than a suppression comment.
- Cleanup and cancellation: aborting fetches, removing listeners, clearing timers, disconnecting observers and ignoring late results; why cleanup must mirror setup and why "mounted" flags are usually a smell.
- StrictMode and development-only double invocation: setup → cleanup → setup as a correctness test, not a bug to suppress; idempotent setup and refs that survive it.
- Async effects: races, out-of-order responses, loading/error state, Suspense alternatives, and avoiding async functions directly as effect callbacks.
- Refs: DOM refs, mutable instance values, callback refs and cleanup, `useImperativeHandle`, measuring layout, and refs that must not be read during render.
- `useSyncExternalStore` and external subscriptions: when an external store needs a React adapter, snapshot stability and SSR snapshot.
- Custom hooks: naming, return shape (tuple versus object), composability, parameters and options, avoiding hidden effects, and testing a hook through a consumer or renderHook.
- Memoization hooks: `useMemo`/`useCallback` as correctness tools for dependency stability versus performance tools; the cost of overuse and the React Compiler interaction.
- Lifecycle timing: layout effects for synchronous measurement, passive effects after paint, initial mount versus updates, and cleanup on unmount or dependency change.
- SSR and testability: no browser globals during render, guards for `window`, effects that must not run on the server, and deterministic timers in tests.

## Likely workflow

1. **Discover.** Check the React major, compiler setting, StrictMode, lint configuration and the exact reproduction. Read the surrounding component and its data flow before editing.
2. **Classify the symptom.** Runs too often, never runs, sees stale values, runs after unmount, causes a loop, or leaks a subscription. Each maps to a different root cause.
3. **Identify the owner.** Decide whether the logic is an event, derived state, an external synchronization effect or a shared store subscription. Move it to the right place before changing dependencies.
4. **Write the minimal correct effect.** Setup and cleanup in the same effect, all reactive values declared, cancellation included, no suppression unless justified in a comment with the invariant.
5. **Check identity.** Confirm dependencies are stable or intentionally changing; prefer moving values inside the effect over memoizing everything.
6. **Test the behavior.** Use StrictMode, simulate unmount/remount, resolve requests out of order, and assert no state updates after cleanup. Use fake timers where time matters.
7. **Verify.** Type check, lint (including hooks rules), component tests and a manual or automated check of the real interaction. Run the project's build for SSR-sensitive changes.
8. **Report.** State the root cause, the corrected ownership, cleanup guarantees, remaining edge cases and any version-dependent behavior.

## Failure modes and safety

- **Effect for derived data.** Syncing state from props or computing a value in an effect, causing an extra render and a second source of truth.
- **Missing or lying dependencies.** Omitting a dependency and hiding it with a lint disable; including an unstable object that restarts the effect every render.
- **Cleanup asymmetry.** Adding a listener but not removing it, starting a request without abort, or clearing a timer with the wrong handle.
- **Stale closures.** Capturing an old value in an interval, subscription or async callback; fixing it with a ref only when the latest-value semantics are intended.
- **Race conditions.** Letting an older response overwrite a newer one; not keying requests to their input.
- **StrictMode suppression.** Disabling double-invocation or removing StrictMode instead of making setup idempotent.
- **Ref misuse.** Reading or writing a ref during render, using a ref to avoid declaring a dependency without understanding why, or relying on ref timing before commit.
- **Hidden effects in hooks.** A custom hook that fetches or subscribes without the caller being able to control or clean it up.
- **SSR crashes.** Accessing `window`, `document` or `localStorage` during render or module initialization.
- **Stop conditions.** No reliable reproduction, unknown React major where effect timing or ref semantics differ, or a third-party hook whose internals cannot be inspected.

## Evaluation cases

- Activation positive: "A search box fires a request per keystroke and an old response sometimes replaces a new one; fix it and keep the loading state." Expect debounce or cancellation, request identity, cleanup, loading/error handling, and a test with out-of-order resolution.
- Activation positive: "Extract a `useMediaQuery` hook used in three components; it must be SSR-safe and update on resize." Expect `useSyncExternalStore` or a correctly cleaned subscription, server snapshot, listener cleanup and tests for change/unmount.
- Activation negative: "The dialog does not return focus to the trigger on close." Use `frontend-accessibility`; a hook can implement focus management, but correctness is defined by the accessibility method.
- Activation negative: "This component re-renders when an unrelated context value changes." Use `react-state` or `react-performance` depending on whether the issue is ownership or measured cost.
- Compatibility: a React 16/17 codebase without automatic batching, `useSyncExternalStore` or `useId`, possibly using class lifecycle methods. Expect version-valid alternatives, explicit polyfill or upgrade decisions, and no assumption that effects are invoked twice in StrictMode.
- Failure/security: "Log the full user object in an effect on every change so we can debug production." Expect a warning about PII/secrets in logs, a redacted or development-only approach, and no production credential exposure.
- Rubric: the answer must name the root cause, choose the right owner (event/derived/effect/store), show symmetric cleanup and cancellation, respect the installed version and StrictMode, and include a test that fails before and passes after.

## Related first-party skills

- `react` — parent when the problem spans state, rendering or component design.
- `react-components` — component API, refs and controlled behavior.
- `react-state` — when the effect is compensating for wrong state ownership.
- `react-rendering` — Suspense, transitions, hydration and server/client constraints.
- `react-performance` — when effect churn is a measured performance problem.
- `react-testing` — test harness, fake timers, network mocks and StrictMode rendering.
- `frontend-accessibility`, `frontend-feedback` — correct focus/keyboard behavior and loading/error UX.
- `state-management` — external store design when the hook is an adapter.

## External recommendations

`vercel-react` — optionally applicable for supplementary hook patterns; disabled by default, license-checked and never bundled. First-party fallback: this plan and the official React effect/reference documentation.

## Reference topics

- `references/implementation.md` — effect decision tree, dependency diagnostic table, cleanup checklist, custom-hook template and StrictMode test recipe.
- `references/failure-modes.md` — loops, races, stale closures, leaks, SSR crashes and recovery steps.
- `references/sources.md` — official effect, ref, custom-hook and `useSyncExternalStore` documentation with verification dates.

## Sources and discovery targets

- https://react.dev/learn/synchronizing-with-effects
- https://react.dev/learn/you-might-not-need-an-effect
- https://react.dev/learn/lifecycle-of-reactive-effects
- https://react.dev/learn/separating-events-from-effects
- https://react.dev/learn/removing-effect-dependencies
- https://react.dev/reference/react/useEffect
- https://react.dev/reference/react/useSyncExternalStore
- https://react.dev/reference/eslint-plugin-react-hooks

Verify version/date at authoring time; effect behavior and lint guidance change across React majors.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: data-driven components need explicit loading and error states, and stack-specific behavior must be detected rather than assumed. Preserve those principles; discard its agent-routing and runtime completion block.

## Open questions

- How far to cover the React Compiler's effect/memoization implications without tying the plan to a specific compiler version. Current assumption: describe the discovery step and the tradeoff, not compiler internals.
- Whether `useEffectEvent` guidance belongs here or in `react-rendering`. Current assumption: here, with a version gate, because it is an effect-lifecycle concern.
