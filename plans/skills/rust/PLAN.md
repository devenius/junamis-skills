---
id: rust
status: planned
kind: language
category: languages
family: rust
title: "Build safe and reliable Rust applications"
updated: 2026-12-07
---

# `rust` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build safe and reliable Rust applications. This language belongs to the `rust` family in the `languages` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `rust-language`, `rust-async`, `rust-tooling`. The family must not require all of them.

Technology anchors to verify against the installed version: ownership/borrowing/lifetimes; traits and generics; Result/Error and thiserror/anyhow; async runtimes (Tokio) and cancellation; Cargo features and workspaces; clippy/rustfmt/miri; FFI and unsafe boundaries.

## Activation boundary

- Positive: a task whose concrete outcome is “Build safe and reliable Rust applications”.
- Positive: an existing project that needs this capability and has a discoverable rust implementation.
- Negative: a broad rust redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `software-engineering`.

## Topics to author

- ownership, borrowing, traits, lifetimes and error types
- runtimes, futures, cancellation and synchronization
- Cargo, clippy, tests, FFI boundaries and builds
- ownership/borrowing/lifetimes
- traits and generics
- Result/Error and thiserror/anyhow
- async runtimes (Tokio) and cancellation
- Cargo features and workspaces
- clippy/rustfmt/miri
- FFI and unsafe boundaries
- ownership and borrowing
- lifetimes
- Result and error types
- async runtimes

## Likely workflow

1. **Discover.** Detect the language/runtime version and build tool; follow existing module and error conventions; make a small change; run the formatter, type checker and relevant tests; verify runtime behavior. For this plan, verify the concrete anchors: ownership/borrowing/lifetimes; traits and generics; Result/Error and thiserror/anyhow; async runtimes (Tokio) and cancellation.
2. **Bound.** Confirm the task is `rust` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Version mismatch; ignored compiler/linter diagnostics; error paths that lose context; unsafe concurrency or resource cleanup; unverified runtime behavior.
- Specific anchors to verify before changing anything: Cargo features and workspaces; clippy/rustfmt/miri; FFI and unsafe boundaries.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build safe and reliable Rust applications” in a project that uses rust; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `software-engineering`; expect this skill not to activate.
- Compatibility: an older or mixed-version rust project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to rust, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`software-engineering`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
