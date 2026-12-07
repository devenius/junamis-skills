---
id: frontend
status: planned
kind: domain
category: web-frontend
family: frontend
title: "Implement accessible, responsive, maintainable web user interfaces"
updated: 2026-12-07
---

# `frontend` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Implement accessible, responsive, maintainable web user interfaces. This domain is part of the `frontend` family in the `web-frontend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `frontend-architecture`, `frontend-components`, `frontend-layout`, `frontend-state`, `frontend-data-fetching`, `frontend-forms`, `frontend-navigation`, `frontend-feedback`, `frontend-accessibility`, `frontend-internationalization`, `frontend-performance`, `frontend-testing`, `frontend-seo`, `frontend-security`. The family must not require all of them.

Technology anchors to verify against the installed version: component/feature boundaries; responsive layout and overflow; state ownership (local/global/URL/server); data fetching/cancellation/invalidation; forms and validation states; loading/empty/error/optimistic states; keyboard/focus/semantics; i18n/RTL.

## Activation boundary

- Positive: in a frontend project, this task must produce “Implement accessible, responsive, maintainable web user interfaces”; inspect component/feature boundaries and responsive layout and overflow first.
- Positive: an existing frontend project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad frontend redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `html-css` or `ui-ux-design` rather than this one.

## Topics to author

- component boundaries, feature folders, rendering and dependency direction
- composition, variants, reusable contracts and controlled inputs
- responsive grid, flex, containers, breakpoints and overflow
- local, global, URL, server and derived state boundaries
- caching, cancellation, retries, race handling and invalidation
- labels, field errors, validation, pending and submission states
- routes, breadcrumbs, deep links, guards and focus management
- skeletons, loading, empty, error, offline and optimistic states
- keyboard, focus, semantic markup, contrast and screen readers
- translations, RTL, locale formatting and plurals
- Web Vitals, bundles, images, hydration and profiling
- user flows, browser compatibility and visual regression
- metadata, canonical URLs, robots and structured data
- XSS, safe URLs, CSP and client-side secret boundaries

## Likely workflow

1. **Discover.** Inspect component/feature boundaries and responsive layout and overflow; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use state ownership (local/global/URL/server) and data fetching/cancellation/invalidation to capture what exists before changing it.
3. **Bound.** Confirm the task is `frontend`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Implement accessible, responsive, maintainable web user interfaces”; preserve forms and validation states and keep unrelated refactoring out.
5. **Verify.** Use loading/empty/error/optimistic states plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured component/feature boundaries; unverified responsive layout and overflow; missing rollback for state ownership (local/global/URL/server); unsafe production or shared-environment change affecting data fetching/cancellation/invalidation.
- Verify forms and validation states before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our frontend project, we need to Implement accessible, responsive, maintainable web user interfaces; here are the current component/feature boundaries and responsive layout and overflow.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `html-css` or `ui-ux-design`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version frontend project with state ownership (local/global/URL/server); expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break data fetching/cancellation/invalidation, leak forms and validation states, or affect production loading/empty/error/optimistic states; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual frontend anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`html-css`, `ui-ux-design`, `testing`, `security`, `performance`, `react`, `vue`, `angular`, `svelte`, `solidjs`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

`vercel-design`, `anthropic-ui`

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper frontend techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://developer.mozilla.org/en-US/docs/Learn (verify current version at authoring time)
- https://web.dev/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

library/skills/frontend/SKILL.md — detect framework/component library/tokens; do not mix libraries; accessible responsive states.

## Open questions

None.
