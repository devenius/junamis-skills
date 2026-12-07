# React hook sources

## When to load this reference

Load when checking the official behavior behind an effect, dependency, cleanup, ref, custom-hook or external-store claim, or when recording dated evidence for a hook review.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects) | When an effect is appropriate; setup, cleanup and the development double cycle | Accessed 2026-12-07 |
| [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect) | Events versus derived values versus effects | Accessed 2026-12-07 |
| [Lifecycle of Reactive Effects](https://react.dev/learn/lifecycle-of-reactive-effects) | Reactive values, dependency behavior and effect lifetimes | Accessed 2026-12-07 |
| [Separating Events from Effects](https://react.dev/learn/separating-events-from-effects) | Non-reactive event logic and `useEffectEvent` | Accessed 2026-12-07 |
| [Removing Effect Dependencies](https://react.dev/learn/removing-effect-dependencies) | Moving values inside, functional updates and stable dependencies | Accessed 2026-12-07 |
| [`useEffect` reference](https://react.dev/reference/react/useEffect) | Signature, dependency comparison, cleanup timing and SSR behavior | Accessed 2026-12-07 |
| [`useLayoutEffect` reference](https://react.dev/reference/react/useLayoutEffect) | Pre-paint measurement and server limitations | Accessed 2026-12-07 |
| [`useSyncExternalStore` reference](https://react.dev/reference/react/useSyncExternalStore) | Subscribe/snapshot contract, cached snapshots, server snapshot and transitions | Accessed 2026-12-07 |
| [`useEffectEvent` reference](https://react.dev/reference/react/useEffectEvent) | Stable 19.2 API, effect-only calls, non-stable identity and dependency exclusion | Accessed 2026-12-07 |
| [`<Activity>` reference](https://react.dev/reference/react/Activity) | Hidden mode cleans up effects while preserving state | Accessed 2026-12-07 |
| [eslint-plugin-react-hooks](https://react.dev/reference/eslint-plugin-react-hooks) | Rules-of-hooks and exhaustive-dependencies enforcement; compiler-powered rules | Accessed 2026-12-07 |

## Version statements used in this skill

- React 18 introduced automatic batching, `useSyncExternalStore`, `useId` and StrictMode effect double-invocation in development.
- React 19.2 made `useEffectEvent` stable and introduced `<Activity>`.
- React 19.3 double-invokes effects in StrictMode during hydration, matching client-rendered roots.
- React Compiler 1.0 (2025-10-07) performs automatic memoization; `useMemo` and `useCallback` remain escape hatches.
- React 16 and 17 do not have the React 18+ effect double-invocation behavior; verify the installed major before assuming it.

## How to use sources

1. Read the installed React major and the lint plugin version first.
2. Prefer the project's data layer over an effect fetch; consult the framework's data documentation before writing one.
3. Do not copy a documentation example as a claim that the project implements it.
4. Do not cite a performance improvement without a project measurement or profile.
5. When documentation and observed behavior disagree, report both and use the tested project behavior as the constraint.

## Related authorities

- Framework data fetching and caching: the detected framework skill and `frontend-data-fetching`.
- Accessibility behavior for focus and dialogs: `frontend-accessibility`.
- Test harness, fake timers and network mocks: `react-testing` and `testing`.
- External store design: `state-management`.
- Component and ref API: `react-components`.
- Rendering and hydration: `react-rendering`.

## Maintenance note

Re-check the effect and external-store sections when React releases a new minor or major, when `eslint-plugin-react-hooks` changes presets, or when the project enables the React Compiler. Record the date and the installed versions with the claim.
