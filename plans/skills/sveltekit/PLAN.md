---
id: sveltekit
status: planned
kind: framework
category: full-stack
family: sveltekit
title: "Build full-stack SvelteKit applications"
updated: 2026-12-07
---

# `sveltekit` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build full-stack SvelteKit applications. This framework is part of the `sveltekit` family in the `full-stack` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `sveltekit-frontend`, `sveltekit-backend`, `sveltekit-rendering`, `sveltekit-deployment`. The family must not require all of them.

Technology anchors to verify against the installed version: +page/+layout/+server; load and form actions; hooks and locals; SSR/prerender/CSR; invalidation and navigation; adapters/env; progressive enhancement; Playwright/Vitest.

## Activation boundary

- Positive: in a sveltekit project, this task must produce “Build full-stack SvelteKit applications”; inspect +page/+layout/+server and load and form actions first.
- Positive: an existing sveltekit project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad sveltekit redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `backend` rather than this one.

## Topics to author

- layouts, pages, navigation and progressive enhancement
- server load, form actions, endpoints and hooks
- SSR, prerender, client navigation and invalidation
- adapters, environment, cookies and testing
- +page/+layout/+server
- load and form actions
- hooks and locals
- SSR/prerender/CSR
- invalidation and navigation
- adapters/env
- progressive enhancement
- Playwright/Vitest
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.

## Likely workflow

1. **Discover.** Inspect +page/+layout/+server and load and form actions; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use hooks and locals and SSR/prerender/CSR to capture what exists before changing it.
3. **Bound.** Confirm the task is `sveltekit`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build full-stack SvelteKit applications”; preserve invalidation and navigation and keep unrelated refactoring out.
5. **Verify.** Use adapters/env plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured +page/+layout/+server; unverified load and form actions; missing rollback for hooks and locals; unsafe production or shared-environment change affecting SSR/prerender/CSR.
- Verify invalidation and navigation before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our sveltekit project, we need to Build full-stack SvelteKit applications; here are the current +page/+layout/+server and load and form actions.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version sveltekit project with hooks and locals; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break SSR/prerender/CSR, leak invalidation and navigation, or affect production adapters/env; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual sveltekit anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `backend`, `svelte`, `typescript`, `authentication`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper sveltekit techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://svelte.dev/docs/kit (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
