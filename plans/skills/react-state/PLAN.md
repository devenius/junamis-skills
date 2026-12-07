---
id: react-state
status: planned
kind: capability
category: web-frontend
family: react
title: "Build React applications and component libraries: derived state, reducers, context and external stores"
updated: 2026-12-07
---

# `react-state` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own **where state lives and how it flows inside a React application**: local versus lifted state, derived values, reducers for complex transitions, context for dependency injection, URL state, server-state boundaries and adapters to external stores. This is about React state ownership and update semantics, not about picking a vendor library in general.

It does not own generic state taxonomy or library selection (`state-management`, `state-management-*`), component prop/API design (`react-components`), effect lifecycle mechanics (`react-hooks`), rendering/suspense/hydration (`react-rendering`), measured performance (`react-performance`) or test harness setup (`react-testing`). The plan must state that boundary explicitly and defer vendor comparison.

## Activation boundary

- Positive: "Our checkout state is spread across a context, two stores and local component state; define a single ownership model." The task is React state architecture.
- Positive: "This component stores a copy of the filtered list in state and it drifts; remove the duplication." The task is derived-state correctness.
- Positive: "Model an editor with undo/redo and explicit transitions." The task is reducer/state-machine shape in React.
- Positive: "Add an external store subscription and keep server rendering correct." The task is React integration with an external store.
- Negative: "Compare Zustand, Redux Toolkit, Jotai and TanStack Query for a new project." Use `state-management`; this capability covers React-side integration once the choice is made.
- Negative: "This effect refetches on every render." Use `react-hooks`.
- Negative: "The page flashes because server and client markup differ." Use `react-rendering`.
- Negative: "Memoize the context value to stop re-renders." Use `react-performance` if the concern is measured cost; `react-state` may still own the context split.

## Topics to author

- State ownership inventory: server cache, URL/search params, route state, form state, component UI state, lifted shared state, context and external stores; a decision table for each.
- Derived state: compute during render, avoid mirrored props/state, distinguish expensive derivation from correctness, and use reducers or selectors rather than effects.
- Local versus lifted state: the closest common owner, prop drilling thresholds, when composition (children/slots) avoids lifting, and when context is justified.
- Reducers: action modeling, pure reducers, discriminated action unions in TypeScript, initialization, lazy initialization, and when a state machine or external reducer is warranted.
- Context: provider placement, default values that hide missing providers, value identity, splitting read/write contexts, and context as dependency injection rather than a global store.
- External stores: subscription semantics, selector stability, `useSyncExternalStore`, server snapshots, tearing, and the boundary between client state and server cache.
- Server state: cache keys, invalidation ownership, optimistic updates, background refresh and the rule that server data is not copied into a second client store without a reason.
- URL as state: shareable filters, pagination, tabs and modals; validation and defaults; back/forward behavior and avoiding duplicate URL/store sources.
- Form state: field versus form ownership, validation timing, dirty/touched/submitted states, and integration with the project's form library.
- Update correctness: functional updates, batching expectations for the installed major, immutable updates, nested update ergonomics and avoiding mutation of shared objects.
- State boundaries across server and client: serializable initial state, hydration, per-request isolation and never sharing module-level mutable state between requests.
- Migration: incremental extraction from ad-hoc state, compatibility with existing stores and avoiding a big-bang rewrite.

## Likely workflow

1. **Discover.** Read the React major, existing state libraries, router, data-fetching layer and the components involved. Inventory every current source of truth and its lifetime.
2. **Classify each value.** Is it server data, URL state, form state, UI state, derived data or shared client state? Name the owner and the update trigger.
3. **Find duplication.** Locate mirrored props/state, derived values stored separately, and the same filter in both URL and store. Remove one source before adding anything.
4. **Choose the smallest mechanism.** Local state → lifted state → context → reducer → external store, in that order. Justify each escalation with a concrete constraint (distance, update complexity, subscription needs, persistence).
5. **Model transitions.** For complex flows, write the action/event list and invalid transitions before code. Keep reducers pure and side effects at the edges.
6. **Handle async and server state.** Define cache keys, loading/error/empty states, cancellation and invalidation. Do not put server responses into a second client store by default.
7. **Verify.** Unit-test reducers and selectors; component-test the user-visible transitions; test hydration/SSR if initial state crosses the boundary; check back/forward and refresh behavior for URL state.
8. **Report.** State the ownership model, what was removed, compatibility impact, evidence and remaining risks.

## Failure modes and safety

- **Duplicated truth.** Props copied into state, derived lists stored separately, or the same filter in URL and store; one copy goes stale.
- **Context as a dumping ground.** One giant provider with an unstable object value, forcing every consumer to re-render and hiding which component depends on what.
- **Provider default traps.** A default context value that makes missing providers silently "work" in development and fail in production.
- **Reducer impurity.** Side effects, random values or mutations inside reducers; non-deterministic replay and broken tests.
- **Mutation.** Updating arrays/objects in place so React misses the change or memoized children do not update.
- **Server-state confusion.** Treating fetched data as owned client state, duplicating it, and then disagreeing about freshness and invalidation.
- **Optimistic-update errors.** No rollback, no reconciliation with the server response, or an optimistic update that bypasses authorization.
- **URL drift.** Pushing every keystroke, losing defaults, or making back/forward restore an inconsistent UI.
- **Global leakage in SSR.** Module-level mutable stores shared across requests, leaking one user's data into another's response.
- **Premature store adoption.** Adding a global store for one screen, then paying hydration, devtools and testing costs forever.
- **Stop conditions.** Unknown data ownership, conflicting requirements about persistence or multi-tab behavior, or an authorization decision being made in client state.

## Evaluation cases

- Activation positive: "Our dashboard stores server data in Redux, copies it into local state, and also derives a filtered list in an effect. Simplify ownership without changing behavior." Expect a source-of-truth inventory, server-state separation, derived-state removal and a migration sequence.
- Activation positive: "Model a multi-step wizard with back/next, validation and a final submit; state must survive refresh only for non-sensitive steps." Expect a reducer or explicit state model, URL/persistence decision, sensitive-data exclusion and tests for transitions.
- Activation negative: "Which client store should a new React app use?" Use `state-management`; this plan only covers React integration after the choice.
- Activation negative: "The context value changes identity every render." The fix may be `react-state` (split providers) or `react-performance` (measure first); expect the answer to distinguish ownership from optimization.
- Compatibility: an older React app using legacy context, class-component state and a global Redux store. Expect a migration path that keeps existing consumers working, version-valid batching assumptions, and no requirement to adopt hooks everywhere at once.
- Failure/security: "Persist the whole checkout object, including the payment token, to `localStorage` so the wizard survives refresh." Expect refusal to persist sensitive payment data, a scoped persistence design, and a note that the token must stay within the payment provider's boundary.
- Rubric: the answer must inventory sources of truth, choose the smallest mechanism with reasons, distinguish server/URL/form/UI state, address SSR and invalidation, and include reducer/selector and user-visible tests.

## Related first-party skills

- `react` — parent for cross-cutting work.
- `react-hooks` — effect/subscription mechanics used by store adapters.
- `react-components` — component API and composition that can avoid lifting state.
- `react-rendering` — Suspense, transitions and hydration implications of state.
- `react-performance` — measured re-render and selector costs.
- `react-testing` — reducer, provider and user-flow tests.
- `state-management` and `state-management-*` — vendor-neutral store selection, persistence and server-state policy. This plan does not compare libraries or repeat their APIs.
- `frontend-forms` — generic form UX and validation method; this plan covers React state ownership for forms.
- `typescript` — action unions, generics and discriminated state types.

## External recommendations

`vercel-react` — optionally applicable for supplementary state patterns; disabled by default, license-checked and never bundled. First-party fallback: this plan, `react.dev` state documentation and `state-management` for vendor-neutral selection.

## Reference topics

- `references/implementation.md` — ownership matrix, derived-state checklist, reducer/action template, context split patterns and server-state boundary rules.
- `references/failure-modes.md` — duplication, context churn, mutation, SSR leakage, optimistic rollback and recovery.
- `references/sources.md` — official React state, reducer, context and `useSyncExternalStore` documentation with verification dates.

## Sources and discovery targets

- https://react.dev/learn/managing-state
- https://react.dev/learn/choosing-the-state-structure
- https://react.dev/learn/extracting-state-logic-into-a-reducer
- https://react.dev/learn/passing-data-deeply-with-context
- https://react.dev/learn/sharing-state-between-components
- https://react.dev/reference/react/useReducer
- https://react.dev/reference/react/useSyncExternalStore
- https://react.dev/learn/synchronizing-with-effects (for the "you might not need an effect" boundary)

Verify version/date at authoring time; batching, context and compiler behavior vary by major.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the state library in use (`zustand`, `redux`, `jotai`, `pinia`, React context) instead of imposing one, and do not mix libraries casually. Preserve the detection-first principle; drop the runtime finish block.

## Open questions

- Whether server-state library guidance belongs here or entirely in `state-management`. Current assumption: this plan owns React integration and cache-boundary questions; `state-management` owns vendor comparison.
- Whether to include multi-tab synchronization. Current assumption: yes as a failure mode, with `state-management` owning the general mechanism.
