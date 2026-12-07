---
name: react
description: "Use for broad or mixed React work that spans more than one concern: planning a feature across components, state, effects and rendering; choosing between SPA, streaming SSR, React Server Components and client components; reviewing a React feature end to end; or deciding which React capability applies. Acts as the React family entry point, discovers the installed versions and rendering model first, then selects the smallest useful set of children instead of loading all six."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react
  category: web-frontend
  kind: framework
---

# React

## Purpose and activation

Plan and review React work at the level where component API, state ownership, effect lifecycle, rendering boundaries and verification meet. The family exists to prevent the common failure where each concern is fixed locally and the resulting feature has duplicated state, leaking effects, an unstable server/client boundary and no test that proves the user-visible outcome.

The outcome is a scoped React design or change with a named rendering model, an ownership map, the minimum set of React capabilities, one vertical slice including loading/empty/error/unauthorized paths, and verification that matches the project's real toolchain.

Activate when:

- a request names React but not a specific concern ("build the settings area", "our React app is hard to change");
- several concerns interact (component API, server data, client state, Suspense, tests);
- you must choose between a meta-framework, an SPA build, streaming SSR, RSC or a hybrid;
- you are reviewing an existing React feature before release;
- the same symptom could belong to effects, state ownership, rendering or component identity.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a narrow bug.

## When not to use

- Effect dependencies, cleanup, refs or custom hooks are the subject: use `react-hooks`.
- Prop contracts, composition, keys, controlled inputs or component identity are the subject: use `react-components`.
- State ownership, reducers, context or external stores are the subject: use `react-state`.
- Suspense, hydration, transitions, RSC boundaries or render purity are the subject: use `react-rendering`.
- A measured render, waterfall or bundle problem exists: use `react-performance`.
- Test harness, async assertions or accessibility test strategy are the subject: use `react-testing`.
- Generic layout, navigation, forms, feedback or design-system method belongs to `frontend` and `frontend-*`.
- Routing, caching and deployment conventions owned by a meta-framework belong to `nextjs` or the detected framework skill.
- Vendor-neutral store or server-state selection belongs to `state-management`.
- React Native is out of scope for this family; use a mobile-specific skill when one exists.

## Project discovery

Establish these before giving version-specific advice. Record the evidence, not a memory of "current React".

| Area | Evidence to collect |
|---|---|
| React versions | `node -p "require('react/package.json').version"` and the same for `react-dom`; confirm the resolved version in the lockfile and with `pnpm why react react-dom` (or the package-manager equivalent). Note canary, RC, vendor-pinned or duplicate copies. |
| Rendering model | SPA, static export, streaming SSR, RSC, or hybrid. Look for `'use client'` and `'use server'` directives, a `react-server` condition, server entry points and hydration calls. |
| Framework | Meta-framework and major version; who owns routing, data loading, caching, mutations and deployment. Do not restate framework conventions here. |
| Compiler | `babel-plugin-react-compiler` (or framework compiler setting) and the configured target. Record whether memoization is already automatic. |
| Data and state | Router, server cache, client store, form library, URL state. Identify the existing source of truth for filters, pagination and session data. |
| UI system | Component library, styling approach, tokens, icon and form primitives. Do not introduce a second library. |
| Toolchain | TypeScript, package manager, build tool, test runner, accessibility tooling, Node version and the exact check commands CI enforces. |
| Conventions | File/feature layout, naming, import boundaries, generated types, lint rules, and the two or three nearest existing features. |
| Acceptance | The observable outcome and the evidence that proves it: a recorded interaction, a passing test, a build artifact, a hydration smoke check. |

If the React major or rendering model cannot be established, stop before recommending APIs. Report the missing evidence instead of guessing.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user, and how it will be observed.
2. **Discover the stack.** Complete the table above. Capture a baseline check result on the unmodified tree.
3. **Classify the work.** Greenfield feature, change to an existing feature, review, migration, performance investigation or incident. Name the single outcome that defines done.
4. **Map ownership and boundaries.** For each piece of data, name the owner and lifetime: server cache, URL/search params, form, component, lifted parent, context or external store. Mark the server/client, Suspense and error boundaries the change touches.
5. **Select minimally.** Use the child table below. For each child, record why it is needed; for each adjacent child, record why it is not. A narrow task loads one child and at most one cross-domain skill.
6. **Plan one vertical slice.** Include loading, empty, error, unauthorized and success paths; include the mutation or navigation that proves the design.
7. **Decide under project constraints.** Prefer the existing convention. When recommending a newer API, state the minimum version, migration cost, interop with the current tree and fallback.
8. **Implement or review, then verify.** Keep the change scoped. Run project-native type, lint, test and build commands plus one task-specific scenario. Report evidence, unverified assumptions and residual risk.

### Child selection

All six children are independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `react-components` | Prop contract, composition, controlled/uncontrolled inputs, keys/identity, refs or component boundaries shape the task. | The question is why an effect runs or how state is owned. | `react-hooks`, `react-state` |
| `react-hooks` | Effect purpose, dependencies, cleanup, cancellation, subscriptions, refs or custom hooks are central. | The symptom is really wrong state ownership or a rendering boundary. | `react-state`, `react-rendering` |
| `react-state` | Choosing state ownership, deriving instead of storing, reducers, context splitting or an external-store adapter. | The component API or effect lifecycle is the real subject. | `react-components`, `react-hooks` |
| `react-rendering` | Suspense, transitions, hydration, streaming, RSC boundaries, render purity or client-only rendering. | The app is a plain client SPA with no boundary or hydration concern. | `react-components` |
| `react-performance` | A measured render, waterfall, interaction or bundle problem exists, or a budget must be verified. | No profile or budget evidence exists. | Fix correctness first; then measure |
| `react-testing` | Component behavior, integration, async UI, accessibility assertions or test harness design is central. | Existing tests already prove the change and no new level is needed. | Run the project's existing tests |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `frontend` / `frontend-*` for layout, navigation, forms, feedback, accessibility method or design-system governance.
- `typescript` for non-trivial prop, hook, reducer or event typing. Do not repeat language mechanics.
- `state-management` when the question is vendor-neutral store or server-state choice; `react-state` owns the React integration.
- `testing` for strategy, fixtures, mocking policy or CI; `react-testing` owns the React harness.
- `performance` when budgets or measurement method are involved; `react-performance` owns React-specific diagnosis.
- `security` when authorization, untrusted HTML, secrets or a new dependency crosses the design.
- `nextjs` when routing, caching or deployment conventions of Next.js dominate.

A narrow component task loads one child and at most one adjacent skill. Loading the whole frontend, state and testing catalogs produces contradictory advice and hides the decision.

## Correctness, security and operations

- **Discover before advising.** React 19 changed refs, context rendering, Actions and removed legacy APIs. React 18 introduced automatic batching, transitions and `useSyncExternalStore`. React 17 and earlier lack all of these. Verify the installed major before naming an API.
- **Respect the rendering model.** Do not give SPA advice to an RSC or streaming app, and do not assume Server Actions, `use`, `browser()` or the React Compiler exist because current documentation describes them.
- **Server is a trust boundary.** Client-side hiding is not authorization. Enforce authorization at the server data and mutation boundary, return a DTO that omits internal fields, and never pass non-serializable values or server-only modules across the boundary.
- **One source of truth per value.** Do not copy props into state, store derived values, or keep both URL and store copies of the same filter. Derive during render unless the value must survive independently.
- **Effects synchronize, they do not compute.** Use an event handler for user actions, render logic for derived values, and an effect only for an external system. Every effect needs symmetric cleanup.
- **Hydration is a correctness property.** The first client render must match the server output. Browser-only values, time, randomness and unstable markup need a deliberate strategy, not a suppression.
- **Accessibility survives React.** Preserve native semantics, labels, names, focus order and keyboard behavior. Replacing a native control with a `div` is a regression even if the visual output matches.
- **Measure before optimizing.** The React Compiler (stable 1.0, October 2025) performs automatic memoization, but it does not remove network waterfalls, oversized bundles or unnecessary renders caused by state placement. Profile first.
- **Testing follows user behavior.** Prefer behavior and integration tests over snapshots of implementation details. Hydration and server-rendered paths need their own smoke check.

Version-dependent advice: `ref` as a prop, `<Context value>`, `use`, Actions, `useActionState`, `useOptimistic`, `useEffectEvent`, `<Activity>`, Fragment refs, `<ViewTransition>`, `useSyncExternalStore`, automatic batching and StrictMode effect behavior all depend on the installed React major. Confirm the version and rendering environment before relying on any of them.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Wrong paradigm (SPA advice for RSC, or assuming Actions exist) | Re-run discovery from the lockfile and entry points; restate the rendering model before changing code |
| Version fiction (API from memory, canary presented as stable) | Check the installed major and the API reference; downgrade the recommendation or state the upgrade prerequisite |
| Boundary leakage (function or non-plain class instance passed server to client, server-only import in client code) | Move serialization or the data fetch to the server, expose a plain DTO, and remove server-only imports from client modules |
| State duplication (prop copied to state, URL and store both own a filter) | Name the owner, delete the copy, derive from the owner or lift it; add a test that changes the owner and observes the UI |
| Effect abuse (derived value computed in an effect, request without cleanup) | Move computation into render, handling into the event, or synchronization into a cleaned-up effect |
| Hydration mismatch (browser-only value or unstable markup on first render) | Make server and client output identical, move browser-only work after hydration, or use the version-appropriate client-only mechanism |
| Premature optimization (memoization or virtualization without a profile) | Revert the optimization, capture a profile or budget, and load `react-performance` only with evidence |
| Accessibility regression (div replacing a control, lost focus, unnamed icon button) | Restore the native element or correct ARIA, test with keyboard and an accessibility checker |
| Over-composition (all six children plus the whole frontend catalog) | Return to the selection table and justify each loaded skill by a concrete concern |
| Blocked by unknown version, missing reproduction, absent authorization context or production-only data | Report `blocked`, state the missing evidence and the smallest decision needed; do not present a conditional guess as verified |

## Verification and completion criteria

Run the project's own commands, not substitutes. Record exact commands and distinguish **passed**, **failed** and **not run**.

Typical evidence, adjusted to the discovered toolchain:

```bash
pnpm exec tsc --noEmit                 # or the project's type-check command
pnpm exec eslint .                     # or the project's lint command
pnpm test                              # or the project's unit/component runner
pnpm build                             # production build
```

Add the task-specific check: a component test for the interaction, a server/client boundary test, an SSR or hydration smoke test, an accessibility scan of the changed view, or a bundle check when size is in scope. For a review, state the severity and the evidence behind each finding.

Complete when:

- the React and `react-dom` versions, rendering model and framework owner are recorded with evidence;
- the ownership map and the touched boundaries are explicit;
- selected children and deliberately rejected children are justified;
- loading, empty, error, unauthorized and success paths are covered where they exist;
- accessibility and security implications are addressed, not deferred silently;
- the relevant checks ran and their results are reported;
- unverified assumptions and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory. `frontend` and its capabilities are ready in this repository; if a named skill is absent in the installed set, use this family's method and record the gap.

- `react-components`, `react-hooks`, `react-state`, `react-rendering`, `react-performance`, `react-testing` — the six children. Select with the table above.
- `frontend` and `frontend-*` — layout, navigation, forms, feedback, accessibility, design-system method and internationalization. The React family owns React adaptations, not shared UI method.
- `typescript` — prop, hook, reducer and event typing mechanics.
- `state-management` (planned) — vendor-neutral store and server-state selection.
- `testing` (planned) — test pyramid, fixtures, mocking policy and CI strategy.
- `performance` — budgets, measurement method and web performance beyond React rendering.
- `security` — authorization, untrusted content, secret handling and dependency risk.
- `nextjs` (planned) — Next.js routing, caching and deployment conventions when they dominate.
- `software-engineering` — scoped-change, review and reporting discipline around the React decision.

## External recommendations

- `vercel-react` — optional external recommendation. Use only when the user explicitly opts into external recommendations, the license has been checked, and the skill's supported React version matches the project. It is disabled by default and never bundled. First-party fallback: this family, its children and `react.dev`.

No other external skill is recommended for React family work.

## Sources

- React documentation, "Versioning Policy": release channels, semver expectations and Canary/Experimental support. Accessed 2026-12-07.
- React blog, "React 19.3" (2026-09-09): stable View Transitions, Fragment refs, `browser()`, Trusted Types support and RSC context rendering. Accessed 2026-12-07.
- React blog, "React 19.2" (2025-10-01): `<Activity>`, `useEffectEvent`, `cacheSignal`, partial pre-rendering and `eslint-plugin-react-hooks` v6. Accessed 2026-12-07.
- React blog, "React Compiler v1.0" (2025-10-07): automatic memoization, compiler-powered lint rules and React 17+ targeting. Accessed 2026-12-07.
- React blog, "React 19 Upgrade Guide" (2024-04-25): removed legacy APIs, ref-as-prop, ref cleanup and TypeScript changes. Accessed 2026-12-07.
- React documentation, "React Reference" and "Learn React": components, hooks, rendering, effects, state and server/client boundaries. Accessed 2026-12-07.
- The project's installed `react` and `react-dom` versions and lockfile are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Running stack discovery, building the ownership map, choosing children, checking the version register or planning a vertical slice |
| [Failure modes](references/failure-modes.md) | A boundary leak, hydration mismatch, duplicated state, effect abuse or over-composition needs a cause and recovery path |
| [Sources](references/sources.md) | Verifying which React page, release note or version supports a claim, or recording dated evidence |
