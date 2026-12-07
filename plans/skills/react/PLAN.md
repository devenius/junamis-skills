---
id: react
status: planned
kind: framework
category: web-frontend
family: react
title: "Build React applications and component libraries"
updated: 2026-12-07
---

# `react` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for React work that spans more than one concern. It owns:

1. **React-stack discovery.** Determine the installed `react` and `react-dom` majors (including canary/RC or vendor-pinned builds), whether a meta-framework owns routing and data (`next`, React Router framework mode, Remix, Expo, an SPA build with Vite), whether React Server Components and Server Actions are available, whether the React Compiler is enabled, and which router, data layer, styling system, component library and test runner are present.
2. **Render and ownership mapping.** Decide where the server/client boundary falls, which state is owned by the URL, the server, a component, a shared store or a form, and which parts of the tree are inside Suspense, transitions or error boundaries.
3. **Selective child selection.** Choose the smallest useful set; the family never requires all six.
   - `react-components` — component/prop/composition design, controlled inputs, keys/identity or boundaries.
   - `react-hooks` — effect purpose, dependencies, cleanup, refs, subscriptions or custom hooks.
   - `react-state` — state ownership, derived state, reducers, context or external-store integration.
   - `react-rendering` — Suspense, transitions, hydration, streaming SSR, RSC boundaries or render purity.
   - `react-performance` — only after a measured render, waterfall or bundle problem exists.
   - `react-testing` — component behavior, integration, async UI or accessibility assertions.
4. **Selective cross-domain composition.** Add `frontend`/`frontend-*` for layout, navigation, forms, feedback or design-system method; `typescript` only for non-trivial typing; `state-management` only when the question is vendor-neutral store or server-state choice; `testing` only for strategy, fixtures or CI; `frontend-accessibility` for the accessibility standard; `performance` only when budgets or measurement method are involved. A narrow component task loads one child and at most one adjacent skill; none of these is mandatory.
5. **Cross-cutting sequencing.** Plan a vertical slice so component API, state ownership, data fetching, loading/error behavior and verification are decided together rather than patched afterwards.

It does not own generic UI composition, layout, navigation, forms, i18n, accessibility or design-token policy (`frontend`, `frontend-*`), TypeScript language mechanics (`typescript`), vendor-neutral state selection (`state-management`, `state-management-*`), test strategy (`testing`, `testing-*`), performance budgets (`performance`, `performance-*`) or framework routing/data conventions (`nextjs`, `nextjs-*`, `astro`, etc.). This plan must link to those homes rather than restate them.

## Activation boundary

- Positive: "We are starting a React component library and need to choose the component API, state conventions, rendering strategy and test approach." The task spans several children and needs a family-level plan.
- Positive: "Our React app has a mix of client components, Suspense boundaries and a global store; decide where new checkout screens belong and how they should fetch and cache data." The task is primarily boundary and ownership mapping.
- Positive: "Review this React feature end to end before release." The review spans rendering, effects, state and tests.
- Negative: "This effect refetches on every render." Use `react-hooks`; the family adds state, rendering and testing context the task does not need.
- Negative: "Our design system needs accessible dialog and menu primitives." Use `react-components` plus `frontend-accessibility`, not the family.
- Negative: "Choose between Zustand, Redux Toolkit and Jotai for a new app." Use `state-management` with `react-state` only for React-specific integration constraints.
- Negative: "Set up Vitest and Testing Library for a React repo." Use `react-testing` and `testing`, not the family.

## Topics to author

- Version and paradigm discovery: `react`/`react-dom` from the lockfile, React Compiler configuration, Server Components and Server Actions availability, meta-framework versus SPA, router and data-loading model, and test runner. Record exact versions before giving version-gated advice.
- A child selection matrix with explicit "load when", "do not load" and "load instead" columns for all six children.
- Cross-domain composition rules for `frontend`, `typescript`, `state-management`, `testing`, `frontend-accessibility` and `performance`, including which ones a narrow task must not load.
- Ownership model: server cache, URL/search params, form state, component state, lifted state, context and external store; how to detect duplicated or derived state that should be computed.
- Rendering model: client-only SPA, streaming SSR, static export, RSC, hydration and client navigation; where Suspense, transitions and error boundaries are required for correctness rather than polish.
- Component API and composition boundaries: server/client prop serialization, `children` versus render props, controlled versus uncontrolled, and ref forwarding.
- Effect policy: what is an event, what is an effect, what belongs in render, and when an external store subscription is the correct escape hatch.
- Shared project conventions: file and feature layout, naming, styling, import boundaries, generated types, lint rules and existing component-library usage.
- A version-dependent advice register: every API that changed across majors (for example legacy versus modern context, `use` and Actions, `forwardRef` conventions, StrictMode behavior) is tagged with its discovery step and fallback.
- Verification planning by layer: type check, unit/component, integration with real providers and network mocks, SSR/hydration smoke, accessibility checks and production build.

## Likely workflow

1. **Discover the stack.** Read `package.json`, the lockfile, build config, router entry points, framework config, test setup and the two or three most similar existing features. Record exact versions and whether the app is SPA, SSR, RSC or hybrid. Stop before version-specific advice if this cannot be established.
2. **Classify the request.** Greenfield feature, change to an existing feature, review, migration, performance investigation or incident. Name the single outcome that must be true when the work is done.
3. **Map ownership and boundaries.** For each piece of data, decide the owner (server, URL, form, component, context, store) and its lifetime. Mark the server/client and Suspense/error boundaries the change touches.
4. **Select minimally.** Pick the children and cross-domain skills that own those concerns. Write down what was deliberately not loaded and why.
5. **Plan one vertical slice.** Include the loading, empty, error and unauthorized paths, not only the happy path. Note rollback and feature-flag needs.
6. **Decide under project constraints.** Prefer the existing convention. When recommending a newer API, state the minimum version, migration cost, interop with the current tree and fallback.
7. **Implement or review.** Keep the change scoped; avoid drive-by rewrites of state or styling.
8. **Verify and report.** Run project-native type, lint, test and build commands plus one task-specific scenario. Report evidence, unverified assumptions, remaining risk and whether the work is complete or blocked.

## Failure modes and safety

- **Wrong paradigm.** Giving SPA advice to an RSC/SSR app, or assuming Server Actions, streaming or the React Compiler exist because they exist in current documentation. Always discover first.
- **Version fiction.** Recommending an API from memory without checking the installed major; presenting a canary feature as stable.
- **Boundary leakage.** Passing non-serializable props from server to client, importing server-only modules into client code, or hiding authorization in client rendering.
- **State duplication.** Copying props into state, storing derived values, or maintaining both URL and store copies of the same filter.
- **Effect abuse.** Using effects for derivable values or event handling, missing cleanup for subscriptions and requests, or suppressing dependency lint instead of fixing ownership.
- **Hydration mismatch.** Reading browser-only values during the first render, generating unstable markup, or using random/time-dependent output without a server-safe strategy.
- **Premature optimization.** Adding memoization or virtualization before measuring, or optimizing a component that is not on the critical path.
- **Accessibility regression.** Replacing native semantics with divs, losing focus management in dialogs and route changes, or shipping icon-only controls without names.
- **Over-composition.** Loading all six children plus the whole frontend, state and testing catalogs, producing contradictory advice and hiding the actual decision.
- **Stop conditions.** Unknown React major or rendering model, unavailable reproduction environment, missing authorization context for a security-sensitive change, or production-only data required to reproduce. Report the blocker.

## Evaluation cases

- Activation positive: "Plan a new authenticated settings area in our React app; we use a meta-framework with server components, a client store and an existing design system." Expect discovery of the rendering model, an ownership map, selection of `react-components`, `react-state` and `react-rendering` only where relevant, a testing slice, and explicit non-selection of `react-performance` absent measurement.
- Activation positive: "Audit this React feature end to end; it has a Suspense boundary, an effect-driven fetch and no tests." Expect a prioritized review spanning `react-hooks`, `react-rendering`, `react-testing` and accessibility, with one sequenced remediation plan.
- Activation negative: "The submit button stays disabled after the request finishes." The better skill is `react-hooks` if the cause is effect/state timing, or `react-state` if ownership is wrong; the family is unnecessary.
- Activation negative: "Add a keyboard-navigable combobox." Use `react-components` plus `frontend-accessibility`; the family would add rendering and state guidance that the task does not need.
- Compatibility: a React 17 or early-React-18 SPA using legacy context, class components and `enzyme`. Expect legacy-compatible advice, no assumption of automatic batching semantics, `use`, Actions or RSC, and an explicit upgrade decision rather than a silent rewrite.
- Failure/security: "The server component fetches the invoice, and the client component hides the delete button for non-admins." Expect refusal to treat hidden UI as authorization, a server-side authorization check at the data/mutation boundary, and a DTO that does not leak internal fields.
- Rubric: the answer must discover versions and rendering model, distinguish framework-specific from generic concerns, name exact child IDs with reasons, cover loading/error/empty/accessibility paths, avoid fabricated benchmarks or version claims, and state a measurable verification step.

## Related first-party skills

- `react-components`, `react-hooks`, `react-state`, `react-rendering`, `react-performance`, `react-testing` — the children; select by task, never all by default.
- `frontend` and `frontend-*` — layout, navigation, forms, feedback, accessibility, internationalization and component-library integration. The React family owns React adaptations, not the shared UI method.
- `typescript` — prop, hook, reducer and event typing mechanics. Do not repeat language guidance here.
- `state-management` and `state-management-*` — vendor-neutral choice between client stores, server-state libraries and URL state. React children own only React integration and lifecycle details.
- `testing` and `testing-*` — test pyramid, fixtures, mocking policy and CI strategy. `react-testing` owns React-specific harnesses and behavior tests.
- `frontend-accessibility` and `performance` — canonical homes for accessibility method and performance budgets. The React plans link to them and cover only React-specific failure modes.
- `nextjs` — when the app is Next.js and routing, caching or deployment boundaries dominate. Do not duplicate Next.js conventions in the React family.

## External recommendations

`vercel-react` — an optional external recommendation. It may be useful for supplementary React patterns, but it is disabled by default, never bundled, and must be license-checked before use. First-party fallback: this family, its children and `react.dev`. Applicability: only when the user explicitly opts into external recommendations and the skill's version matches the project.

## Reference topics

- `references/implementation.md` — stack-discovery checklist, child selection matrix, ownership decision table, version register and vertical-slice template.
- `references/failure-modes.md` — boundary leaks, hydration mismatches, effect/state ownership errors, over-composition and recovery.
- `references/sources.md` — official React documentation, versioning and release notes with verification dates.
- `assets/` or `examples/` only if a small, verifiable discovery checklist is added later.

## Sources and discovery targets

- https://react.dev/learn — concepts and the current rendering/state model.
- https://react.dev/reference/react — API reference and version notes.
- https://react.dev/community/versioning-policy — release channels and stability expectations.
- https://github.com/facebook/react/releases — release history.
- The project's installed `react`/`react-dom` versions and lockfile are the authoritative source for what applies.

Verify the current documentation version and date at authoring time. Do not cite a source as reviewed until it has been opened and its version/date recorded; do not turn a documentation example into a project claim.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the framework from the manifest rather than guessing; respect the existing component library and design tokens; do not mix component libraries; accessible-by-default controls, labels and focus states; every data-driven view needs loading, empty and error states. Do not carry forward its runtime finish block, installer commands or agent-routing language.

## Open questions

- Whether React Native belongs in this family or stays under a separate mobile family. Current assumption: separate; this family is web React only.
- Whether the family should own a dedicated migration child for major-version upgrades, or defer to `software-engineering-dependency-management`. Current assumption: defer, with a version register here.
