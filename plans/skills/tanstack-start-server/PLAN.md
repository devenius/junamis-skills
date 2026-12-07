---
id: tanstack-start-server
status: planned
kind: capability
category: full-stack
family: tanstack-start
title: "server functions, validation, authorization and serialization"
updated: 2026-12-07
---

# `tanstack-start-server` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

server functions, validation, authorization and serialization. This capability is part of the `tanstack-start` family in the `full-stack` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: file routes and route tree; loaders and server functions; validation and serialization; SSR/hydration; TanStack Query integration; deployment targets; type safety.

## Activation boundary

- Positive: in a tanstack-start project, this task must produce “server functions, validation, authorization and serialization”; inspect file routes and route tree and loaders and server functions first.
- Positive: an existing tanstack-start project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad tanstack-start redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `frontend` rather than this one.

## Topics to author

- server functions
- validation
- authorization
- serialization
- file routes and route tree
- loaders and server functions
- validation and serialization
- SSR/hydration
- TanStack Query integration
- deployment targets
- type safety
- Discovery: how to establish the current tanstack-start version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which tanstack-start sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the server functions, validation, authorization and serialization outcome.

## Likely workflow

1. **Discover.** Inspect file routes and route tree and loaders and server functions; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use validation and serialization and SSR/hydration to capture what exists before changing it.
3. **Bound.** Confirm the task is `tanstack-start-server`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “server functions, validation, authorization and serialization”; preserve TanStack Query integration and keep unrelated refactoring out.
5. **Verify.** Use deployment targets plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured file routes and route tree; unverified loaders and server functions; missing rollback for validation and serialization; unsafe production or shared-environment change affecting SSR/hydration.
- Verify TanStack Query integration before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our tanstack-start project, we need to server functions, validation, authorization and serialization; here are the current file routes and route tree and loaders and server functions.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `frontend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version tanstack-start project with validation and serialization; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break SSR/hydration, leak TanStack Query integration, or affect production deployment targets; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual tanstack-start anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `frontend`, `react`, `state-management`, `tanstack-start`, `testing`, `typescript`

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
