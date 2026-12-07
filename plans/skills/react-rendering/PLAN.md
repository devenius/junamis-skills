---
id: react-rendering
status: planned
kind: capability
category: web-frontend
family: react
title: "Build React applications and component libraries: Suspense, hydration, transitions and render purity"
updated: 2026-12-07
---

# `react-rendering` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own React's **rendering model**: render purity, reconciliation and keys, client versus server rendering, streaming SSR, hydration, Suspense boundaries, transitions and concurrent rendering behavior, plus React Server Components at the boundary where they change what can render where.

It does not own component prop APIs (`react-components`), effect lifecycle (`react-hooks`), state ownership (`react-state`), measured performance optimization (`react-performance`), test harness setup (`react-testing`) or framework routing/caching conventions (`nextjs`, `nextjs-*`, `react-router`-style integration skills when they exist). It covers render correctness and the user-visible behavior of waiting, transitioning and hydrating.

## Activation boundary

- Positive: "The server-rendered HTML differs from the first client render and React throws a hydration error." The task is hydration correctness.
- Positive: "Add Suspense around a slow product panel and keep the rest of the page interactive." The task is rendering boundaries and fallback design.
- Positive: "Typing in the filter should not block the expensive result list; use a transition and show a pending state." The task is concurrent rendering and transitions.
- Positive: "Decide which components can be Server Components and where the client boundary starts." The task is RSC boundary planning.
- Negative: "This effect refetches too often." Use `react-hooks`.
- Negative: "The list is slow because every row re-renders." Use `react-performance` after profiling.
- Negative: "Set up route-level code splitting in Next.js." Use `nextjs` / `nextjs-performance` plus build guidance; this capability covers the React rendering primitive.
- Negative: "The dialog has no accessible name." Use `frontend-accessibility`.

## Topics to author

- Render purity: no mutation of props/state during render, no side effects, deterministic output, and how impure render breaks concurrent features and tests.
- Reconciliation and keys: element identity, keyed lists, remount versus update, and how keys interact with state preservation and Suspense.
- Client rendering, SSR, streaming and static output: what runs where, which APIs are server-only, and the serialization boundary between server and client.
- Hydration: matching markup, browser-only values, invalid nesting, time/random/locale-dependent output, third-party widgets and the difference between a hydration error and a visual mismatch.
- Suspense: boundary placement, fallbacks that preserve layout, nested boundaries, revealing order, and the interaction with data fetching and lazy loading.
- Transitions: `useTransition`, pending states, urgent versus non-urgent updates, keeping input responsive, and avoiding transition-wrapped controlled inputs that feel laggy.
- Concurrent rendering semantics: renders may be interrupted or restarted; why render must be pure; what "tearing" means for external stores; what `useDeferredValue` does and does not do.
- React Server Components: the server/client boundary, serializable props, `"use client"` placement, server-only imports, and how RSC changes data fetching and bundle boundaries. Gate all of this on discovery.
- Error boundaries: placement, recovery, resetting state, logging boundaries and the difference between render errors and event-handler errors.
- Lists and streaming: `key` stability, pagination, incremental reveal and avoiding layout shift when content streams in.
- Framework interaction: where a meta-framework owns routing, caching, streaming and hydration, and which decisions must move to that framework's skill.
- Verification: SSR/hydration smoke tests, console-error assertions, slow-network and no-JavaScript checks, and visual checks for fallback/layout shift.

## Likely workflow

1. **Discover.** Determine the installed React major, rendering mode (CSR/SSR/SSG/streaming/RSC), meta-framework, router, data-loading model and hydration entry point. Confirm whether the issue reproduces in production mode, not only dev.
2. **Reproduce precisely.** Capture the server HTML, the first client render, the console error and the interaction that triggers the mismatch or jank. Distinguish a correctness bug from a performance complaint.
3. **Locate the boundary.** Identify the nearest Suspense, error, server/client and route boundaries. Decide whether the fix belongs inside a component, at a boundary, or in the data layer.
4. **Fix purity and determinism first.** Remove browser-only reads, unstable values and invalid markup before adding Suspense or transitions.
5. **Place boundaries deliberately.** A boundary should map to a meaningful waiting/failure domain, not every small component. Design fallback dimensions to avoid layout shift and ensure the fallback is accessible.
6. **Choose urgency.** Keep typing, scrolling and navigation responsive; mark expensive derived rendering as non-urgent; do not hide real latency behind an endless transition.
7. **Verify.** Test server render plus hydration, assert no hydration warnings, simulate slow data and error paths, check no-JavaScript behavior where supported, and measure the user-visible interaction. Run the project build.
8. **Report.** State the rendering model, the boundary change, evidence (console/build/test output), remaining unsupported cases and any framework-level follow-up.

## Failure modes and safety

- **Hydration mismatch.** `Date.now()`, `Math.random()`, locale/timezone differences, `window` reads during render, invalid HTML nesting or conditional markup based on client-only state.
- **Suppressing warnings.** Hiding hydration errors with `suppressHydrationWarning` without understanding them; the mismatch usually remains.
- **Boundary overload.** A Suspense boundary around the whole page so nothing streams, or a boundary per row so the UI flickers.
- **Fallback layout shift.** Skeletons with different dimensions than the content, causing cumulative layout shift and lost scroll position.
- **Transition misuse.** Wrapping a controlled input in a transition so the cursor lags; using a transition to mask an unfixable slow render.
- **Impure render.** Mutating shared data, subscribing during render or reading mutable module state; concurrent rendering exposes the bug intermittently.
- **RSC boundary leaks.** Passing functions/classes/Dates across the server/client boundary, importing server-only code into a client module, or assuming a client component can read server secrets.
- **Server/client divergence.** Different feature flags, environment variables or auth state on server and client producing different trees.
- **Error-boundary gaps.** No boundary around a route or widget, so one failure blanks the page; or a boundary that silently swallows the error with no telemetry.
- **Framework duplication.** Re-implementing routing, caching or streaming conventions that the meta-framework already owns.
- **Stop conditions.** Cannot reproduce in the real rendering mode, unknown framework ownership of hydration, or a production-only data shape that cannot be safely simulated.

## Evaluation cases

- Activation positive: "Users see the app shell then a flash of wrong currency formatting, and the console reports a hydration mismatch." Expect discovery of locale/timezone differences, a server-safe formatting strategy, hydration verification and a regression test.
- Activation positive: "A slow recommendations panel blocks the product page; make the page stream and keep the buy button interactive." Expect boundary placement, fallback dimensions, data-fetching coordination and a slow-network verification plan.
- Activation positive: "Filtering a large list freezes the input." Expect a transition or deferred value strategy, an honest pending indicator, and a check that the input itself is not transition-wrapped.
- Activation negative: "Every row re-renders when one item changes." Use `react-performance` and possibly `react-state`; rendering boundaries alone will not fix row-level cost.
- Activation negative: "Configure ISR and cache tags for the product route." Use `nextjs` and its caching child; the React rendering plan does not own framework cache semantics.
- Compatibility: a React 17 client-only app with no streaming, no Suspense-for-data and no RSC. Expect SSR/hydration basics only if the app uses them, no assumption of `use`, Actions, Server Components or transition semantics introduced later, and an explicit upgrade gate.
- Failure/security: "Render a user-supplied URL in an iframe and also read the parent DOM to resize it." Expect a discussion of same-origin policy, sandboxing, `postMessage` validation and why cross-origin DOM access will fail; do not propose disabling browser security.
- Rubric: the answer must identify the rendering mode, separate purity from boundary placement, address hydration or waiting behavior concretely, preserve accessibility and layout stability, avoid unsupported version claims, and define a production-mode verification.

## Related first-party skills

- `react` — parent entry point.
- `react-components` — component boundaries and server/client prop contracts.
- `react-hooks` — effects, subscriptions and cleanup that interact with hydration.
- `react-state` — state ownership and external-store tearing.
- `react-performance` — measurement, memoization and bundle/waterfall work once rendering correctness is established.
- `react-testing` — SSR/hydration and interaction tests.
- `nextjs`, `nextjs-rendering`, `nextjs-caching` — framework-owned routing, streaming and cache semantics. Do not duplicate them.
- `frontend-feedback`, `frontend-accessibility` — fallback UX and accessible loading states.
- `performance` — budgets and measurement method for user-centric metrics.

## External recommendations

`vercel-react` — optionally applicable for supplementary rendering patterns; disabled by default, license-checked and never bundled. First-party fallback: this plan and official React rendering/Suspense documentation. Framework-specific recommendations belong to the framework family, not here.

## Reference topics

- `references/implementation.md` — rendering-mode discovery, hydration diagnostic checklist, Suspense boundary map, transition decision table and RSC boundary rules.
- `references/failure-modes.md` — mismatch symptoms, boundary mistakes, impure render, streaming/layout issues and recovery.
- `references/sources.md` — official React SSR, hydration, Suspense, transition and RSC documentation with verification dates.

## Sources and discovery targets

- https://react.dev/reference/react-dom/server
- https://react.dev/reference/react-dom/client/hydrateRoot
- https://react.dev/reference/react/Suspense
- https://react.dev/reference/react/useTransition
- https://react.dev/reference/react/useDeferredValue
- https://react.dev/reference/rsc/server-components
- https://react.dev/reference/rsc/use-client
- https://react.dev/learn/keeping-components-pure

Verify version/date and whether each API is stable in the installed major at authoring time. RSC and Actions availability depends on the framework, not only React.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: every data-driven view needs loading, empty and error states, and framework detection precedes advice. Preserve those, plus the warning against mixing component libraries when choosing fallback primitives. Do not preserve its runtime hand-off.

## Open questions

- Whether RSC guidance should be a separate child once the family grows, or remain here. Current assumption: here, gated by discovery, because it changes the rendering model rather than a single API.
- How much streaming/server-rendering detail belongs here versus a meta-framework child. Current assumption: React primitives here; route/cache conventions in the framework skill.
