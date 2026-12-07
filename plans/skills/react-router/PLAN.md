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

## Distinctive scope

Build React Router apps in declarative, data or framework mode. This framework belongs to the `react-router` family in the `full-stack` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `react-router-routing`, `react-router-rendering`, `react-router-migration`. The family must not require all of them.

Technology anchors to verify against the installed version: nested routes and outlets; loaders/actions; error boundaries; data mode vs framework mode; SSR/hydration; Remix migration; route type safety.

## Activation boundary

- Positive: a task whose concrete outcome is “Build React Router apps in declarative, data or framework mode”.
- Positive: an existing project that needs this capability and has a discoverable react-router implementation.
- Negative: a broad react-router redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `frontend` or `react`.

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

1. **Discover.** Detect the framework version, router and rendering model; separate server and client boundaries; implement the smallest vertical slice; verify data, auth and error paths; run framework and browser checks. For this plan, verify the concrete anchors: nested routes and outlets; loaders/actions; error boundaries; data mode vs framework mode.
2. **Bound.** Confirm the task is `react-router` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Leaking server-only code to the client; missing authorization; cache invalidation mistakes; unbounded data fetching; version-specific APIs used without discovery.
- Specific anchors to verify before changing anything: SSR/hydration; Remix migration; route type safety.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build React Router apps in declarative, data or framework mode” in a project that uses react-router; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `frontend` or `react`; expect this skill not to activate.
- Compatibility: an older or mixed-version react-router project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to react-router, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
