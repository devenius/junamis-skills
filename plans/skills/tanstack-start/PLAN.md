---
id: tanstack-start
status: planned
kind: framework
category: full-stack
family: tanstack-start
title: "Build TanStack Start applications"
updated: 2026-12-07
---

# `tanstack-start` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build TanStack Start applications. This framework is part of the `tanstack-start` family in the `full-stack` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `tanstack-start-routing`, `tanstack-start-server`, `tanstack-start-rendering`. The family must not require all of them.

Technology anchors to verify against the installed version: file routes and route tree; loaders and server functions; validation and serialization; SSR/hydration; TanStack Query integration; deployment targets; type safety.

## Activation boundary

- Positive: in a tanstack-start project, this task must produce “Build TanStack Start applications”; inspect file routes and route tree and loaders and server functions first.
- Positive: an existing tanstack-start project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad tanstack-start redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `backend` rather than this one.

## Topics to author

- file routes, loaders, navigation and type safety
- server functions, validation, authorization and serialization
- SSR, hydration, query caching and deployment compatibility
- file routes and route tree
- loaders and server functions
- validation and serialization
- SSR/hydration
- TanStack Query integration
- deployment targets
- type safety
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.
- How to keep the family independently useful when a child skill is unavailable.

## Likely workflow

1. **Discover.** Inspect file routes and route tree and loaders and server functions; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use validation and serialization and SSR/hydration to capture what exists before changing it.
3. **Bound.** Confirm the task is `tanstack-start`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build TanStack Start applications”; preserve TanStack Query integration and keep unrelated refactoring out.
5. **Verify.** Use deployment targets plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured file routes and route tree; unverified loaders and server functions; missing rollback for validation and serialization; unsafe production or shared-environment change affecting SSR/hydration.
- Verify TanStack Query integration before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our tanstack-start project, we need to Build TanStack Start applications; here are the current file routes and route tree and loaders and server functions.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version tanstack-start project with validation and serialization; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break SSR/hydration, leak TanStack Query integration, or affect production deployment targets; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual tanstack-start anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `backend`, `react`, `typescript`, `state-management`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper tanstack-start techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://tanstack.com/start/latest/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
