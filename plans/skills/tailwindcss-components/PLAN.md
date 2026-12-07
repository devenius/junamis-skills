---
id: tailwindcss-components
status: planned
kind: capability
category: web-frontend
family: tailwindcss
title: "variants, responsive and dark mode, class composition"
updated: 2026-12-07
---

# `tailwindcss-components` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

variants, responsive and dark mode, class composition. This capability is part of the `tailwindcss` family in the `web-frontend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: theme tokens and CSS variables; content/source detection; variants and responsive prefixes; dark mode strategy; class composition (cn/cva); PostCSS pipeline; output size and conflicts.

## Activation boundary

- Positive: in a tailwindcss project, this task must produce “variants, responsive and dark mode, class composition”; inspect theme tokens and CSS variables and content/source detection first.
- Positive: an existing tailwindcss project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad tailwindcss redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `html-css` or `ui-ux-design` rather than this one.

## Topics to author

- variants
- responsive
- dark mode
- class composition
- theme tokens and CSS variables
- content/source detection
- variants and responsive prefixes
- dark mode strategy
- class composition (cn/cva)
- PostCSS pipeline
- output size and conflicts
- Discovery: how to establish the current tailwindcss version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which tailwindcss sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the variants, responsive and dark mode, class composition outcome.

## Likely workflow

1. **Discover.** Inspect theme tokens and CSS variables and content/source detection; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use variants and responsive prefixes and dark mode strategy to capture what exists before changing it.
3. **Bound.** Confirm the task is `tailwindcss-components`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “variants, responsive and dark mode, class composition”; preserve class composition (cn/cva) and keep unrelated refactoring out.
5. **Verify.** Use PostCSS pipeline plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured theme tokens and CSS variables; unverified content/source detection; missing rollback for variants and responsive prefixes; unsafe production or shared-environment change affecting dark mode strategy.
- Verify class composition (cn/cva) before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our tailwindcss project, we need to variants, responsive and dark mode, class composition; here are the current theme tokens and CSS variables and content/source detection.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `html-css` or `ui-ux-design`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version tailwindcss project with variants and responsive prefixes; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break dark mode strategy, leak class composition (cn/cva), or affect production PostCSS pipeline; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual tailwindcss anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`html-css`, `tailwindcss`, `ui-ux-design`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper tailwindcss techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://tailwindcss.com/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
