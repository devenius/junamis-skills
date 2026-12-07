---
id: kotlin
status: planned
kind: language
category: languages
family: kotlin
title: "Build Kotlin applications for JVM, Android and multiplatform"
updated: 2026-12-07
---

# `kotlin` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build Kotlin applications for JVM, Android and multiplatform. This language is part of the `kotlin` family in the `languages` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `kotlin-language`, `kotlin-coroutines`, `kotlin-tooling`. The family must not require all of them.

Technology anchors to verify against the installed version: null safety and platform types; sealed classes and data classes; extension functions and DSLs; coroutines, flows and structured concurrency; multiplatform source sets; Java interop and JVM annotations; Gradle Kotlin DSL.

## Activation boundary

- Positive: in a kotlin project, this task must produce “Build Kotlin applications for JVM, Android and multiplatform”; inspect null safety and platform types and sealed classes and data classes first.
- Positive: an existing kotlin project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad kotlin redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `java` or `software-engineering` rather than this one.

## Topics to author

- null safety, sealed types, extension functions and DSLs
- structured concurrency, flows, cancellation and error handling
- Gradle, multiplatform source sets and interoperability
- null safety and platform types
- sealed classes and data classes
- extension functions and DSLs
- coroutines, flows and structured concurrency
- multiplatform source sets
- Java interop and JVM annotations
- Gradle Kotlin DSL
- null safety
- sealed types and data classes
- coroutines and flows
- Java interop

## Likely workflow

1. **Discover.** Inspect null safety and platform types and sealed classes and data classes; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use extension functions and DSLs and coroutines, flows and structured concurrency to capture what exists before changing it.
3. **Bound.** Confirm the task is `kotlin`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build Kotlin applications for JVM, Android and multiplatform”; preserve multiplatform source sets and keep unrelated refactoring out.
5. **Verify.** Use Java interop and JVM annotations plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured null safety and platform types; unverified sealed classes and data classes; missing rollback for extension functions and DSLs; unsafe production or shared-environment change affecting coroutines, flows and structured concurrency.
- Verify multiplatform source sets before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our kotlin project, we need to Build Kotlin applications for JVM, Android and multiplatform; here are the current null safety and platform types and sealed classes and data classes.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `java` or `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version kotlin project with extension functions and DSLs; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break coroutines, flows and structured concurrency, leak multiplatform source sets, or affect production Java interop and JVM annotations; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual kotlin anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`java`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper kotlin techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://kotlinlang.org/docs/home.html (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
