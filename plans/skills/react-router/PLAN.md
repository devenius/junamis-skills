---
id: react-router
status: planned
kind: framework
category: full-stack
family: react-router
title: "Build React Router apps in declarative, data or framework mode"
updated: 2026-12-07
---

# `react-router` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build React Router apps in declarative, data or framework mode. This framework is part of the `react-router` family in the `full-stack` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `react-router-routing`, `react-router-rendering`, `react-router-migration`. The family must not require all of them.

Technology anchors to verify against the installed version: nested routes and outlets; loaders/actions; error boundaries; data mode vs framework mode; SSR/hydration; Remix migration; route type safety.

## Activation boundary

- Positive: in a react-router project, this task must produce “Build React Router apps in declarative, data or framework mode”; inspect nested routes and outlets and loaders/actions first.
- Positive: an existing react-router project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad react-router redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `react` rather than this one.

## Topics to author

- nested routes, loaders, actions and error boundaries
- SSR, SPA, hydration and progressive enhancement
- existing Remix or React Router version, adapter and upgrade compatibility
- nested routes and outlets
- loaders/actions
- error boundaries
- data mode vs framework mode
- SSR/hydration
- Remix migration
- route type safety
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.
- How to keep the family independently useful when a child skill is unavailable.

## Likely workflow

1. **Discover.** Inspect nested routes and outlets and loaders/actions; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use error boundaries and data mode vs framework mode to capture what exists before changing it.
3. **Bound.** Confirm the task is `react-router`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build React Router apps in declarative, data or framework mode”; preserve SSR/hydration and keep unrelated refactoring out.
5. **Verify.** Use Remix migration plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured nested routes and outlets; unverified loaders/actions; missing rollback for error boundaries; unsafe production or shared-environment change affecting data mode vs framework mode.
- Verify SSR/hydration before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our react-router project, we need to Build React Router apps in declarative, data or framework mode; here are the current nested routes and outlets and loaders/actions.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `react`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version react-router project with error boundaries; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break data mode vs framework mode, leak SSR/hydration, or affect production Remix migration; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual react-router anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `react`, `typescript`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper react-router techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://reactrouter.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
