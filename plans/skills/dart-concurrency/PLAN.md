---
id: dart-concurrency
status: planned
kind: capability
category: languages
family: dart
title: "isolates, streams and lifecycle"
updated: 2026-12-07
---

# `dart-concurrency` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

isolates, streams and lifecycle. This capability is part of the `dart` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: null safety and soundness; generics and patterns; async/await and streams; isolates and event loop; pubspec and analyzer; Flutter interop; dart test.

## Activation boundary

- Positive: in a dart project, this task must produce “isolates, streams and lifecycle”; inspect null safety and soundness and generics and patterns first.
- Positive: an existing dart project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad dart redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering` rather than this one.

## Topics to author

- isolates
- streams
- lifecycle
- null safety and soundness
- generics and patterns
- async/await and streams
- isolates and event loop
- pubspec and analyzer
- Flutter interop
- dart test
- Discovery: how to establish the current dart version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which dart sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the isolates, streams and lifecycle outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect null safety and soundness and generics and patterns; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use async/await and streams and isolates and event loop to capture what exists before changing it.
3. **Bound.** Confirm the task is `dart-concurrency`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “isolates, streams and lifecycle”; preserve pubspec and analyzer and keep unrelated refactoring out.
5. **Verify.** Use Flutter interop plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured null safety and soundness; unverified generics and patterns; missing rollback for async/await and streams; unsafe production or shared-environment change affecting isolates and event loop.
- Verify pubspec and analyzer before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our dart project, we need to isolates, streams and lifecycle; here are the current null safety and soundness and generics and patterns.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version dart project with async/await and streams; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break isolates and event loop, leak pubspec and analyzer, or affect production Flutter interop; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual dart anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`dart`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper dart techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://dart.dev/guides (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
