---
id: sql
status: planned
kind: language
category: languages
family: sql
title: "Write correct portable SQL with dialect-aware behavior"
updated: 2026-12-07
---

# `sql` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Write correct portable SQL with dialect-aware behavior. This language is part of the `sql` family in the `languages` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `sql-queries`, `sql-transactions`, `sql-safety`. The family must not require all of them.

Technology anchors to verify against the installed version: joins and aggregation; window functions and CTEs; NULL and three-valued logic; transactions and isolation; indexes and EXPLAIN; parameterization and injection safety; dialect differences.

## Activation boundary

- Positive: in a sql project, this task must produce “Write correct portable SQL with dialect-aware behavior”; inspect joins and aggregation and window functions and CTEs first.
- Positive: an existing sql project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad sql redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `database` rather than this one.

## Topics to author

- joins, window functions, CTEs, null semantics and aggregation
- isolation, atomicity, locking and retries
- parameterization, access controls and migration verification
- joins and aggregation
- window functions and CTEs
- NULL and three-valued logic
- transactions and isolation
- indexes and EXPLAIN
- parameterization and injection safety
- dialect differences
- null semantics
- indexes and plans
- parameterization and safety
- How to select the right child capability by task, stack, version and risk.

## Likely workflow

1. **Discover.** Inspect joins and aggregation and window functions and CTEs; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use NULL and three-valued logic and transactions and isolation to capture what exists before changing it.
3. **Bound.** Confirm the task is `sql`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Write correct portable SQL with dialect-aware behavior”; preserve indexes and EXPLAIN and keep unrelated refactoring out.
5. **Verify.** Use parameterization and injection safety plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured joins and aggregation; unverified window functions and CTEs; missing rollback for NULL and three-valued logic; unsafe production or shared-environment change affecting transactions and isolation.
- Verify indexes and EXPLAIN before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our sql project, we need to Write correct portable SQL with dialect-aware behavior; here are the current joins and aggregation and window functions and CTEs.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `database`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version sql project with NULL and three-valued logic; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break transactions and isolation, leak indexes and EXPLAIN, or affect production parameterization and injection safety; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual sql anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`database`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper sql techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.postgresql.org/docs/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
