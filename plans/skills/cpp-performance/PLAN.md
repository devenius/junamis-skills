---
id: cpp-performance
status: planned
kind: capability
category: languages
family: cpp
title: "profiling, concurrency, ABI and resource usage"
updated: 2026-12-07
---

# `cpp-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

profiling, concurrency, ABI and resource usage. This capability is part of the `cpp` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: RAII and smart pointers; lifetimes/references and move semantics; templates and concepts; undefined behavior and sanitizers; CMake targets and linking; threads/atomics/memory model; ABI and symbol visibility.

## Activation boundary

- Positive: in a cpp project, this task must produce “profiling, concurrency, ABI and resource usage”; inspect RAII and smart pointers and lifetimes/references and move semantics first.
- Positive: an existing cpp project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad cpp redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering` rather than this one.

## Topics to author

- profiling
- concurrency
- ABI
- resource usage
- RAII and smart pointers
- lifetimes/references and move semantics
- templates and concepts
- undefined behavior and sanitizers
- CMake targets and linking
- threads/atomics/memory model
- ABI and symbol visibility
- Discovery: how to establish the current cpp version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which cpp sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the profiling, concurrency, ABI and resource usage outcome.

## Likely workflow

1. **Discover.** Inspect RAII and smart pointers and lifetimes/references and move semantics; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use templates and concepts and undefined behavior and sanitizers to capture what exists before changing it.
3. **Bound.** Confirm the task is `cpp-performance`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “profiling, concurrency, ABI and resource usage”; preserve CMake targets and linking and keep unrelated refactoring out.
5. **Verify.** Use threads/atomics/memory model plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured RAII and smart pointers; unverified lifetimes/references and move semantics; missing rollback for templates and concepts; unsafe production or shared-environment change affecting undefined behavior and sanitizers.
- Verify CMake targets and linking before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our cpp project, we need to profiling, concurrency, ABI and resource usage; here are the current RAII and smart pointers and lifetimes/references and move semantics.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version cpp project with templates and concepts; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break undefined behavior and sanitizers, leak CMake targets and linking, or affect production threads/atomics/memory model; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual cpp anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cpp`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper cpp techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://en.cppreference.com/ (verify current version at authoring time)
- https://isocpp.org/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
