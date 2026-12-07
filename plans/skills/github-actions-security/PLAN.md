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

## Distinctive scope

token permissions, pinned actions, untrusted inputs and secret boundaries. This capability belongs to the `github-actions` family in the `infrastructure-devops` category. It is independently selectable; it does not require the whole `github-actions` family.



Technology anchors to verify against the installed version: events/jobs/matrices; cache/artifacts; permissions/id-token; pinned action SHAs; untrusted inputs/script injection; environments/approvals/OIDC; reusable workflows.

## Activation boundary

- Positive: a task whose concrete outcome is “token permissions, pinned actions, untrusted inputs and secret boundaries”.
- Positive: an existing project that needs this capability and has a discoverable github-actions implementation.
- Negative: a broad github-actions redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `devops-ci-cd` or `git`.

## Topics to author

- token permissions
- pinned actions
- untrusted inputs
- secret boundaries
- events/jobs/matrices
- cache/artifacts
- permissions/id-token
- pinned action SHAs
- untrusted inputs/script injection
- environments/approvals/OIDC
- reusable workflows
- Discovery: how to establish the current github-actions version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which github-actions sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the token permissions, pinned actions, untrusted inputs and secret boundaries outcome.

## Likely workflow

1. **Discover.** Discover the current pipeline/environment/IaC conventions; make a reviewable configuration change; pin versions and permissions; validate locally/plan-only; stop before apply/deploy/publish. For this plan, verify the concrete anchors: events/jobs/matrices; cache/artifacts; permissions/id-token; pinned action SHAs.
2. **Bound.** Confirm the task is `github-actions-security` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unpinned images/actions; excessive permissions; secrets in config; apply before plan review; missing rollback; environment drift.
- Specific anchors to verify before changing anything: untrusted inputs/script injection; environments/approvals/OIDC; reusable workflows.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “token permissions, pinned actions, untrusted inputs and secret boundaries” in a project that uses github-actions; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `devops-ci-cd` or `git`; expect this skill not to activate.
- Compatibility: an older or mixed-version github-actions project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to github-actions, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
