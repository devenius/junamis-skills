---
id: kotlin-coroutines
status: planned
kind: capability
category: languages
family: kotlin
title: "structured concurrency, flows, cancellation and error handling"
updated: 2026-12-07
---

# `kotlin-coroutines` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

structured concurrency, flows, cancellation and error handling. This capability belongs to the `kotlin` family in the `languages` category. It is independently selectable; it does not require the whole `kotlin` family.



Technology anchors to verify against the installed version: null safety and platform types; sealed classes and data classes; extension functions and DSLs; coroutines, flows and structured concurrency; multiplatform source sets; Java interop and JVM annotations; Gradle Kotlin DSL.

## Activation boundary

- Positive: a task whose concrete outcome is “structured concurrency, flows, cancellation and error handling”.
- Positive: an existing project that needs this capability and has a discoverable kotlin implementation.
- Negative: a broad kotlin redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `java` or `software-engineering`.

## Topics to author

- structured concurrency
- flows
- cancellation
- error handling
- null safety and platform types
- sealed classes and data classes
- extension functions and DSLs
- coroutines, flows and structured concurrency
- multiplatform source sets
- Java interop and JVM annotations
- Gradle Kotlin DSL
- Discovery: how to establish the current kotlin version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which kotlin sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the structured concurrency, flows, cancellation and error handling outcome.

## Likely workflow

1. **Discover.** Detect the language/runtime version and build tool; follow existing module and error conventions; make a small change; run the formatter, type checker and relevant tests; verify runtime behavior. For this plan, verify the concrete anchors: null safety and platform types; sealed classes and data classes; extension functions and DSLs; coroutines, flows and structured concurrency.
2. **Bound.** Confirm the task is `kotlin-coroutines` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Version mismatch; ignored compiler/linter diagnostics; error paths that lose context; unsafe concurrency or resource cleanup; unverified runtime behavior.
- Specific anchors to verify before changing anything: multiplatform source sets; Java interop and JVM annotations; Gradle Kotlin DSL.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “structured concurrency, flows, cancellation and error handling” in a project that uses kotlin; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `java` or `software-engineering`; expect this skill not to activate.
- Compatibility: an older or mixed-version kotlin project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to kotlin, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`java`, `kotlin`, `software-engineering`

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
