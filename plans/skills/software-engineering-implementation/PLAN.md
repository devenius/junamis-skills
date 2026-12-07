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

## Distinctive scope

small changes, existing conventions, acceptance tests and verification. This capability belongs to the `software-engineering` family in the `foundation` category. It is independently selectable; it does not require the whole `software-engineering` family.



Technology anchors to verify against the installed version: characterization tests; small reversible changes; feature flags and expand/contract; trunk-based branches and review; CI checks and diff verification; rollback and recovery; destructive-action approval classes.

## Activation boundary

- Positive: a task whose concrete outcome is “small changes, existing conventions, acceptance tests and verification”.
- Positive: an existing project that needs this capability and has a discoverable software-engineering implementation.
- Negative: a broad software-engineering redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `git` or `performance`.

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

1. **Discover.** Establish the actual project context and constraints; identify the decision boundary; apply the smallest safe method; verify with project-native evidence; report uncertainty. For this plan, verify the concrete anchors: characterization tests; small reversible changes; feature flags and expand/contract; trunk-based branches and review.
2. **Bound.** Confirm the task is `software-engineering-implementation` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Misreading the project version or constraint; applying a generic recommendation to a different stack; claiming a check that was not run; changing scope without acceptance criteria.
- Specific anchors to verify before changing anything: CI checks and diff verification; rollback and recovery; destructive-action approval classes.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “small changes, existing conventions, acceptance tests and verification” in a project that uses software-engineering; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `git` or `performance`; expect this skill not to activate.
- Compatibility: an older or mixed-version software-engineering project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to software-engineering, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
