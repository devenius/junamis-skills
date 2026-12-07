# React state sources

## When to load this reference

Load when a claim depends on a React version or a specific documentation page, when recording evidence for a state-ownership review, or when checking which source supports a reducer, context, `useSyncExternalStore` or batching statement.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [Managing State](https://react.dev/learn/managing-state) | State structure, lifting, preservation and reset, reducer and context overview | Accessed 2026-12-07 |
| [Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure) | Avoiding duplicated and derived state, grouping related values, controlled/uncontrolled decisions | Accessed 2026-12-07 |
| [Sharing State Between Components](https://react.dev/learn/sharing-state-between-components) | Lifting state to the closest common owner, controlled and uncontrolled components | Accessed 2026-12-07 |
| [Extracting State Logic into a Reducer](https://react.dev/learn/extracting-state-logic-into-a-reducer) | Action design, pure reducers, `useReducer` and lazy initialisation | Accessed 2026-12-07 |
| [Passing Data Deeply with Context](https://react.dev/learn/passing-data-deeply-with-context) | Context as dependency injection, provider placement, alternatives to context | Accessed 2026-12-07 |
| [`useReducer` reference](https://react.dev/reference/react/useReducer) | Exact signature, lazy init argument, caveats | Accessed 2026-12-07 |
| [`useSyncExternalStore` reference](https://react.dev/reference/react/useSyncExternalStore) | Subscribe/snapshot contract, cached snapshots, server snapshot, transition caveat | Accessed 2026-12-07 |
| [Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects) and [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect) | When an effect is and is not required; derived data in render | Accessed 2026-12-07 |
| [React Versions](https://react.dev/versions) | Current release, version history and channel policy | Latest 19.3, released 2026-09-09; accessed 2026-12-07 |
| [React 19.3 release](https://react.dev/blog/2026/09/09/react-19-3) | Stable features and changes in 19.3 | Published 2026-09-09; accessed 2026-12-07 |
| [React Compiler v1.0](https://react.dev/blog/2025/10/07/react-compiler-1) | Automatic memoisation, compiler lint, React 17+ targeting | Published 2025-10-07; accessed 2026-12-07 |

## Version statements used in this skill

- React 19.3 is the current stable release described by the official blog on 2026-09-09. This is a documentation fact, not a claim about any project.
- React 19.2 made `useEffectEvent` stable and introduced `<Activity>`. React 19.3 adds `browser()` and Fragment refs.
- React 19.0 supports `ref` as a prop and `<Context value>`; the new JSX transform is required and function-component `defaultProps` is removed.
- React 18 introduced automatic batching, `useSyncExternalStore`, `useId` and development StrictMode effect double-invocation.
- React 17 and earlier do not have those behaviours. Treat each use as an explicit upgrade or fallback decision.
- React Compiler 1.0 was released 2025-10-07 and supports React 17 and later with a configured target and runtime package.

## Claim to source map

| Claim in this skill | Source | Guard |
|---|---|---|
| Derived values should be computed during render, not stored | *Choosing the State Structure* | Applies to all supported React majors |
| Lifting should go to the closest common owner | *Sharing State Between Components* | Do not lift to a global store by default |
| Reducers must stay pure | *Extracting State Logic into a Reducer* | No time, randomness, I/O or mutation inside the reducer |
| Context should fail loudly when a provider is missing | *Passing Data Deeply with Context* | Default to `null` and throw from the hook |
| `<Context value>` needs React 19 | *React 19 release* | Use `<Context.Provider>` on 18 and earlier |
| `useSyncExternalStore` requires a cached snapshot | `useSyncExternalStore` reference | Supply `getServerSnapshot` for SSR |
| Automatic batching is React 18+ | *React Versions* | Do not assume it on React 17 |
| Compiler memoisation is not a correctness fix | *React Compiler v1.0* | Confirm the compiler is enabled before relying on it |

## How to use sources

1. Prefer the installed version and the project's observed behaviour over the latest documentation.
2. When a source describes a feature, record the minimum version and whether the project has it.
3. Do not turn a documentation example into a claim that the project implements it.
4. Do not cite a benchmark or performance number unless it comes from the project or a reproducible measurement.
5. When documentation and observed behaviour disagree, report both and treat the tested project behaviour as the working constraint.

## What this skill does not source

- Vendor-neutral store selection, persistence policy or multi-tab transport: use `state-management`.
- Effect lifecycle mechanics, cleanup and custom hooks: use `react-hooks`.
- Suspense, transitions, hydration and server/client rendering: use `react-rendering`.
- Measured re-render and selector cost: use `react-performance`.
- Test harness setup: use `react-testing`.
- Security policy and authorization beyond the React boundary: use `security` and the project's authorization design.

## Maintenance note

Re-check this table when React publishes a minor or major release, when the project upgrades, or when a compiler release changes memoisation behaviour. Record the installed version and the date of the check; do not update a claim from memory.

## Sources

- React documentation, *Managing State*, *Choosing the State Structure*, *Sharing State Between Components*, *Extracting State Logic into a Reducer*, *Passing Data Deeply with Context*, *Synchronizing with Effects* and *You Might Not Need an Effect*, accessed 2026-12-07: https://react.dev/learn/managing-state
- React reference, `useReducer` and `useSyncExternalStore`, accessed 2026-12-07: https://react.dev/reference/react/useReducer and https://react.dev/reference/react/useSyncExternalStore
- React, *React Versions* (latest 19.3, released 2026-09-09), accessed 2026-12-07: https://react.dev/versions
- React, *React 19.3* (published 2026-09-09), accessed 2026-12-07: https://react.dev/blog/2026/09/09/react-19-3
- React, *React Compiler v1.0* (published 2025-10-07), accessed 2026-12-07: https://react.dev/blog/2025/10/07/react-compiler-1
