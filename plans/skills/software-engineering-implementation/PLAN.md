---
id: software-engineering-implementation
status: planned
kind: capability
category: foundation
family: software-engineering
title: "small changes, existing conventions, acceptance tests and verification"
updated: 2026-12-07
---

# `software-engineering-implementation` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

small changes, existing conventions, acceptance tests and verification. This capability is part of the `software-engineering` family in the `foundation` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: characterization tests; small reversible changes; feature flags and expand/contract; trunk-based branches and review; CI checks and diff verification; rollback and recovery; destructive-action approval classes.

## Activation boundary

- Positive: in a software-engineering project, this task must produce “small changes, existing conventions, acceptance tests and verification”; inspect characterization tests and small reversible changes first.
- Positive: an existing software-engineering project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad software-engineering redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `git` or `performance` rather than this one.

## Topics to author

- small changes
- existing conventions
- acceptance tests
- verification
- characterization tests
- small reversible changes
- feature flags and expand/contract
- trunk-based branches and review
- CI checks and diff verification
- rollback and recovery
- destructive-action approval classes
- Discovery: how to establish the current software-engineering version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which software-engineering sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the small changes, existing conventions, acceptance tests and verification outcome.

## Likely workflow

1. **Discover.** Inspect characterization tests and small reversible changes; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use feature flags and expand/contract and trunk-based branches and review to capture what exists before changing it.
3. **Bound.** Confirm the task is `software-engineering-implementation`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “small changes, existing conventions, acceptance tests and verification”; preserve CI checks and diff verification and keep unrelated refactoring out.
5. **Verify.** Use rollback and recovery plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured characterization tests; unverified small reversible changes; missing rollback for feature flags and expand/contract; unsafe production or shared-environment change affecting trunk-based branches and review.
- Verify CI checks and diff verification before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our software-engineering project, we need to small changes, existing conventions, acceptance tests and verification; here are the current characterization tests and small reversible changes.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `git` or `performance`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version software-engineering project with feature flags and expand/contract; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break trunk-based branches and review, leak CI checks and diff verification, or affect production rollback and recovery; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual software-engineering anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`git`, `performance`, `project-discovery`, `security`, `software-engineering`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

`pocock-tdd`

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
