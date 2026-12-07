---
id: authentication-service-auth
status: planned
kind: capability
category: security-identity
family: authentication
title: "API keys, machine identities, scoped tokens and rotation"
updated: 2026-12-07
---

# `authentication-service-auth` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

API keys, machine identities, scoped tokens and rotation. This capability belongs to the `authentication` family in the `security-identity` category. It is independently selectable; it does not require the whole `authentication` family.



## Activation boundary

- Positive: a task whose concrete outcome is “API keys, machine identities, scoped tokens and rotation”.
- Positive: an existing project that needs this capability and has a discoverable authentication implementation.
- Negative: a broad authentication redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `backend` or `database`.

## Topics to author

- API keys
- machine identities
- scoped tokens
- rotation
- Discovery: how to establish the current authentication version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which authentication sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the API keys, machine identities, scoped tokens and rotation outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Identify assets, trust boundaries and the existing identity/security model; define the abuse case; apply deny-by-default and least privilege; test allowed/denied paths; verify evidence and redaction.
2. **Bound.** Confirm the task is `authentication-service-auth` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

## Failure modes and safety

Trusting client-side checks; secret leakage; weak session/token lifecycle; missing CSRF/redirect validation; audit findings without evidence.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “API keys, machine identities, scoped tokens and rotation” in a project that uses authentication; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `backend` or `database`; expect this skill not to activate.
- Compatibility: an older or mixed-version authentication project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to authentication, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`authentication`, `backend`, `database`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper authentication techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
