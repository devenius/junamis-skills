---
id: ui-ux-design
status: planned
kind: domain
category: web-frontend
family: ui-ux-design
title: "Plan coherent and usable product interfaces"
updated: 2026-12-07
---

# `ui-ux-design` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Plan coherent and usable product interfaces. This domain is part of the `ui-ux-design` family in the `web-frontend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `ui-ux-design-discovery`, `ui-ux-design-design-system`, `ui-ux-design-visual-design`, `ui-ux-design-interaction`, `ui-ux-design-responsive-design`, `ui-ux-design-design-review`. The family must not require all of them.

Technology anchors to verify against the installed version: personas/tasks/journeys; information architecture; design tokens and component variants; typography/spacing/color hierarchy; interaction and motion; responsive density; usability and accessibility review.

## Activation boundary

- Positive: in a ui-ux-design project, this task must produce “Plan coherent and usable product interfaces”; inspect personas/tasks/journeys and information architecture first.
- Positive: an existing ui-ux-design project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad ui-ux-design redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `frontend-accessibility` rather than this one.

## Topics to author

- personas, tasks, journeys and information architecture
- tokens, component variants, documentation and consistency
- typography, spacing, hierarchy, color and iconography
- focus, motion, touch, error prevention and feedback
- adaptive layouts, density and breakpoint testing
- usability, accessibility, consistency and visual acceptance
- personas/tasks/journeys
- information architecture
- design tokens and component variants
- typography/spacing/color hierarchy
- interaction and motion
- responsive density
- usability and accessibility review
- How to select the right child capability by task, stack, version and risk.

## Likely workflow

1. **Discover.** Inspect personas/tasks/journeys and information architecture; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use design tokens and component variants and typography/spacing/color hierarchy to capture what exists before changing it.
3. **Bound.** Confirm the task is `ui-ux-design`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Plan coherent and usable product interfaces”; preserve interaction and motion and keep unrelated refactoring out.
5. **Verify.** Use responsive density plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured personas/tasks/journeys; unverified information architecture; missing rollback for design tokens and component variants; unsafe production or shared-environment change affecting typography/spacing/color hierarchy.
- Verify interaction and motion before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our ui-ux-design project, we need to Plan coherent and usable product interfaces; here are the current personas/tasks/journeys and information architecture.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `frontend-accessibility`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version ui-ux-design project with design tokens and component variants; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break typography/spacing/color hierarchy, leak interaction and motion, or affect production responsive density; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual ui-ux-design anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `frontend-accessibility`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

`vercel-design`, `anthropic-ui`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
