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

## Distinctive scope

Implement accessible, responsive, maintainable web user interfaces. This domain belongs to the `frontend` family in the `web-frontend` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `frontend-architecture`, `frontend-components`, `frontend-layout`, `frontend-state`, `frontend-data-fetching`, `frontend-forms`, `frontend-navigation`, `frontend-feedback`, `frontend-accessibility`, `frontend-internationalization`, `frontend-performance`, `frontend-testing`, `frontend-seo`, `frontend-security`. The family must not require all of them.

Technology anchors to verify against the installed version: component/feature boundaries; responsive layout and overflow; state ownership (local/global/URL/server); data fetching/cancellation/invalidation; forms and validation states; loading/empty/error/optimistic states; keyboard/focus/semantics; i18n/RTL.

## Activation boundary

- Positive: a task whose concrete outcome is “Implement accessible, responsive, maintainable web user interfaces”.
- Positive: an existing project that needs this capability and has a discoverable frontend implementation.
- Negative: a broad frontend redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `html-css` or `ui-ux-design`.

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

1. **Discover.** Detect the framework, router, component library and styling system; inspect the existing component patterns; implement the smallest accessible change; verify keyboard/focus/responsive/loading states; run the project checks. For this plan, verify the concrete anchors: component/feature boundaries; responsive layout and overflow; state ownership (local/global/URL/server); data fetching/cancellation/invalidation.
2. **Bound.** Confirm the task is `frontend` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Client/server boundary mistakes; inaccessible keyboard or focus behavior; missing loading/empty/error states; responsive overflow; mixing component libraries; unverified hydration.
- Specific anchors to verify before changing anything: forms and validation states; loading/empty/error/optimistic states; keyboard/focus/semantics; i18n/RTL.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Implement accessible, responsive, maintainable web user interfaces” in a project that uses frontend; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `html-css` or `ui-ux-design`; expect this skill not to activate.
- Compatibility: an older or mixed-version frontend project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to frontend, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
