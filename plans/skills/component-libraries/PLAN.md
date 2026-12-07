---
id: component-libraries
status: planned
kind: domain
category: web-frontend
family: component-libraries
title: "Integrate component libraries without locking business logic to UI vendors"
updated: 2026-12-07
---

# `component-libraries` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Integrate component libraries without locking business logic to UI vendors. This domain is part of the `component-libraries` family in the `web-frontend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `component-libraries-selection`, `component-libraries-adaptation`. The family must not require all of them.

Technology anchors to verify against the installed version: Radix/Headless UI/MUI/Chakra selection; accessible primitives; design tokens/theming; composition and escape hatches; upgrade compatibility; bundle and SSR constraints; vendor lock-in boundaries.

## Activation boundary

- Positive: in a component-libraries project, this task must produce “Integrate component libraries without locking business logic to UI vendors”; inspect Radix/Headless UI/MUI/Chakra selection and accessible primitives first.
- Positive: an existing component-libraries project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad component-libraries redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend-components` or `frontend-accessibility` rather than this one.

## Topics to author

- Radix, Headless UI, MUI, Chakra UI or detected library, compatibility and accessible primitives
- design tokens, composition, theming and upgrades
- Radix/Headless UI/MUI/Chakra selection
- accessible primitives
- design tokens/theming
- composition and escape hatches
- upgrade compatibility
- bundle and SSR constraints
- vendor lock-in boundaries
- library selection
- design tokens and theming
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.

## Likely workflow

1. **Discover.** Inspect Radix/Headless UI/MUI/Chakra selection and accessible primitives; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use design tokens/theming and composition and escape hatches to capture what exists before changing it.
3. **Bound.** Confirm the task is `component-libraries`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Integrate component libraries without locking business logic to UI vendors”; preserve upgrade compatibility and keep unrelated refactoring out.
5. **Verify.** Use bundle and SSR constraints plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured Radix/Headless UI/MUI/Chakra selection; unverified accessible primitives; missing rollback for design tokens/theming; unsafe production or shared-environment change affecting composition and escape hatches.
- Verify upgrade compatibility before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our component-libraries project, we need to Integrate component libraries without locking business logic to UI vendors; here are the current Radix/Headless UI/MUI/Chakra selection and accessible primitives.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend-components` or `frontend-accessibility`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version component-libraries project with design tokens/theming; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break composition and escape hatches, leak upgrade compatibility, or affect production bundle and SSR constraints; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual component-libraries anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend-components`, `frontend-accessibility`, `ui-ux-design`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
