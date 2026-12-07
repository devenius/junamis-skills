---
id: github-actions-security
status: planned
kind: capability
category: infrastructure-devops
family: github-actions
title: "token permissions, pinned actions, untrusted inputs and secret boundaries"
updated: 2026-12-07
---

# `github-actions-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

token permissions, pinned actions, untrusted inputs and secret boundaries. This capability is part of the `github-actions` family in the `infrastructure-devops` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: events/jobs/matrices; cache/artifacts; permissions/id-token; pinned action SHAs; untrusted inputs/script injection; environments/approvals/OIDC; reusable workflows.

## Activation boundary

- Positive: in a github-actions project, this task must produce “token permissions, pinned actions, untrusted inputs and secret boundaries”; inspect permissions: least privilege and id-token: write OIDC first.
- Positive: an existing github-actions project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad github-actions redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `devops-ci-cd` or `git` rather than this one.

## Topics to author

- token permissions
- pinned actions
- untrusted inputs
- secret boundaries
- permissions: least privilege
- id-token: write OIDC
- pin actions to full SHA
- pull_request_target risks
- GITHUB_TOKEN scope
- persist-credentials:false
- script injection via github.event fields
- environments/approvals
- secret scoping
- actionlint/zizmor

## Likely workflow

1. **Discover.** Inspect permissions: least privilege and id-token: write OIDC; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use pin actions to full SHA and pull_request_target risks to capture what exists before changing it.
3. **Bound.** Confirm the task is `github-actions-security`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “token permissions, pinned actions, untrusted inputs and secret boundaries”; preserve GITHUB_TOKEN scope and keep unrelated refactoring out.
5. **Verify.** Use persist-credentials:false plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured permissions: least privilege; unverified id-token: write OIDC; missing rollback for pin actions to full SHA; unsafe production or shared-environment change affecting pull_request_target risks.
- Verify GITHUB_TOKEN scope before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our github-actions project, we need to token permissions, pinned actions, untrusted inputs and secret boundaries; here are the current permissions: least privilege and id-token: write OIDC.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `devops-ci-cd` or `git`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version github-actions project with pin actions to full SHA; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break pull_request_target risks, leak GITHUB_TOKEN scope, or affect production persist-credentials:false; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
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
