---
id: rust-language
status: planned
kind: capability
category: languages
family: rust
title: "ownership, borrowing, traits, lifetimes and error types"
updated: 2026-12-07
---

# `rust-language` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

ownership, borrowing, traits, lifetimes and error types. This capability is part of the `rust` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: ownership/borrowing/lifetimes; traits and generics; Result/Error and thiserror/anyhow; async runtimes (Tokio) and cancellation; Cargo features and workspaces; clippy/rustfmt/miri; FFI and unsafe boundaries.

## Activation boundary

- Positive: in a rust project, this task must produce “ownership, borrowing, traits, lifetimes and error types”; inspect ownership/borrowing/lifetimes and traits and generics first.
- Positive: an existing rust project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad rust redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering` rather than this one.

## Topics to author

- ownership
- borrowing
- traits
- lifetimes
- error types
- ownership/borrowing/lifetimes
- traits and generics
- Result/Error and thiserror/anyhow
- async runtimes (Tokio) and cancellation
- Cargo features and workspaces
- clippy/rustfmt/miri
- FFI and unsafe boundaries
- Discovery: how to establish the current rust version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which rust sibling or cross-domain skill owns the rest.

## Likely workflow

1. **Discover.** Inspect ownership/borrowing/lifetimes and traits and generics; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Result/Error and thiserror/anyhow and async runtimes (Tokio) and cancellation to capture what exists before changing it.
3. **Bound.** Confirm the task is `rust-language`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “ownership, borrowing, traits, lifetimes and error types”; preserve Cargo features and workspaces and keep unrelated refactoring out.
5. **Verify.** Use clippy/rustfmt/miri plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured ownership/borrowing/lifetimes; unverified traits and generics; missing rollback for Result/Error and thiserror/anyhow; unsafe production or shared-environment change affecting async runtimes (Tokio) and cancellation.
- Verify Cargo features and workspaces before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our rust project, we need to ownership, borrowing, traits, lifetimes and error types; here are the current ownership/borrowing/lifetimes and traits and generics.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version rust project with Result/Error and thiserror/anyhow; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break async runtimes (Tokio) and cancellation, leak Cargo features and workspaces, or affect production clippy/rustfmt/miri; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual rust anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`rust`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper rust techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://doc.rust-lang.org/book/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
