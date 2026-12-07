---
id: state-management
status: planned
kind: domain
category: web-frontend
family: state-management
title: "Choose and implement appropriate state management"
updated: 2026-12-07
---

# `state-management` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Choose and implement appropriate state management. This domain is part of the `state-management` family in the `web-frontend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `state-management-zustand`, `state-management-redux-toolkit`, `state-management-tanstack-query`, `state-management-alternative-stores`. The family must not require all of them.

Technology anchors to verify against the installed version: local vs global vs URL vs server state; store boundaries and selectors; subscriptions and re-render cost; cache keys and invalidation; persistence/hydration/migration; optimistic updates; state transition tests.

## Activation boundary

- Positive: in a state-management project, this task must produce “Choose and implement appropriate state management”; inspect local vs global vs URL vs server state and store boundaries and selectors first.
- Positive: an existing state-management project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad state-management redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `react` rather than this one.

## Topics to author

- slices, selectors, persistence, hydration and migrations
- slices, reducers, RTK Query and normalized state
- query keys, mutations, cache invalidation and cancellation
- Jotai, Pinia, MobX or framework-native state as detected
- local vs global vs URL vs server state
- store boundaries and selectors
- subscriptions and re-render cost
- cache keys and invalidation
- persistence/hydration/migration
- optimistic updates
- state transition tests
- store boundaries
- selectors and subscriptions
- cache invalidation

## Likely workflow

1. **Discover.** Inspect local vs global vs URL vs server state and store boundaries and selectors; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use subscriptions and re-render cost and cache keys and invalidation to capture what exists before changing it.
3. **Bound.** Confirm the task is `state-management`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Choose and implement appropriate state management”; preserve persistence/hydration/migration and keep unrelated refactoring out.
5. **Verify.** Use optimistic updates plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured local vs global vs URL vs server state; unverified store boundaries and selectors; missing rollback for subscriptions and re-render cost; unsafe production or shared-environment change affecting cache keys and invalidation.
- Verify persistence/hydration/migration before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our state-management project, we need to Choose and implement appropriate state management; here are the current local vs global vs URL vs server state and store boundaries and selectors.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `react`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version state-management project with subscriptions and re-render cost; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break cache keys and invalidation, leak persistence/hydration/migration, or affect production optimistic updates; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual state-management anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `react`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper state-management techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://tanstack.com/query/latest/docs (verify current version at authoring time)
- https://redux-toolkit.js.org/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
