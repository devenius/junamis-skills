---
id: electron
status: planned
kind: framework
category: mobile-desktop
family: electron
title: "Build cross-platform Electron desktop applications"
updated: 2026-12-07
---

# `electron` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build cross-platform Electron desktop applications. This framework is part of the `electron` family in the `mobile-desktop` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `electron-architecture`, `electron-security`, `electron-release`. The family must not require all of them.

Technology anchors to verify against the installed version: main/renderer/preload; contextBridge/IPC; sandbox/contextIsolation; CSP/navigation; electron-builder/forge; auto-update/signing; crash/smoke tests.

## Activation boundary

- Positive: in a electron project, this task must produce “Build cross-platform Electron desktop applications”; inspect main/renderer/preload and contextBridge/IPC first.
- Positive: an existing electron project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad electron redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `javascript` or `nodejs` rather than this one.

## Topics to author

- main, renderer, preload and IPC boundaries
- sandbox, context isolation, navigation and updates
- packaging, signing, auto-updates and smoke tests
- main/renderer/preload
- contextBridge/IPC
- sandbox/contextIsolation
- CSP/navigation
- electron-builder/forge
- auto-update/signing
- crash/smoke tests
- IPC boundaries
- sandbox and context isolation
- packaging
- auto-update

## Likely workflow

1. **Discover.** Inspect main/renderer/preload and contextBridge/IPC; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use sandbox/contextIsolation and CSP/navigation to capture what exists before changing it.
3. **Bound.** Confirm the task is `electron`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build cross-platform Electron desktop applications”; preserve electron-builder/forge and keep unrelated refactoring out.
5. **Verify.** Use auto-update/signing plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured main/renderer/preload; unverified contextBridge/IPC; missing rollback for sandbox/contextIsolation; unsafe production or shared-environment change affecting CSP/navigation.
- Verify electron-builder/forge before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our electron project, we need to Build cross-platform Electron desktop applications; here are the current main/renderer/preload and contextBridge/IPC.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `javascript` or `nodejs`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version electron project with sandbox/contextIsolation; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break CSP/navigation, leak electron-builder/forge, or affect production auto-update/signing; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual electron anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`javascript`, `nodejs`, `frontend`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper electron techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.electronjs.org/docs/latest/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
