---
id: software-engineering-debugging
status: planned
kind: capability
category: foundation
family: software-engineering
title: "reproduce, isolate, hypothesis, evidence and regression"
updated: 2026-12-07
---

# `software-engineering-debugging` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

reproduce, isolate, hypothesis, evidence and regression. This capability is part of the `software-engineering` family in the `foundation` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: characterization tests; small reversible changes; feature flags and expand/contract; trunk-based branches and review; CI checks and diff verification; rollback and recovery; destructive-action approval classes.

## Activation boundary

- Positive: in a software-engineering project, this task must produce “reproduce, isolate, hypothesis, evidence and regression”; inspect reproduce reliably and minimize the case first.
- Positive: an existing software-engineering project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad software-engineering redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `git` or `performance` rather than this one.

## Topics to author

- reproduce
- isolate
- hypothesis
- evidence
- regression
- reproduce reliably
- minimize the case
- git bisect
- instrumentation/logs
- hypothesis and discriminator
- debugger/breakpoints
- strace/ltrace
- failing regression test
- root cause vs symptom

## Likely workflow

1. **Discover.** Inspect reproduce reliably and minimize the case; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use git bisect and instrumentation/logs to capture what exists before changing it.
3. **Bound.** Confirm the task is `software-engineering-debugging`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “reproduce, isolate, hypothesis, evidence and regression”; preserve hypothesis and discriminator and keep unrelated refactoring out.
5. **Verify.** Use debugger/breakpoints plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured reproduce reliably; unverified minimize the case; missing rollback for git bisect; unsafe production or shared-environment change affecting instrumentation/logs.
- Verify hypothesis and discriminator before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our software-engineering project, we need to reproduce, isolate, hypothesis, evidence and regression; here are the current reproduce reliably and minimize the case.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `git` or `performance`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version software-engineering project with git bisect; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break instrumentation/logs, leak hypothesis and discriminator, or affect production debugger/breakpoints; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual software-engineering anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`git`, `performance`, `project-discovery`, `security`, `software-engineering`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper software-engineering techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- Official software-engineering project documentation; discover the canonical URL from the project repository before authoring. Do not invent a URL.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
