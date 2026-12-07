---
id: nuxt-deployment
status: planned
kind: capability
category: full-stack
family: nuxt
title: "Nitro presets, assets, SEO and runtime compatibility"
updated: 2026-12-07
---

# `nuxt-deployment` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Nitro presets, assets, SEO and runtime compatibility. This capability is part of the `nuxt` family in the `full-stack` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: pages/layouts/components; composables and auto-imports; Nitro routes/middleware; useFetch/useAsyncData and SSR; runtimeConfig; prerender/route rules; Nitro presets; hydration/testing.

## Activation boundary

- Positive: in a nuxt project, this task must produce “Nitro presets, assets, SEO and runtime compatibility”; inspect pages/layouts/components and composables and auto-imports first.
- Positive: an existing nuxt project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad nuxt redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `authentication` or `backend` rather than this one.

## Topics to author

- Nitro presets
- assets
- SEO
- runtime compatibility
- pages/layouts/components
- composables and auto-imports
- Nitro routes/middleware
- useFetch/useAsyncData and SSR
- runtimeConfig
- prerender/route rules
- hydration/testing
- Discovery: how to establish the current nuxt version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which nuxt sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the Nitro presets, assets, SEO and runtime compatibility outcome.

## Likely workflow

1. **Discover.** Inspect pages/layouts/components and composables and auto-imports; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Nitro routes/middleware and useFetch/useAsyncData and SSR to capture what exists before changing it.
3. **Bound.** Confirm the task is `nuxt-deployment`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Nitro presets, assets, SEO and runtime compatibility”; preserve runtimeConfig and keep unrelated refactoring out.
5. **Verify.** Use prerender/route rules plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured pages/layouts/components; unverified composables and auto-imports; missing rollback for Nitro routes/middleware; unsafe production or shared-environment change affecting useFetch/useAsyncData and SSR.
- Verify runtimeConfig before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our nuxt project, we need to Nitro presets, assets, SEO and runtime compatibility; here are the current pages/layouts/components and composables and auto-imports.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `authentication` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version nuxt project with Nitro routes/middleware; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break useFetch/useAsyncData and SSR, leak runtimeConfig, or affect production prerender/route rules; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual nuxt anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`authentication`, `backend`, `frontend`, `nodejs`, `nuxt`, `testing`, `typescript`, `vue`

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
