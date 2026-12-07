---
id: vite
status: planned
kind: framework
category: web-frontend
family: vite
title: "Configure Vite frontend and library builds"
updated: 2026-12-07
---

# `vite` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Configure Vite frontend and library builds. This framework is part of the `vite` family in the `web-frontend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `vite-configuration`, `vite-builds`, `vite-testing`. The family must not require all of them.

Technology anchors to verify against the installed version: plugins and aliases; import.meta.env exposure; server.proxy; build.target/rollupOptions; library mode and dts; source maps; Vitest integration.

## Activation boundary

- Positive: in a vite project, this task must produce “Configure Vite frontend and library builds”; inspect plugins and aliases and import.meta.env exposure first.
- Positive: an existing vite project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad vite redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `javascript` or `typescript` rather than this one.

## Topics to author

- plugins, aliases, env exposure and dev proxy
- targets, chunks, assets, source maps and library packaging
- integration with Vitest, preview and browser compatibility
- plugins and aliases
- import.meta.env exposure
- server.proxy
- build.target/rollupOptions
- library mode and dts
- source maps
- Vitest integration
- env exposure
- dev proxy
- build targets and chunks
- library packaging

## Likely workflow

1. **Discover.** Inspect plugins and aliases and import.meta.env exposure; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use server.proxy and build.target/rollupOptions to capture what exists before changing it.
3. **Bound.** Confirm the task is `vite`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Configure Vite frontend and library builds”; preserve library mode and dts and keep unrelated refactoring out.
5. **Verify.** Use source maps plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured plugins and aliases; unverified import.meta.env exposure; missing rollback for server.proxy; unsafe production or shared-environment change affecting build.target/rollupOptions.
- Verify library mode and dts before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our vite project, we need to Configure Vite frontend and library builds; here are the current plugins and aliases and import.meta.env exposure.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `javascript` or `typescript`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version vite project with server.proxy; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break build.target/rollupOptions, leak library mode and dts, or affect production source maps; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual vite anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`javascript`, `typescript`, `frontend`, `vitest`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper vite techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://vite.dev/guide/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
