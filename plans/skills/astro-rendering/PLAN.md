---
id: astro-rendering
status: planned
kind: capability
category: full-stack
family: astro
title: "static, server output, endpoints and hydration directives"
updated: 2026-12-07
---

# `astro-rendering` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

static, server output, endpoints and hydration directives. This capability belongs to the `astro` family in the `full-stack` category. It is independently selectable; it does not require the whole `astro` family.



Technology anchors to verify against the installed version: islands and hydration directives; content collections/schemas; Markdown/MDX; endpoints and SSR output; adapters; image optimization; SEO and accessibility.

## Activation boundary

- Positive: a task whose concrete outcome is “static, server output, endpoints and hydration directives”.
- Positive: an existing project that needs this capability and has a discoverable astro implementation.
- Negative: a broad astro redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `frontend` or `html-css`.

## Topics to author

- static
- server output
- endpoints
- hydration directives
- islands and hydration directives
- content collections/schemas
- Markdown/MDX
- endpoints and SSR output
- adapters
- image optimization
- SEO and accessibility
- Discovery: how to establish the current astro version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which astro sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the static, server output, endpoints and hydration directives outcome.

## Likely workflow

1. **Discover.** Detect the framework version, router and rendering model; separate server and client boundaries; implement the smallest vertical slice; verify data, auth and error paths; run framework and browser checks. For this plan, verify the concrete anchors: islands and hydration directives; content collections/schemas; Markdown/MDX; endpoints and SSR output.
2. **Bound.** Confirm the task is `astro-rendering` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Leaking server-only code to the client; missing authorization; cache invalidation mistakes; unbounded data fetching; version-specific APIs used without discovery.
- Specific anchors to verify before changing anything: adapters; image optimization; SEO and accessibility.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “static, server output, endpoints and hydration directives” in a project that uses astro; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `frontend` or `html-css`; expect this skill not to activate.
- Compatibility: an older or mixed-version astro project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to astro, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`astro`, `frontend`, `html-css`, `performance`, `testing`, `typescript`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper astro techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.astro.build/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
