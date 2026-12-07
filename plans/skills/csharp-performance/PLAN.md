---
id: csharp-performance
status: planned
kind: capability
category: languages
family: csharp
title: "allocations, diagnostics, cancellation and concurrency"
updated: 2026-12-07
---

# `csharp-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

allocations, diagnostics, cancellation and concurrency. This capability is part of the `csharp` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: nullable reference types; LINQ and generics; records and pattern matching; async/await and CancellationToken; Microsoft.Extensions.DependencyInjection; Span/allocations and GC; dotnet CLI and NuGet packaging.

## Activation boundary

- Positive: in a csharp project, this task must produce “allocations, diagnostics, cancellation and concurrency”; inspect nullable reference types and LINQ and generics first.
- Positive: an existing csharp project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad csharp redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering` rather than this one.

## Topics to author

- allocations
- diagnostics
- cancellation
- concurrency
- nullable reference types
- LINQ and generics
- records and pattern matching
- async/await and CancellationToken
- Microsoft.Extensions.DependencyInjection
- Span/allocations and GC
- dotnet CLI and NuGet packaging
- Discovery: how to establish the current csharp version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which csharp sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the allocations, diagnostics, cancellation and concurrency outcome.

## Likely workflow

1. **Discover.** Inspect nullable reference types and LINQ and generics; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use records and pattern matching and async/await and CancellationToken to capture what exists before changing it.
3. **Bound.** Confirm the task is `csharp-performance`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “allocations, diagnostics, cancellation and concurrency”; preserve Microsoft.Extensions.DependencyInjection and keep unrelated refactoring out.
5. **Verify.** Use Span/allocations and GC plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured nullable reference types; unverified LINQ and generics; missing rollback for records and pattern matching; unsafe production or shared-environment change affecting async/await and CancellationToken.
- Verify Microsoft.Extensions.DependencyInjection before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our csharp project, we need to allocations, diagnostics, cancellation and concurrency; here are the current nullable reference types and LINQ and generics.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version csharp project with records and pattern matching; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break async/await and CancellationToken, leak Microsoft.Extensions.DependencyInjection, or affect production Span/allocations and GC; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual csharp anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`csharp`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper csharp techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://learn.microsoft.com/dotnet/csharp/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
