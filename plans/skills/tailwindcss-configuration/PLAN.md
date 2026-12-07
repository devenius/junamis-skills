---
id: tailwindcss-configuration
status: planned
kind: capability
category: web-frontend
family: tailwindcss
title: "version-specific setup, theme tokens and source detection"
updated: 2026-12-07
---

# `tailwindcss-configuration` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

version-specific setup, theme tokens and source detection. This capability belongs to the `tailwindcss` family in the `web-frontend` category. It is independently selectable; it does not require the whole `tailwindcss` family.



Technology anchors to verify against the installed version: theme tokens and CSS variables; content/source detection; variants and responsive prefixes; dark mode strategy; class composition (cn/cva); PostCSS pipeline; output size and conflicts.

## Activation boundary

- Positive: a task whose concrete outcome is “version-specific setup, theme tokens and source detection”.
- Positive: an existing project that needs this capability and has a discoverable tailwindcss implementation.
- Negative: a broad tailwindcss redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `html-css` or `ui-ux-design`.

## Topics to author

- version-specific setup
- theme tokens
- source detection
- theme tokens and CSS variables
- content/source detection
- variants and responsive prefixes
- dark mode strategy
- class composition (cn/cva)
- PostCSS pipeline
- output size and conflicts
- Discovery: how to establish the current tailwindcss version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which tailwindcss sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the version-specific setup, theme tokens and source detection outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Detect the framework, router, component library and styling system; inspect the existing component patterns; implement the smallest accessible change; verify keyboard/focus/responsive/loading states; run the project checks. For this plan, verify the concrete anchors: theme tokens and CSS variables; content/source detection; variants and responsive prefixes; dark mode strategy.
2. **Bound.** Confirm the task is `tailwindcss-configuration` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Client/server boundary mistakes; inaccessible keyboard or focus behavior; missing loading/empty/error states; responsive overflow; mixing component libraries; unverified hydration.
- Specific anchors to verify before changing anything: class composition (cn/cva); PostCSS pipeline; output size and conflicts.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “version-specific setup, theme tokens and source detection” in a project that uses tailwindcss; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `html-css` or `ui-ux-design`; expect this skill not to activate.
- Compatibility: an older or mixed-version tailwindcss project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to tailwindcss, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
