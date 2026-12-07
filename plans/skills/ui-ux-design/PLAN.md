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

## Distinctive scope

Plan coherent and usable product interfaces. This domain belongs to the `ui-ux-design` family in the `web-frontend` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `ui-ux-design-discovery`, `ui-ux-design-design-system`, `ui-ux-design-visual-design`, `ui-ux-design-interaction`, `ui-ux-design-responsive-design`, `ui-ux-design-design-review`. The family must not require all of them.

Technology anchors to verify against the installed version: personas/tasks/journeys; information architecture; design tokens and component variants; typography/spacing/color hierarchy; interaction and motion; responsive density; usability and accessibility review.

## Activation boundary

- Positive: a task whose concrete outcome is “Plan coherent and usable product interfaces”.
- Positive: an existing project that needs this capability and has a discoverable ui-ux-design implementation.
- Negative: a broad ui-ux-design redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `frontend` or `frontend-accessibility`.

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

1. **Discover.** Detect the framework, router, component library and styling system; inspect the existing component patterns; implement the smallest accessible change; verify keyboard/focus/responsive/loading states; run the project checks. For this plan, verify the concrete anchors: personas/tasks/journeys; information architecture; design tokens and component variants; typography/spacing/color hierarchy.
2. **Bound.** Confirm the task is `ui-ux-design` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Client/server boundary mistakes; inaccessible keyboard or focus behavior; missing loading/empty/error states; responsive overflow; mixing component libraries; unverified hydration.
- Specific anchors to verify before changing anything: interaction and motion; responsive density; usability and accessibility review.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Plan coherent and usable product interfaces” in a project that uses ui-ux-design; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `frontend` or `frontend-accessibility`; expect this skill not to activate.
- Compatibility: an older or mixed-version ui-ux-design project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to ui-ux-design, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
