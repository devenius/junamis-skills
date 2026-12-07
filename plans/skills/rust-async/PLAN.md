---
id: rust-async
status: planned
kind: capability
category: languages
family: rust
title: "runtimes, futures, cancellation and synchronization"
updated: 2026-12-07
---

# `rust-async` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

runtimes, futures, cancellation and synchronization. This capability is part of the `rust` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: ownership/borrowing/lifetimes; traits and generics; Result/Error and thiserror/anyhow; async runtimes (Tokio) and cancellation; Cargo features and workspaces; clippy/rustfmt/miri; FFI and unsafe boundaries.

## Activation boundary

- Positive: in a rust project, this task must produce “runtimes, futures, cancellation and synchronization”; inspect Future/async/await and tokio::spawn and JoinHandle first.
- Positive: an existing rust project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad rust redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering` rather than this one.

## Topics to author

- runtimes
- futures
- cancellation
- synchronization
- Future/async/await
- tokio::spawn and JoinHandle
- drop/cancellation
- tokio::select!
- CancellationToken
- tokio::time::timeout
- Send + 'static bounds
- spawn_blocking
- backpressure
- runtime choice

## Likely workflow

1. **Discover.** Inspect Future/async/await and tokio::spawn and JoinHandle; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use drop/cancellation and tokio::select! to capture what exists before changing it.
3. **Bound.** Confirm the task is `rust-async`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “runtimes, futures, cancellation and synchronization”; preserve CancellationToken and keep unrelated refactoring out.
5. **Verify.** Use tokio::time::timeout plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured Future/async/await; unverified tokio::spawn and JoinHandle; missing rollback for drop/cancellation; unsafe production or shared-environment change affecting tokio::select!.
- Verify CancellationToken before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our rust project, we need to runtimes, futures, cancellation and synchronization; here are the current Future/async/await and tokio::spawn and JoinHandle.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version rust project with drop/cancellation; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break tokio::select!, leak CancellationToken, or affect production tokio::time::timeout; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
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
