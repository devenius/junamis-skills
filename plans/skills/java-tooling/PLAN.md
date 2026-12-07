---
id: java-tooling
status: planned
kind: capability
category: languages
family: java
title: "Maven, Gradle, test suites and runtime configuration"
updated: 2026-12-07
---

# `java-tooling` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Maven, Gradle, test suites and runtime configuration. This capability is part of the `java` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: records and sealed types; generics and collections; checked/unchecked exceptions; java.util.concurrent and virtual threads; Maven/Gradle toolchains; JFR and heap/GC diagnostics; JPMS and classpath boundaries.

## Activation boundary

- Positive: in a java project, this task must produce “Maven, Gradle, test suites and runtime configuration”; inspect records and sealed types and generics and collections first.
- Positive: an existing java project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad java redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering` rather than this one.

## Topics to author

- Maven
- Gradle
- test suites
- runtime configuration
- records and sealed types
- generics and collections
- checked/unchecked exceptions
- java.util.concurrent and virtual threads
- Maven/Gradle toolchains
- JFR and heap/GC diagnostics
- JPMS and classpath boundaries
- Discovery: how to establish the current java version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which java sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the Maven, Gradle, test suites and runtime configuration outcome.

## Likely workflow

1. **Discover.** Inspect records and sealed types and generics and collections; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use checked/unchecked exceptions and java.util.concurrent and virtual threads to capture what exists before changing it.
3. **Bound.** Confirm the task is `java-tooling`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Maven, Gradle, test suites and runtime configuration”; preserve Maven/Gradle toolchains and keep unrelated refactoring out.
5. **Verify.** Use JFR and heap/GC diagnostics plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured records and sealed types; unverified generics and collections; missing rollback for checked/unchecked exceptions; unsafe production or shared-environment change affecting java.util.concurrent and virtual threads.
- Verify Maven/Gradle toolchains before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our java project, we need to Maven, Gradle, test suites and runtime configuration; here are the current records and sealed types and generics and collections.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version java project with checked/unchecked exceptions; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break java.util.concurrent and virtual threads, leak Maven/Gradle toolchains, or affect production JFR and heap/GC diagnostics; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual java anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`java`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper java techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.oracle.com/en/java/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
