---
id: nuxt
status: planned
kind: framework
category: full-stack
family: nuxt
title: "Build full-stack Vue and Nuxt applications"
updated: 2026-12-07
---

# `nuxt` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build full-stack Vue and Nuxt applications. This framework is part of the `nuxt` family in the `full-stack` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `nuxt-frontend`, `nuxt-backend`, `nuxt-data-rendering`, `nuxt-deployment`. The family must not require all of them.

Technology anchors to verify against the installed version: pages/layouts/components; composables and auto-imports; Nitro routes/middleware; useFetch/useAsyncData and SSR; runtimeConfig; prerender/route rules; Nitro presets; hydration/testing.

## Activation boundary

- Positive: in a nuxt project, this task must produce “Build full-stack Vue and Nuxt applications”; inspect pages/layouts/components and composables and auto-imports first.
- Positive: an existing nuxt project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad nuxt redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `backend` rather than this one.

## Topics to author

- pages, layouts, composables, components and hydration
- Nitro routes, middleware, validation and runtime configuration
- useFetch, async data, SSR, prerender and caching
- Nitro presets, assets, SEO and runtime compatibility
- pages/layouts/components
- composables and auto-imports
- Nitro routes/middleware
- useFetch/useAsyncData and SSR
- runtimeConfig
- prerender/route rules
- Nitro presets
- hydration/testing
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.

## Likely workflow

1. **Discover.** Inspect pages/layouts/components and composables and auto-imports; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Nitro routes/middleware and useFetch/useAsyncData and SSR to capture what exists before changing it.
3. **Bound.** Confirm the task is `nuxt`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build full-stack Vue and Nuxt applications”; preserve runtimeConfig and keep unrelated refactoring out.
5. **Verify.** Use prerender/route rules plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured pages/layouts/components; unverified composables and auto-imports; missing rollback for Nitro routes/middleware; unsafe production or shared-environment change affecting useFetch/useAsyncData and SSR.
- Verify runtimeConfig before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our nuxt project, we need to Build full-stack Vue and Nuxt applications; here are the current pages/layouts/components and composables and auto-imports.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version nuxt project with Nitro routes/middleware; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break useFetch/useAsyncData and SSR, leak runtimeConfig, or affect production prerender/route rules; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual nuxt anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `backend`, `vue`, `typescript`, `nodejs`, `authentication`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper nuxt techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://nuxt.com/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
