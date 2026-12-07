---
id: software-architecture-microservices
status: planned
kind: capability
category: foundation
family: software-architecture
title: "contracts, independent deployment, failure isolation and distributed tradeoffs"
updated: 2026-12-07
---

# `software-architecture-microservices` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

contracts, independent deployment, failure isolation and distributed tradeoffs. This capability belongs to the `software-architecture` family in the `foundation` category. It is independently selectable; it does not require the whole `software-architecture` family.



Technology anchors to verify against the installed version: quality attributes and scenarios; bounded contexts and dependency direction; C4/context and container diagrams; ADR alternatives and consequences; modular monolith seams; failure isolation and deployment units; fitness functions and architecture tests.

## Activation boundary

- Positive: a task whose concrete outcome is “contracts, independent deployment, failure isolation and distributed tradeoffs”.
- Positive: an existing project that needs this capability and has a discoverable software-architecture implementation.
- Negative: a broad software-architecture redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `project-discovery` or `security`.

## Topics to author

- contracts
- independent deployment
- failure isolation
- distributed tradeoffs
- quality attributes and scenarios
- bounded contexts and dependency direction
- C4/context and container diagrams
- ADR alternatives and consequences
- modular monolith seams
- failure isolation and deployment units
- fitness functions and architecture tests
- Discovery: how to establish the current software-architecture version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which software-architecture sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the contracts, independent deployment, failure isolation and distributed tradeoffs outcome.

## Likely workflow

1. **Discover.** Establish the actual project context and constraints; identify the decision boundary; apply the smallest safe method; verify with project-native evidence; report uncertainty. For this plan, verify the concrete anchors: quality attributes and scenarios; bounded contexts and dependency direction; C4/context and container diagrams; ADR alternatives and consequences.
2. **Bound.** Confirm the task is `software-architecture-microservices` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Misreading the project version or constraint; applying a generic recommendation to a different stack; claiming a check that was not run; changing scope without acceptance criteria.
- Specific anchors to verify before changing anything: modular monolith seams; failure isolation and deployment units; fitness functions and architecture tests.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “contracts, independent deployment, failure isolation and distributed tradeoffs” in a project that uses software-architecture; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `project-discovery` or `security`; expect this skill not to activate.
- Compatibility: an older or mixed-version software-architecture project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to software-architecture, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`project-discovery`, `security`, `software-architecture`, `software-engineering`, `technical-documentation`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper software-architecture techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- Official software-architecture project documentation; discover the canonical URL from the project repository before authoring. Do not invent a URL.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
