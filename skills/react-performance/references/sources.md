# React performance sources

## When to load this reference

Load when a recommendation depends on a React or tooling version, when a profile field needs a definition, or when writing a dated evidence record.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| Latest React docs version | 19.3 | https://react.dev/versions |
| React 19.3 release date | 2026-09-09 | https://react.dev/blog/2026/09/09/react-19-3 |
| Latest `react` and `react-dom` on npm | 19.3.1 | https://registry.npmjs.org/react/latest |
| React Compiler v1.0 announcement | 2025-10-07 | https://react.dev/blog/2025/10/07/react-compiler-1 |
| `<Profiler>` instrumentation in production | Disabled by default; opt in with a profiling build | https://react.dev/reference/react/Profiler |
| Profiling build alias | `react-dom/client` -> `react-dom/profiling` at build time | https://react.dev/reference/dev-tools/react-performance-tracks |
| `onRender` arguments | `id`, `phase`, `actualDuration`, `baseDuration`, `startTime`, `commitTime` | https://react.dev/reference/react/Profiler |
| `memo` default comparison | `Object.is` per prop | https://react.dev/reference/react/memo |
| `useMemo`/`useCallback` comparison | `Object.is` per dependency; cache may be discarded | https://react.dev/reference/react/useMemo |
| React Compiler effect | Automatic memoization of components and values when Rules of React hold | https://react.dev/learn/react-compiler/introduction |
| Transition behavior | `startTransition` marks non-urgent updates; `isPending` exposes pending state | https://react.dev/reference/react/useTransition |
| Deferred value behavior | Renders stale value first, then interruptible background render; does not prevent requests | https://react.dev/reference/react/useDeferredValue |
| Performance tracks availability | Development and profiling builds only; server tracks development only | https://react.dev/reference/dev-tools/react-performance-tracks |
| React 19.3 Trusted Types | React passes Trusted Types objects through supported sinks | https://react.dev/blog/2026/09/09/react-19-3 |

All items above were checked on 2026-12-07. A release announcement date is not the same as the documentation update date; cite the page and the check date separately when precision matters.

## Version gates

- **React 18 and earlier.** Automatic batching is available from 18 but not 17; `useTransition`, `useDeferredValue` and concurrent rendering do not exist before 18. `memo`, `useMemo` and `useCallback` exist earlier with the same identity rules. Do not recommend a transition API to a React 17 project without an upgrade decision.
- **React 19.x.** `act` should be awaited in its async form; the sync form is deprecated in the documentation. `react-dom/test-utils` is no longer the recommended test entry.
- **React Compiler.** A project may enable it incrementally or not at all. Compiler output changes what manual memoization is worth; discover the configuration before advising. The compiler requires the Rules of React; code that mutates props or reads mutable externals during render is a correctness problem first.
- **Bundler and framework.** Profiling-build alias support, chunk reporting, source-map handling and server/client boundaries are framework-specific. Read the installed framework configuration rather than assuming a bundler feature.
- **Browser tooling.** Performance panel tracks and CPU throttling options change by browser version. Record the browser and version with the trace.

## Interpreting a claim

Use this order:

1. State the scenario, commit, build mode, device and data.
2. Name the metric and unit.
3. Name the evidence type and path.
4. Report run count, median and range.
5. Separate attribution from the user-facing result.
6. State what remains unverified.

A citation supports a definition or an API behavior. It does not turn a local profile into a guarantee for another application.

## Citation format

```text
React, "<page title>" (checked YYYY-MM-DD; version if stated): <url>
```

For npm versions:

```text
npm registry, <package> latest <version> (checked YYYY-MM-DD): <url>
```

## Related first-party sources

- `performance-budgets` defines budget records, comparison statuses and CI gate patterns. Use it instead of inventing a threshold here.
- `performance` defines the general measurement method, run counts and reporting statuses. Use it when the metric is not React-specific.
- `frontend-accessibility` owns the accessibility standard for virtualized and animated interfaces.
- `devops-ci-cd` (planned) owns CI wiring and deployment gates. If it is unavailable, describe the proposed gate and mark it untested.
