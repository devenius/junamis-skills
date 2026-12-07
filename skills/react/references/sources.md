# React family sources

## When to load this reference

Load when you need to confirm which official page supports a version, rendering, component, hook or security claim, or when recording the evidence behind a review.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [React documentation](https://react.dev/) | Concepts, tutorials, rendering model, component and hook guidance | Accessed 2026-12-07 |
| [React reference](https://react.dev/reference/react) | Exact API signatures, caveats and version notes for hooks and components | Accessed 2026-12-07 |
| [Versioning policy](https://react.dev/community/versioning-policy) | Semver expectations, Latest/Canary/Experimental channels and what counts as a breaking change | Accessed 2026-12-07 |
| [React 19.3 release](https://react.dev/blog/2026/09/09/react-19-3) | Stable View Transitions, Fragment refs, `browser()`, Trusted Types, RSC context rendering | Published 2026-09-09; accessed 2026-12-07 |
| [React 19.2 release](https://react.dev/blog/2025/10/01/react-19-2) | `<Activity>`, `useEffectEvent`, `cacheSignal`, partial pre-rendering, lint v6 | Published 2025-10-01; accessed 2026-12-07 |
| [React Compiler v1.0](https://react.dev/blog/2025/10/07/react-compiler-1) | Automatic memoization, compiler lint rules, React 17+ targeting, memo-hook guidance | Published 2025-10-07; accessed 2026-12-07 |
| [React 19 Upgrade Guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) | Removed legacy APIs, ref-as-prop, ref cleanup, TypeScript changes | Published 2024-04-25; accessed 2026-12-07 |
| [React 19 release](https://react.dev/blog/2024/12/05/react-19) | Actions, `use`, context provider syntax and new form APIs | Published 2024-12-05; accessed 2026-12-07 |
| [React releases](https://github.com/react/react/releases) | Changelog and release history for exact patch behavior | Accessed 2026-12-07 |

## Version statements used in this skill

- React 19.3 is the current stable release described by the official blog on 2026-09-09. This is a documentation fact, not a claim about any project.
- React Compiler 1.0 was released on 2025-10-07 and supports React 17 and later with a configured target and runtime package.
- React 19.2 made `useEffectEvent` stable. It is not available in earlier majors.
- React 19.0 requires the new JSX transform, supports `ref` as a prop, ignores `propTypes`, and removes function-component `defaultProps`.
- React 18 introduced automatic batching, `useSyncExternalStore`, `useId` and development StrictMode effect double-invocation.
- React 17 and earlier do not have those behaviors; treat every use as an explicit upgrade or fallback decision.

## How to use sources

1. Prefer the installed version and the project's own behavior over the latest documentation.
2. When a source describes a feature, record the minimum version and whether the project has it.
3. Do not turn a documentation example into a claim that the project implements it.
4. Do not cite a benchmark, adoption result or performance number unless it comes from the project or a reproducible measurement.
5. When documentation and observed behavior disagree, report both and treat the project's tested behavior as the working constraint.

## What this skill does not source

- Framework-specific routing, caching or deployment conventions: use the framework's documentation and the `nextjs` skill when available.
- Generic accessibility conformance: use `frontend-accessibility` and the relevant W3C/WAI guidance.
- Vendor-neutral state or test strategy: use `state-management` and `testing`.
- Security policy beyond React-specific boundaries: use `security` and the project's authorization design.

## Maintenance note

Re-check the version register when a new React minor or major is released, when the project upgrades, or when a compiler release changes memoization behavior. Record the date of the check and the installed version; do not update a claim from memory.
