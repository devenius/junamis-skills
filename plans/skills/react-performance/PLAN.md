---
id: react-performance
status: planned
kind: capability
category: web-frontend
family: react
title: "Build React applications and component libraries: profiling, memoization, waterfalls and bundle size"
updated: 2026-12-07
---

# `react-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own **measured React performance work**: profiling render cost, identifying unnecessary re-renders, fixing request waterfalls and bundle weight, and choosing memoization or virtualization only after evidence. The capability is deliberately diagnostic-first: no optimization is recommended without a measurement, a reproduction and a target.

It does not own generic web performance budgets, Core Web Vitals method or infrastructure-level caching (`performance`, `performance-*`), rendering correctness or hydration bugs (`react-rendering`), state ownership (`react-state`), effect lifecycle (`react-hooks`), or test harness setup (`react-testing`). It covers React-specific cost and the handoff to generic performance skills.

## Activation boundary

- Positive: "The product list takes 900 ms to update after a filter change; profile it and reduce the render cost." The task is measured React render performance.
- Positive: "Our route bundle grew after adding a charting library; find the split point." The task is bundle composition for a React app.
- Positive: "The page makes four sequential requests before showing content." The task is a React data-fetching waterfall.
- Positive: "Decide whether `memo` is justified for this component." The task is evidence-based memoization.
- Negative: "The app hydrates incorrectly." Use `react-rendering`.
- Negative: "Set a 200 KB budget and wire Lighthouse CI." Use `performance` and `devops-ci-cd`; this capability consumes the budget.
- Negative: "The cache is stale after mutation." Use `react-state` or the server-state/framework skill.
- Negative: "This component re-renders because context value identity changes." Use `react-state` to fix ownership; performance work may confirm the impact.

## Topics to author

- Measurement first: React DevTools Profiler, browser performance traces, user-centric marks, production builds, and the difference between development StrictMode behavior and production cost.
- Render cost versus commit cost: what the profiler reports, why "re-rendered" is not automatically "slow", and how to identify wasted work that affects user-visible latency.
- Re-render sources: parent renders, context changes, store selectors, state placement, unstable props and keys that remount subtrees.
- Memoization decision rules: `memo`, `useMemo`, `useCallback`, selector equality and the React Compiler's role; when memoization adds more complexity than it removes.
- Context performance: splitting providers, narrowing consumers, selector-based external stores and avoiding one giant value object.
- List performance: virtualization thresholds, stable row identity, windowing tradeoffs, measurement and accessibility implications (keyboard navigation, screen-reader counts, focus retention).
- Code splitting: route-level and component-level boundaries, lazy loading, preloading, error/loading states and the cost of too many chunks.
- Bundle analysis: source maps, duplicate dependencies, barrel files, icon/library imports, server-only code leaking into the client and framework-specific bundle boundaries.
- Data waterfalls: parent/child fetch sequencing, parallelization, server rendering, Suspense-enabled fetching, cache reuse and prefetching on intent.
- Interaction responsiveness: long tasks, transitions, deferred values, input latency and the difference between initial load and interaction cost.
- Measurement hygiene: warm caches, representative devices/networks, variance, before/after runs and avoiding benchmark claims from a single sample.
- Regression prevention: budgets, CI checks, profiler scenarios and a rollback plan for optimizations that change behavior.

## Likely workflow

1. **Discover.** Record React/framework versions, rendering mode, build tool, existing budgets and the exact user scenario. Confirm the problem is React-layer cost rather than network, server or third-party script cost.
2. **Reproduce and measure.** Capture a baseline with the profiler and a browser trace in a production build. Name the metric and the target, for example interaction latency for one filter action.
3. **Locate the cost.** Determine whether it is render, commit, layout/paint, network waterfall, bundle parse or a third-party script. Attribute it to specific components or requests.
4. **Choose the smallest fix.** Prefer state placement and composition over memoization; parallelize requests before adding caching; split the largest genuinely optional bundle.
5. **Implement one change at a time.** Keep behavior and accessibility identical. For virtualization, verify focus, keyboard and screen-reader behavior.
6. **Re-measure.** Use the same scenario and environment. Report the delta with variance and avoid overclaiming from one run.
7. **Guard.** Add a test or budget that would catch regression, and document the tradeoff (complexity, bundle, memory, accessibility).
8. **Report.** State baseline, change, measured result, remaining bottleneck, unverified environments and rollback.

## Failure modes and safety

- **Optimizing blind.** Adding `memo`/`useMemo` everywhere, increasing complexity and bundle size without evidence.
- **Wrong layer.** Treating a server/database/network problem as a React render problem, or optimizing a component that is not on the critical path.
- **Profiling the wrong build.** Using development mode, React DevTools overhead or an unrepresentative device and drawing production conclusions.
- **Memoization bugs.** Stale values from incorrect dependency arrays, or memoizing a component that receives new object/function props every render.
- **Context churn.** A provider value recreated each render, defeating memoization and re-rendering all consumers.
- **Virtualization regressions.** Losing focus, breaking find-in-page, hiding content from assistive technology or making keyboard navigation unpredictable.
- **Over-splitting.** Hundreds of tiny chunks causing request overhead and poor caching; or splitting a critical-path component and worsening loading.
- **Waterfall denial.** Fetching in child effects that cannot start until the parent renders, or serializing independent requests.
- **Benchmark fiction.** Presenting a single local run as a guaranteed improvement, or citing numbers from a different app/hardware.
- **Stop conditions.** No reproducible scenario, no production build available, or a performance target that conflicts with an accessibility or correctness requirement without owner approval.

## Evaluation cases

- Activation positive: "Filtering a 5,000-row table blocks typing for ~1 s; profile and fix it without losing keyboard access." Expect a baseline, a render/commit diagnosis, state placement or deferred rendering, virtualization only if justified, and a focus/keyboard verification plan.
- Activation positive: "Our dashboard loads four widgets sequentially; each waits for the previous one." Expect identification of the waterfall, parallel or independent fetching, Suspense boundary design and a measured before/after plan.
- Activation positive: "The settings bundle includes the entire charting library on every route." Expect bundle analysis, a route/component split, loading/error behavior and a check that server-only code is not shipped.
- Activation negative: "Hydration mismatch on the date column." Use `react-rendering`; performance tools will not fix correctness.
- Activation negative: "Set our LCP budget and alerting." Use `performance` and `devops-*`; this capability can consume the budget but does not own it.
- Compatibility: a React 17 SPA with `React.memo`, `shouldComponentUpdate` and a legacy bundler. Expect version-valid advice, no assumption of automatic batching, transitions, Server Components or compiler-driven memoization, and an explicit upgrade decision before using newer primitives.
- Failure/security: "Disable the accessibility tree for the virtualized list to make it faster." Expect refusal, an explanation of the accessibility cost, and an alternative that preserves semantics (windowing with correct ARIA and focus management).
- Rubric: the answer must establish a baseline, attribute cost to a layer, choose the least invasive fix, preserve behavior and accessibility, re-measure with a stated method, and avoid fabricated or unverifiable numbers.

## Related first-party skills

- `react` — parent entry point.
- `react-rendering` — correctness of Suspense, transitions and hydration before optimization.
- `react-state` — state placement and context ownership that cause re-renders.
- `react-hooks` — effect and subscription churn.
- `react-components` — composition that avoids unnecessary work.
- `react-testing` — profiler scenarios and regression tests.
- `performance` and `performance-*` — budgets, Core Web Vitals method and measurement infrastructure. This plan must not duplicate them.
- `frontend-accessibility` — constraints for virtualization, focus and reduced motion.
- `devops-ci-cd` — wiring bundle/performance checks into CI.

## External recommendations

`vercel-react` — optionally applicable for supplementary profiling patterns; disabled by default, license-checked and never bundled. First-party fallback: this plan and official React profiling documentation.

## Reference topics

- `references/implementation.md` — profiling protocol, re-render diagnostic table, memoization decision tree, bundle/waterfall checklist and measurement report template.
- `references/failure-modes.md` — false optimizations, context churn, virtualization regressions, waterfall mistakes and rollback.
- `references/sources.md` — official React profiler, memo, transition and bundle guidance with verification dates.

## Sources and discovery targets

- https://react.dev/learn/react-developer-tools
- https://react.dev/reference/react/memo
- https://react.dev/reference/react/useMemo
- https://react.dev/reference/react/useCallback
- https://react.dev/reference/react/useTransition
- https://react.dev/learn/render-and-commit
- https://web.dev/ (generic web performance method; defer budgets to `performance`)
- The project's bundler analyzer and framework build output.

Verify version/date at authoring time. Tool names and profiler behavior can change; use the installed toolchain's documentation.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: responsive behavior must be checked at realistic widths, and data-heavy views need loading/empty/error states. Preserve these as constraints on optimization; do not carry its runtime hand-off or hardcoded breakpoint claims.

## Open questions

- How much generic Core Web Vitals content to include. Current assumption: only the React-layer attribution and handoff; budgets stay in `performance`.
- Whether React Compiler guidance should be a separate sub-topic or gated discovery note. Current assumption: gated note plus decision table, since compiler adoption is project-specific.
