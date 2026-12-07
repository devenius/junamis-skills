---
id: frontend-architecture
status: planned
kind: capability
category: web-frontend
family: frontend
title: "component boundaries, feature folders, rendering and dependency direction"
updated: 2026-12-07
---

# `frontend-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

component boundaries, feature folders, rendering and dependency direction. This capability belongs to the `frontend` family in the `web-frontend` category. It is independently selectable; it does not require the whole `frontend` family.



Technology anchors to verify against the installed version: component/feature boundaries; responsive layout and overflow; state ownership (local/global/URL/server); data fetching/cancellation/invalidation; forms and validation states; loading/empty/error/optimistic states; keyboard/focus/semantics; i18n/RTL.

## Activation boundary

- Positive: a task whose concrete outcome is “component boundaries, feature folders, rendering and dependency direction”.
- Positive: an existing project that needs this capability and has a discoverable frontend implementation.
- Negative: a broad frontend redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `angular` or `html-css`.

## Topics to author

- component boundaries
- feature folders
- rendering
- dependency direction
- component/feature boundaries
- responsive layout and overflow
- state ownership (local/global/URL/server)
- data fetching/cancellation/invalidation
- forms and validation states
- loading/empty/error/optimistic states
- keyboard/focus/semantics
- i18n/RTL
- Web Vitals and bundle size
- SEO/metadata

## Likely workflow

1. **Discover.** Detect the framework, router, component library and styling system; inspect the existing component patterns; implement the smallest accessible change; verify keyboard/focus/responsive/loading states; run the project checks. For this plan, verify the concrete anchors: component/feature boundaries; responsive layout and overflow; state ownership (local/global/URL/server); data fetching/cancellation/invalidation.
2. **Bound.** Confirm the task is `frontend-architecture` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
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

- Activation positive: “component boundaries, feature folders, rendering and dependency direction” in a project that uses frontend; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `angular` or `html-css`; expect this skill not to activate.
- Compatibility: an older or mixed-version frontend project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to frontend, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`angular`, `frontend`, `html-css`, `performance`, `react`, `security`, `solidjs`, `svelte`, `testing`, `ui-ux-design`, `vue`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
