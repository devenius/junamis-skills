---
id: tauri
status: planned
kind: framework
category: mobile-desktop
family: tauri
title: "Build Tauri desktop applications"
updated: 2026-12-07
---

# `tauri` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build Tauri desktop applications. This framework is part of the `tauri` family in the `mobile-desktop` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `tauri-architecture`, `tauri-security`, `tauri-release`. The family must not require all of them.

Technology anchors to verify against the installed version: frontend/Rust commands; invoke/events/state; capabilities/permissions; IPC validation; filesystem scope; bundling/signing; updater; platform tests.

## Activation boundary

- Positive: in a tauri project, this task must produce “Build Tauri desktop applications”; inspect frontend/Rust commands and invoke/events/state first.
- Positive: an existing tauri project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad tauri redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `rust` or `frontend` rather than this one.

## Topics to author

- frontend, Rust commands, events and state
- capabilities, IPC validation, filesystem scope and updates
- bundling, signing, testing and platform compatibility
- frontend/Rust commands
- invoke/events/state
- capabilities/permissions
- IPC validation
- filesystem scope
- bundling/signing
- updater
- platform tests
- events and state
- capabilities and IPC validation
- platform compatibility

## Likely workflow

1. **Discover.** Inspect frontend/Rust commands and invoke/events/state; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use capabilities/permissions and IPC validation to capture what exists before changing it.
3. **Bound.** Confirm the task is `tauri`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build Tauri desktop applications”; preserve filesystem scope and keep unrelated refactoring out.
5. **Verify.** Use bundling/signing plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured frontend/Rust commands; unverified invoke/events/state; missing rollback for capabilities/permissions; unsafe production or shared-environment change affecting IPC validation.
- Verify filesystem scope before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our tauri project, we need to Build Tauri desktop applications; here are the current frontend/Rust commands and invoke/events/state.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `rust` or `frontend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version tauri project with capabilities/permissions; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break IPC validation, leak filesystem scope, or affect production bundling/signing; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual tauri anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`rust`, `frontend`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper tauri techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://tauri.app/start/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
