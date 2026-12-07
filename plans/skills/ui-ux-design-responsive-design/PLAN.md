---
id: ui-ux-design-responsive-design
status: planned
kind: capability
category: web-frontend
family: ui-ux-design
title: "adaptive layouts, density and breakpoint testing"
updated: 2026-12-07
---

# `ui-ux-design-responsive-design` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

adaptive layouts, density and breakpoint testing. This capability is part of the `ui-ux-design` family in the `web-frontend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: personas/tasks/journeys; information architecture; design tokens and component variants; typography/spacing/color hierarchy; interaction and motion; responsive density; usability and accessibility review.

## Activation boundary

- Positive: in a ui-ux-design project, this task must produce “adaptive layouts, density and breakpoint testing”; inspect breakpoints and fluid type/clamp first.
- Positive: an existing ui-ux-design project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad ui-ux-design redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `frontend-accessibility` rather than this one.

## Topics to author

- adaptive layouts
- density
- breakpoint testing
- breakpoints
- fluid type/clamp
- container queries
- touch targets
- zoom/reflow
- orientation
- responsive testing
- Discovery: how to establish the current ui-ux-design version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which ui-ux-design sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the adaptive layouts, density and breakpoint testing outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect breakpoints and fluid type/clamp; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use container queries and density to capture what exists before changing it.
3. **Bound.** Confirm the task is `ui-ux-design-responsive-design`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “adaptive layouts, density and breakpoint testing”; preserve touch targets and keep unrelated refactoring out.
5. **Verify.** Use zoom/reflow plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured breakpoints; unverified fluid type/clamp; missing rollback for container queries; unsafe production or shared-environment change affecting density.
- Verify touch targets before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our ui-ux-design project, we need to adaptive layouts, density and breakpoint testing; here are the current breakpoints and fluid type/clamp.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `frontend-accessibility`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version ui-ux-design project with container queries; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break density, leak touch targets, or affect production zoom/reflow; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual ui-ux-design anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `frontend-accessibility`, `ui-ux-design`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper ui-ux-design techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.w3.org/WAI/WCAG22/quickref/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
