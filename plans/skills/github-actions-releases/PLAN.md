---
id: github-actions-releases
status: planned
kind: capability
category: infrastructure-devops
family: github-actions
title: "environments, OIDC, approvals and verification"
updated: 2026-12-07
---

# `github-actions-releases` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

environments, OIDC, approvals and verification. This capability is part of the `github-actions` family in the `infrastructure-devops` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: events/jobs/matrices; cache/artifacts; permissions/id-token; pinned action SHAs; untrusted inputs/script injection; environments/approvals/OIDC; reusable workflows.

## Activation boundary

- Positive: in a github-actions project, this task must produce “environments, OIDC, approvals and verification”; inspect events/jobs/matrices and cache/artifacts first.
- Positive: an existing github-actions project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad github-actions redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `devops-ci-cd` or `git` rather than this one.

## Topics to author

- environments
- OIDC
- approvals
- verification
- events/jobs/matrices
- cache/artifacts
- permissions/id-token
- pinned action SHAs
- untrusted inputs/script injection
- environments/approvals/OIDC
- reusable workflows
- Discovery: how to establish the current github-actions version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which github-actions sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the environments, OIDC, approvals and verification outcome.

## Likely workflow

1. **Discover.** Inspect events/jobs/matrices and cache/artifacts; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use permissions/id-token and pinned action SHAs to capture what exists before changing it.
3. **Bound.** Confirm the task is `github-actions-releases`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “environments, OIDC, approvals and verification”; preserve untrusted inputs/script injection and keep unrelated refactoring out.
5. **Verify.** Use environments/approvals/OIDC plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured events/jobs/matrices; unverified cache/artifacts; missing rollback for permissions/id-token; unsafe production or shared-environment change affecting pinned action SHAs.
- Verify untrusted inputs/script injection before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our github-actions project, we need to environments, OIDC, approvals and verification; here are the current events/jobs/matrices and cache/artifacts.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `devops-ci-cd` or `git`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version github-actions project with permissions/id-token; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break pinned action SHAs, leak untrusted inputs/script injection, or affect production environments/approvals/OIDC; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual github-actions anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`devops-ci-cd`, `git`, `github-actions`, `security-supply-chain`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper github-actions techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.github.com/actions (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
