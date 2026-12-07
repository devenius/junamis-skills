---
id: component-libraries-selection
status: planned
kind: capability
category: web-frontend
family: component-libraries
title: "Radix, Headless UI, MUI, Chakra UI or detected library, compatibility and accessible primitives"
updated: 2026-12-07
---

# `component-libraries-selection` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Radix, Headless UI, MUI, Chakra UI or detected library, compatibility and accessible primitives. This capability is part of the `component-libraries` family in the `web-frontend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: Radix/Headless UI/MUI/Chakra selection; accessible primitives; design tokens/theming; composition and escape hatches; upgrade compatibility; bundle and SSR constraints; vendor lock-in boundaries.

## Activation boundary

- Positive: in a component-libraries project, this task must produce “Radix, Headless UI, MUI, Chakra UI or detected library, compatibility and accessible primitives”; inspect Radix/Headless UI/MUI/Chakra selection and accessible primitives first.
- Positive: an existing component-libraries project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad component-libraries redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend-accessibility` or `frontend-components` rather than this one.

## Topics to author

- Radix
- Headless UI
- MUI
- Chakra UI or detected library
- compatibility
- accessible primitives
- Radix/Headless UI/MUI/Chakra selection
- design tokens/theming
- composition and escape hatches
- upgrade compatibility
- bundle and SSR constraints
- vendor lock-in boundaries
- Discovery: how to establish the current component-libraries version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which component-libraries sibling or cross-domain skill owns the rest.

## Likely workflow

1. **Discover.** Inspect Radix/Headless UI/MUI/Chakra selection and accessible primitives; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use design tokens/theming and composition and escape hatches to capture what exists before changing it.
3. **Bound.** Confirm the task is `component-libraries-selection`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Radix, Headless UI, MUI, Chakra UI or detected library, compatibility and accessible primitives”; preserve upgrade compatibility and keep unrelated refactoring out.
5. **Verify.** Use bundle and SSR constraints plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured Radix/Headless UI/MUI/Chakra selection; unverified accessible primitives; missing rollback for design tokens/theming; unsafe production or shared-environment change affecting composition and escape hatches.
- Verify upgrade compatibility before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our component-libraries project, we need to Radix, Headless UI, MUI, Chakra UI or detected library, compatibility and accessible primitives; here are the current Radix/Headless UI/MUI/Chakra selection and accessible primitives.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend-accessibility` or `frontend-components`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version component-libraries project with design tokens/theming; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break composition and escape hatches, leak upgrade compatibility, or affect production bundle and SSR constraints; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual component-libraries anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`component-libraries`, `frontend-accessibility`, `frontend-components`, `ui-ux-design`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper component-libraries techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.radix-ui.com/primitives/docs/overview/introduction (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
