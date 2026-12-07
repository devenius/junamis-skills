---
id: html-css
status: planned
kind: domain
category: web-frontend
family: html-css
title: "Implement standards-based web interfaces"
updated: 2026-12-07
---

# `html-css` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Implement standards-based web interfaces. This domain is part of the `html-css` family in the `web-frontend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `html-css-html`, `html-css-css`, `html-css-layouts`, `html-css-motion`. The family must not require all of them.

Technology anchors to verify against the installed version: semantic HTML and landmarks; forms and labels; cascade/layers/specificity; custom properties; logical properties; Grid/Flexbox/container queries; reduced motion; responsive typography.

## Activation boundary

- Positive: in a html-css project, this task must produce “Implement standards-based web interfaces”; inspect semantic HTML and landmarks and forms and labels first.
- Positive: an existing html-css project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad html-css redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `frontend-accessibility` rather than this one.

## Topics to author

- semantic elements, forms, document structure and accessibility
- cascade, layers, specificity, custom properties and logical properties
- Grid, Flexbox, container queries and responsive typography
- reduced motion, transitions, animation and performance
- semantic HTML and landmarks
- forms and labels
- cascade/layers/specificity
- custom properties
- logical properties
- Grid/Flexbox/container queries
- reduced motion
- responsive typography
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.

## Likely workflow

1. **Discover.** Inspect semantic HTML and landmarks and forms and labels; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use cascade/layers/specificity and custom properties to capture what exists before changing it.
3. **Bound.** Confirm the task is `html-css`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Implement standards-based web interfaces”; preserve logical properties and keep unrelated refactoring out.
5. **Verify.** Use Grid/Flexbox/container queries plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured semantic HTML and landmarks; unverified forms and labels; missing rollback for cascade/layers/specificity; unsafe production or shared-environment change affecting custom properties.
- Verify logical properties before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our html-css project, we need to Implement standards-based web interfaces; here are the current semantic HTML and landmarks and forms and labels.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `frontend-accessibility`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version html-css project with cascade/layers/specificity; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break custom properties, leak logical properties, or affect production Grid/Flexbox/container queries; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual html-css anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `frontend-accessibility`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
