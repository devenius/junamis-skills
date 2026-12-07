---
id: shadcn-ui-registry
status: planned
kind: capability
category: web-frontend
family: shadcn-ui
title: "discover compatible components, inspect dependencies and avoid overwrites"
updated: 2026-12-07
---

# `shadcn-ui-registry` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

discover compatible components, inspect dependencies and avoid overwrites. This capability is part of the `shadcn-ui` family in the `web-frontend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: components.json and registry; copy-in component ownership; variants and tokens; Radix primitives; overwrite/upgrade safety; accessible composition; visual regression.

## Activation boundary

- Positive: in a shadcn-ui project, this task must produce “discover compatible components, inspect dependencies and avoid overwrites”; inspect components.json and registry and copy-in component ownership first.
- Positive: an existing shadcn-ui project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad shadcn-ui redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend-accessibility` or `react` rather than this one.

## Topics to author

- discover compatible components
- inspect dependencies
- avoid overwrites
- components.json and registry
- copy-in component ownership
- variants and tokens
- Radix primitives
- overwrite/upgrade safety
- accessible composition
- visual regression
- Discovery: how to establish the current shadcn-ui version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which shadcn-ui sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the discover compatible components, inspect dependencies and avoid overwrites outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect components.json and registry and copy-in component ownership; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use variants and tokens and Radix primitives to capture what exists before changing it.
3. **Bound.** Confirm the task is `shadcn-ui-registry`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “discover compatible components, inspect dependencies and avoid overwrites”; preserve overwrite/upgrade safety and keep unrelated refactoring out.
5. **Verify.** Use accessible composition plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured components.json and registry; unverified copy-in component ownership; missing rollback for variants and tokens; unsafe production or shared-environment change affecting Radix primitives.
- Verify overwrite/upgrade safety before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our shadcn-ui project, we need to discover compatible components, inspect dependencies and avoid overwrites; here are the current components.json and registry and copy-in component ownership.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend-accessibility` or `react`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version shadcn-ui project with variants and tokens; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break Radix primitives, leak overwrite/upgrade safety, or affect production accessible composition; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual shadcn-ui anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend-accessibility`, `react`, `shadcn-ui`, `tailwindcss`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
