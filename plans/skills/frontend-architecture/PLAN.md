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

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

component boundaries, feature folders, rendering and dependency direction. This capability is part of the `frontend` family in the `web-frontend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: component/feature boundaries; responsive layout and overflow; state ownership (local/global/URL/server); data fetching/cancellation/invalidation; forms and validation states; loading/empty/error/optimistic states; keyboard/focus/semantics; i18n/RTL.

## Activation boundary

- Positive: in a frontend project, this task must produce “component boundaries, feature folders, rendering and dependency direction”; inspect component/feature boundaries and responsive layout and overflow first.
- Positive: an existing frontend project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad frontend redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `angular` or `html-css` rather than this one.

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

1. **Discover.** Inspect component/feature boundaries and responsive layout and overflow; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use state ownership (local/global/URL/server) and data fetching/cancellation/invalidation to capture what exists before changing it.
3. **Bound.** Confirm the task is `frontend-architecture`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “component boundaries, feature folders, rendering and dependency direction”; preserve forms and validation states and keep unrelated refactoring out.
5. **Verify.** Use loading/empty/error/optimistic states plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured component/feature boundaries; unverified responsive layout and overflow; missing rollback for state ownership (local/global/URL/server); unsafe production or shared-environment change affecting data fetching/cancellation/invalidation.
- Verify forms and validation states before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our frontend project, we need to component boundaries, feature folders, rendering and dependency direction; here are the current component/feature boundaries and responsive layout and overflow.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `angular` or `html-css`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version frontend project with state ownership (local/global/URL/server); expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break data fetching/cancellation/invalidation, leak forms and validation states, or affect production loading/empty/error/optimistic states; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual frontend anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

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
