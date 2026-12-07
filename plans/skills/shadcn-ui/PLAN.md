---
id: shadcn-ui
status: planned
kind: framework
category: web-frontend
family: shadcn-ui
title: "Use and maintain shadcn UI components"
updated: 2026-12-07
---

# `shadcn-ui` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Use and maintain shadcn UI components. This framework belongs to the `shadcn-ui` family in the `web-frontend` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `shadcn-ui-registry`, `shadcn-ui-customization`, `shadcn-ui-validation`. The family must not require all of them.

Technology anchors to verify against the installed version: components.json and registry; copy-in component ownership; variants and tokens; Radix primitives; overwrite/upgrade safety; accessible composition; visual regression.

## Activation boundary

- Positive: a task whose concrete outcome is “Use and maintain shadcn UI components”.
- Positive: an existing project that needs this capability and has a discoverable shadcn-ui implementation.
- Negative: a broad shadcn-ui redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `react` or `tailwindcss`.

## Topics to author

- discover compatible components, inspect dependencies and avoid overwrites
- variants, tokens, primitives and accessibility
- behavior, responsive layouts and component regression
- components.json and registry
- copy-in component ownership
- variants and tokens
- Radix primitives
- overwrite/upgrade safety
- accessible composition
- visual regression
- registry and component discovery
- ownership of copied components
- accessible primitives
- upgrade and overwrite safety

## Likely workflow

1. **Discover.** Detect the framework, router, component library and styling system; inspect the existing component patterns; implement the smallest accessible change; verify keyboard/focus/responsive/loading states; run the project checks. For this plan, verify the concrete anchors: components.json and registry; copy-in component ownership; variants and tokens; Radix primitives.
2. **Bound.** Confirm the task is `shadcn-ui` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Client/server boundary mistakes; inaccessible keyboard or focus behavior; missing loading/empty/error states; responsive overflow; mixing component libraries; unverified hydration.
- Specific anchors to verify before changing anything: overwrite/upgrade safety; accessible composition; visual regression.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Use and maintain shadcn UI components” in a project that uses shadcn-ui; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `react` or `tailwindcss`; expect this skill not to activate.
- Compatibility: an older or mixed-version shadcn-ui project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to shadcn-ui, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`react`, `tailwindcss`, `frontend-accessibility`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

`shadcn-official`, `shadcn-community`

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper shadcn-ui techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://ui.shadcn.com/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
