---
id: go-operations
status: planned
kind: capability
category: languages
family: go
title: "profiling, testing, static builds and deployment"
updated: 2026-12-07
---

# `go-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

profiling, testing, static builds and deployment. This capability is part of the `go` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: interfaces and generics; errors.Is/As and wrapping; modules and internal packages; goroutines/channels/select; context cancellation and deadlines; pprof and race detector; static builds and cross-compilation.

## Activation boundary

- Positive: in a go project, this task must produce “profiling, testing, static builds and deployment”; inspect interfaces and generics and errors.Is/As and wrapping first.
- Positive: an existing go project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad go redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering` rather than this one.

## Topics to author

- profiling
- testing
- static builds
- deployment
- interfaces and generics
- errors.Is/As and wrapping
- modules and internal packages
- goroutines/channels/select
- context cancellation and deadlines
- pprof and race detector
- static builds and cross-compilation
- Discovery: how to establish the current go version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which go sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the profiling, testing, static builds and deployment outcome.

## Likely workflow

1. **Discover.** Inspect interfaces and generics and errors.Is/As and wrapping; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use modules and internal packages and goroutines/channels/select to capture what exists before changing it.
3. **Bound.** Confirm the task is `go-operations`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “profiling, testing, static builds and deployment”; preserve context cancellation and deadlines and keep unrelated refactoring out.
5. **Verify.** Use pprof and race detector plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured interfaces and generics; unverified errors.Is/As and wrapping; missing rollback for modules and internal packages; unsafe production or shared-environment change affecting goroutines/channels/select.
- Verify context cancellation and deadlines before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our go project, we need to profiling, testing, static builds and deployment; here are the current interfaces and generics and errors.Is/As and wrapping.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version go project with modules and internal packages; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break goroutines/channels/select, leak context cancellation and deadlines, or affect production pprof and race detector; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual go anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`go`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper go techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://go.dev/doc/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
