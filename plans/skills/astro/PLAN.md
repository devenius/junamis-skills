---
id: astro
status: planned
kind: framework
category: full-stack
family: astro
title: "Build content-driven Astro websites and web apps"
updated: 2026-12-07
---

# `astro` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build content-driven Astro websites and web apps. This framework is part of the `astro` family in the `full-stack` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `astro-frontend`, `astro-content`, `astro-rendering`, `astro-deployment`. The family must not require all of them.

Technology anchors to verify against the installed version: islands and hydration directives; content collections/schemas; Markdown/MDX; endpoints and SSR output; adapters; image optimization; SEO and accessibility.

## Activation boundary

- Positive: in a astro project, this task must produce “Build content-driven Astro websites and web apps”; inspect islands and hydration directives and content collections/schemas first.
- Positive: an existing astro project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad astro redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `html-css` rather than this one.

## Topics to author

- islands, components, integration and accessible content
- collections, schemas, Markdown and CMS integration
- static, server output, endpoints and hydration directives
- adapters, image optimization and SEO
- islands and hydration directives
- content collections/schemas
- Markdown/MDX
- endpoints and SSR output
- adapters
- image optimization
- SEO and accessibility
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.

## Likely workflow

1. **Discover.** Inspect islands and hydration directives and content collections/schemas; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Markdown/MDX and endpoints and SSR output to capture what exists before changing it.
3. **Bound.** Confirm the task is `astro`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build content-driven Astro websites and web apps”; preserve adapters and keep unrelated refactoring out.
5. **Verify.** Use image optimization plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured islands and hydration directives; unverified content collections/schemas; missing rollback for Markdown/MDX; unsafe production or shared-environment change affecting endpoints and SSR output.
- Verify adapters before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our astro project, we need to Build content-driven Astro websites and web apps; here are the current islands and hydration directives and content collections/schemas.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `html-css`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version astro project with Markdown/MDX; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break endpoints and SSR output, leak adapters, or affect production image optimization; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual astro anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `html-css`, `typescript`, `performance`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper astro techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.astro.build/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
