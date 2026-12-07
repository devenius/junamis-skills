---
name: react-performance
description: "Profile and reduce measured React render, commit, bundle and data-loading cost. Use when an interaction is slow, a route bundle grows, requests waterfall, or memoization is proposed. Starts from a reproducible scenario and baseline; does not own Core Web Vitals budgets, rendering correctness or test strategy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react
  category: web-frontend
  kind: capability
---

# React performance

React optimization is an evidence task, not a refactor style. A component that re-renders is not automatically slow; a re-render that delays typing, blocks a transition or inflates a route bundle is.

## Purpose and activation

Activate when the task is to:

- explain why a React interaction, route transition or initial view is slow and reduce the cost;
- decide whether `memo`, `useMemo`, `useCallback`, a transition, virtualization or code splitting is justified;
- find the split point for a route or component bundle that grew;
- remove a request waterfall caused by component structure or effect-based fetching;
- validate that a proposed optimization actually improved a named metric.

Outcome: a baseline, an attributed cost, the smallest behavior-preserving change, a re-measurement using the same method, and a regression guard or a stated gap.

## When not to use

- The page hydrates incorrectly, renders inconsistent markup or has a Suspense correctness bug: use `react-rendering`.
- Re-renders come from state ownership, context design or an external store contract: use `react-state` to change ownership; return here to confirm user-visible impact.
- Effects reconnect, loop or leak: use `react-hooks`.
- The task is to set a budget, choose Core Web Vitals thresholds or wire CI alerts: use `performance` and `performance-budgets`; this skill consumes the budget.
- The cost is server, database, queue, CDN or a third-party script: use `performance-profiling` (planned) or the owning backend skill. React tools will not attribute it correctly.
- The task is to build the test harness: use `react-testing`.
- A correctness, security or accessibility bug is the real cause: fix that first; do not trade it for speed.

## Project discovery

Record these before editing:

1. **Versions and mode.** `react`, `react-dom`, framework, bundler, Node and browser. Read manifests and lockfiles. Note whether the app is client-rendered, server-rendered, statically generated or hybrid, and whether React Compiler is enabled.
2. **Scenario and metric.** The exact route, user action, data volume and device. Name one primary metric, such as keystroke-to-paint latency, filter-to-results time, route JS bytes or request start times.
3. **Existing evidence.** RUM, Web Vitals, traces, React DevTools captures, bundle reports, budgets, prior performance reviews. Record window, environment and commit.
4. **Build and tools.** Production build command, analyzer, profiling-build support, test runner, browser version, CPU/network throttling available.
5. **Constraints.** Approval for production profiling, PII in traces, representative data, change freeze, accessibility requirements for lists and animation.
6. **Acceptance criteria.** Target or explicit `unset`, allowed variance, who approves the tradeoff, and the rollback path.

If no reproducible scenario exists, create one before optimizing. A profile of an unreproducible state is anecdote.

## Workflow

1. **Reframe the complaint as a measurement.** "The list is slow" becomes "typing in the filter input takes 900 ms before the fifth character appears on a mid-range laptop with 5,000 rows". Include the commit and build type.
2. **Build a production baseline.** Use the project's production build. Run the scenario at least three times and record median plus range. Keep the raw trace, profile or bundle report. Do not compare a dev build with a production target.
3. **Attribute the cost to a layer.** Use a browser Performance trace to separate script/render, style/layout, paint, network and third-party work. Use React DevTools Profiler or React Performance tracks to attribute within React.
4. **Name the mechanism.** Parent re-render, context identity, store selector, state placement, unstable key, expensive render, commit/layout, bundle parse, request waterfall or interaction scheduling. "Too many renders" is not a mechanism.
5. **Choose the smallest fix.** Prefer composition and state placement, then deferred rendering, then memoization, then virtualization or splitting. Make one change at a time.
6. **Preserve behavior and accessibility.** Keep DOM semantics, focus, keyboard order, announcements and visible states. Re-run functional and accessibility checks after the change.
7. **Re-measure with the same method.** Same commit baseline, build, device, throttling, data and cache state. Report the delta with spread, not a single best run.
8. **Guard and report.** Add a budget, test or trace scenario that would catch regression where it is stable enough. State the remaining bottleneck, unverified environments and rollback.

### Measurement protocol

- React DevTools Profiler overhead changes absolute timing. Use it to find components and causes; use a browser trace for user-visible latency.
- `<Profiler>` reports `actualDuration`, `baseDuration`, `phase`, `startTime` and `commitTime`. A large gap between `actualDuration` and `baseDuration` suggests memoization is avoiding work; it does not prove the work matters to users.
- Profiling instrumentation is disabled in production by default. To profile a production-like build, alias `react-dom/client` to `react-dom/profiling` at build time (React 19.x); the build is slower and must not ship as the normal artifact.
- Record with CPU throttling and a network profile that match the reported users. State the multiplier, device and browser.
- Add `performance.mark()`/`performance.measure()` around the interaction when you need a stable user-centric number; keep names and units in the report.

### Symptom to first check

| Symptom | First check | Likely smallest fix |
|---|---|---|
| Whole list re-renders per keystroke | Profiler ranked view; input trace | Colocate filter state, defer the expensive list, then virtualize if DOM cost remains |
| Every consumer updates on one field | Context value identity or store selector | Split providers, narrow consumers, stabilize selector output |
| Large JS on every route | Bundler analyzer or build stats | Route-level split, remove duplicate or barrel imports, lazy-load optional UI |
| Content waits on four sequential requests | Network waterfall | Start independent requests together, move fetching to a loader/server boundary, prefetch on intent |
| Click is slow but React render is small | Long task, layout, paint, third party | Hand off to the owning layer; do not memoize blindly |
| Fast after first load, slow on entry | Bundle parse, hydration, cache miss | Split, preload, cache, reduce client-only work |

### Decision points

- **Render, commit, paint or network?** The fix differs. Confirm the layer before choosing an API.
- **State placement or memoization?** Move state down or pass `children` before wrapping components in `memo`.
- **Manual memo or compiler?** If React Compiler is enabled and passing, add manual memoization only for a measured case it misses. Do not enable the compiler and rewrite memoization in the same change.
- **Virtualize or simplify?** Virtualization wins only when mounted DOM and render cost dominate. Pagination, windowing or a smaller initial data set is often simpler and more accessible.
- **Split or keep?** Split code that is optional for the first interaction. Keep critical-path UI in the initial chunk.
- **Transition or make work cheaper?** `startTransition` and `useDeferredValue` improve responsiveness by deprioritizing work; they do not reduce total work. Use them when input must stay responsive, not as a substitute for a bad algorithm.
- **Optimize now or roll back?** If the change harms accessibility or correctness, revert and report the tradeoff.

### Memoization rules

1. Measure the component and its props first. If render cost is below noise or not on the critical path, stop.
2. `memo` uses `Object.is` per prop by default. It helps only when props are stable and the subtree is expensive; a new object, array or inline function each render defeats it.
3. `useMemo` fits an expensive pure calculation or a value whose identity is a contract for a memoized child or effect dependency. Do not wrap trivial arithmetic.
4. `useCallback` fits a function passed to a memoized child or used as a dependency. It does not make the function itself faster.
5. A custom `arePropsEqual` can hide bugs and stale renders. Require a test for every field the component reads.
6. Use stable domain IDs as keys. Index keys remount rows on reorder and destroy focus and local state.
7. In React 19.x, React Compiler performs automatic memoization when the Rules of React hold. Manual memoization remains valid and is still needed in uncompiled code.

### Lists, context and splitting

- **Lists.** Measure mounted row count, render duration and scroll responsiveness. Virtualize only if the list is the bottleneck. Preserve table/grid semantics, `aria-rowcount`/`aria-rowindex` where applicable, keyboard navigation, focus after scroll and an accessible way to reach content that find-in-page cannot see.
- **Context.** Split a large provider by update frequency. Memoize the provider value, and prefer passing `children` through so unchanged subtrees do not re-render. For external stores, select the smallest slice and return a stable snapshot.
- **Bundles.** Inspect the initial route payload, duplicate dependencies, barrel files, icon imports, source maps and server-only code. Verify that splitting adds loading and error states and does not push critical UI behind a second round trip.
- **Waterfalls.** Fetch independent data together at the highest sensible boundary. Avoid child effects that cannot start until the parent renders. Use Suspense boundaries to reveal independent regions without blocking the shell.

## Correctness, accessibility, security and operations

**Correctness.** Keep observable behavior identical unless the task explicitly changes it. After each optimization, run the functional tests and the same scenario. Confirm that memoization does not serve stale values, transitions do not drop input, and virtualization does not lose selection or unsaved edits.

**Accessibility.** Optimization must not remove semantics or focus management. Virtualized and deferred UI needs keyboard testing, accessible names, announcements for asynchronous results, and focus retention. Respect reduced-motion preferences when transitions animate. Never hide interactive content from assistive technology to reduce work.

**Security.** Profiles, traces and bundle reports can contain tokens, personal data, internal URLs or source. Collect the minimum, restrict access and delete artifacts on a stated schedule. Do not publish source maps or production profiles without approval. Do not weaken CSP, Trusted Types, authorization or rate limits to gain speed; React 19.3 passes Trusted Types objects through supported sinks.

**Operations.** Define rollback before deploying. Monitor the user-facing metric and error rate after release, not only the synthetic run. Keep budgets and regression checks version-pinned; a flaky gate gets disabled and stops protecting anything.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Optimizing without a baseline | Stop, reproduce the scenario, capture a production baseline, then restart at attribution |
| Profiling a development build | Rebuild in production or a profiling build, repeat, discard the earlier numbers |
| `memo`/`useMemo` added everywhere | Revert to the measured hot path; keep only memoization with a named cost and stable props |
| Memoizing unstable props | Stabilize at the source or remove the memo; verify with a render count and behavior test |
| Context value recreated each render | Split the provider, memoize the value, or move consumers to a selector-based store |
| Virtualization breaks focus or screen readers | Revert, restore semantics and focus management, or choose pagination; re-test keyboard-only |
| Over-splitting into many chunks | Merge critical chunks, preload intentional splits, measure request count and cache behavior |
| Waterfall denied | Trace request start times; parallelize independent work or move fetching to a boundary that can start earlier |
| Single-run benchmark presented as truth | Re-run at least three times, report median and range, mark a delta inside noise inconclusive |
| Accessibility traded for speed | Refuse the change, explain the user impact, and offer a semantics-preserving alternative |
| Blocked or unverified work | State what could not be measured, why, the missing approval or environment, and what remains unknown |

## Verification and completion criteria

Use project-native commands and keep artifacts:

- Production build: the project's build command; record artifact location, bundler and React versions.
- Bundle: the project analyzer or emitted chunk stats; record compressed size (state gzip or brotli), route scope and largest contributors.
- Profile: React DevTools capture or `<Profiler>`/Performance trace; record scenario, run count, median/range, throttling and commit.
- Behavior: focused functional tests, then the project's full test and type-check commands.
- Accessibility: keyboard walkthrough of the optimized region plus the project's automated checks; record what was manual.
- Regression: an existing budget/gate observed on a real run, or a labelled proposal that has not run.

Complete when:

- the baseline and result use the same scenario, build and environment;
- the cost is attributed to a layer and a specific component, request or chunk;
- one change explains the delta, with spread and a stated noise floor;
- behavior, focus, keyboard access and announcements are unchanged or explicitly re-approved;
- the report contains evidence paths, remaining bottleneck, rollback and unverified environments;
- no number was invented and no unrun check is claimed as passed.

## Related first-party skills

Load only what the task needs. This capability is independently usable and does not require the whole React family.

- `react` — family entry point when the task is broad or the framework is not yet identified.
- `react-rendering` — hydration, Suspense and render-purity correctness before optimization.
- `react-state` — state placement, context ownership and external-store selectors that cause re-renders.
- `react-hooks` — effect churn, subscriptions and cleanup that distort measurements.
- `react-components` — composition boundaries that avoid unnecessary work.
- `react-testing` — deterministic regression scenarios and accessibility assertions.
- `performance` and `performance-budgets` — metric definition, budgets and comparison method. Use them for thresholds and CI gates; this skill owns React-layer attribution.
- `frontend-accessibility` — keyboard, focus and screen-reader constraints for virtualized or animated UI.
- `frontend-performance` (planned) — generic browser, image and hydration optimization when the cost is outside React.
- `devops-ci-cd` (planned) — wiring bundle or trace gates into CI. Report the gap if it is unavailable.

## External recommendations

None for this capability. The React family records an optional `vercel-react` recommendation; do not load or bundle it for a performance task unless the user explicitly opts in, its license is checked and its version matches the project. First-party fallback: this skill, its references and the official React documentation.

## Sources

- React, *React Versions* (latest 19.3; React 19.3 released 2026-09-09; checked 2026-12-07): https://react.dev/versions
- React, *`<Profiler>`* (checked 2026-12-07; production profiling build and `onRender` fields): https://react.dev/reference/react/Profiler
- React, *React Performance tracks* (checked 2026-12-07; development and profiling builds only): https://react.dev/reference/dev-tools/react-performance-tracks
- React, *`memo`*, *`useMemo`*, *`useCallback`* (checked 2026-12-07; `Object.is`, compiler note and cache caveats): https://react.dev/reference/react/memo
- React, *`useTransition`* and *`useDeferredValue`* (checked 2026-12-07; pending state, interruptible background render): https://react.dev/reference/react/useTransition
- React, *React Compiler* and *Introduction* (compiler v1.0 announced 2025-10-07; docs checked 2026-12-07): https://react.dev/learn/react-compiler
- React, *React 19.3* (2026-09-09; Trusted Types and transition changes; checked 2026-12-07): https://react.dev/blog/2026/09/09/react-19-3
- npm registry, `react` and `react-dom` latest `19.3.1` (checked 2026-12-07): https://registry.npmjs.org/react/latest
- Chrome DevTools, *Performance panel* documentation (checked 2026-12-07; trace, throttling and long tasks): https://developer.chrome.com/docs/devtools/performance

Version-dependent note: profiler fields, compiler behavior, transition semantics and browser tooling change by major. Re-check the installed version before applying an API or claiming a result.

## Reference map

- `references/implementation.md` — profiling protocol, re-render diagnostic table, memoization decision tree, list/context/bundle/waterfall checklists and a measurement report template. Load when planning or reviewing the work.
- `references/failure-modes.md` — false optimizations, virtualization and waterfall regressions, unsafe profiling, rollback and blocked-work reporting. Load when a change misbehaves or a result is contested.
- `references/sources.md` — verified facts, version gates and citation format for React 19.x and tooling. Load when a claim depends on a version or date.
