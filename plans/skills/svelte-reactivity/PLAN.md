---
id: svelte-reactivity
status: planned
kind: capability
category: web-frontend
family: svelte
title: "Build Svelte applications and reusable components: version-specific runes or legacy syntax, stores and effects"
updated: 2026-12-07
---

# `svelte-reactivity` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

version-specific runes or legacy syntax, stores and effects. This capability belongs to the `svelte` family in the `web-frontend` category. It is independently selectable; it does not require the whole `svelte` family.



## Activation boundary

- Positive: a task whose concrete outcome is “version-specific runes or legacy syntax, stores and effects”.
- Positive: an existing project that needs this capability and has a discoverable svelte implementation.
- Negative: a broad svelte redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `frontend` or `testing`.

## Topics to author

- components and snippets
- runes vs legacy reactivity
- SvelteKit routing
- accessibility testing
- props, snippets or slots, events and composition
- component behavior, hydration and accessibility
- Discovery: how to establish the current svelte version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which svelte sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the version-specific runes or legacy syntax, stores and effects outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Detect the framework, router, component library and styling system; inspect the existing component patterns; implement the smallest accessible change; verify keyboard/focus/responsive/loading states; run the project checks.
2. **Bound.** Confirm the task is `svelte-reactivity` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

## Failure modes and safety

Client/server boundary mistakes; inaccessible keyboard or focus behavior; missing loading/empty/error states; responsive overflow; mixing component libraries; unverified hydration.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “version-specific runes or legacy syntax, stores and effects” in a project that uses svelte; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `frontend` or `testing`; expect this skill not to activate.
- Compatibility: an older or mixed-version svelte project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to svelte, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `svelte`, `testing`, `typescript`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper svelte techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://svelte.dev/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
