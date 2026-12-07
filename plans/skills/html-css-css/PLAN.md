---
id: html-css-css
status: planned
kind: capability
category: web-frontend
family: html-css
title: "cascade, layers, specificity, custom properties and logical properties"
updated: 2026-12-07
---

# `html-css-css` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

cascade, layers, specificity, custom properties and logical properties. This capability is part of the `html-css` family in the `web-frontend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: semantic HTML and landmarks; forms and labels; cascade/layers/specificity; custom properties; logical properties; Grid/Flexbox/container queries; reduced motion; responsive typography.

## Activation boundary

- Positive: in a html-css project, this task must produce “cascade, layers, specificity, custom properties and logical properties”; inspect semantic HTML and landmarks and forms and labels first.
- Positive: an existing html-css project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad html-css redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `frontend-accessibility` rather than this one.

## Topics to author

- cascade
- layers
- specificity
- custom properties
- logical properties
- semantic HTML and landmarks
- forms and labels
- cascade/layers/specificity
- Grid/Flexbox/container queries
- reduced motion
- responsive typography
- Discovery: how to establish the current html-css version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which html-css sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the cascade, layers, specificity, custom properties and logical properties outcome.

## Likely workflow

1. **Discover.** Inspect semantic HTML and landmarks and forms and labels; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use cascade/layers/specificity and custom properties to capture what exists before changing it.
3. **Bound.** Confirm the task is `html-css-css`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “cascade, layers, specificity, custom properties and logical properties”; preserve logical properties and keep unrelated refactoring out.
5. **Verify.** Use Grid/Flexbox/container queries plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured semantic HTML and landmarks; unverified forms and labels; missing rollback for cascade/layers/specificity; unsafe production or shared-environment change affecting custom properties.
- Verify logical properties before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our html-css project, we need to cascade, layers, specificity, custom properties and logical properties; here are the current semantic HTML and landmarks and forms and labels.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `frontend-accessibility`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version html-css project with cascade/layers/specificity; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break custom properties, leak logical properties, or affect production Grid/Flexbox/container queries; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual html-css anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `frontend-accessibility`, `html-css`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper html-css techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://developer.mozilla.org/en-US/docs/Web/HTML (verify current version at authoring time)
- https://developer.mozilla.org/en-US/docs/Web/CSS (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
