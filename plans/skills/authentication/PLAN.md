---
id: authentication
status: planned
kind: domain
category: security-identity
family: authentication
title: "Implement reliable identity and access controls"
updated: 2026-12-07
---

# `authentication` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Implement reliable identity and access controls. This domain belongs to the `authentication` family in the `security-identity` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `authentication-credentials`, `authentication-sessions`, `authentication-oauth-oidc`, `authentication-authorization`, `authentication-service-auth`, `authentication-mobile-auth`. The family must not require all of them.

## Activation boundary

- Positive: a task whose concrete outcome is “Implement reliable identity and access controls”.
- Positive: an existing project that needs this capability and has a discoverable authentication implementation.
- Negative: a broad authentication redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `security` or `backend`.

## Topics to author

- password hashing, verification, reset and MFA
- cookies, rotation, revocation, expiry and fixation
- state, PKCE, redirect URIs and token validation
- RBAC, ABAC, resource ownership and tenant isolation
- API keys, machine identities, scoped tokens and rotation
- secure storage, deep links and refresh token lifecycle
- credential storage and MFA
- session rotation and revocation
- OAuth/OIDC state and PKCE
- RBAC/ABAC and ownership
- service identities and API keys
- mobile token lifecycle

## Likely workflow

1. **Discover.** Identify assets, trust boundaries and the existing identity/security model; define the abuse case; apply deny-by-default and least privilege; test allowed/denied paths; verify evidence and redaction.
2. **Bound.** Confirm the task is `authentication` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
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

- Activation positive: “Implement reliable identity and access controls” in a project that uses authentication; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `security` or `backend`; expect this skill not to activate.
- Compatibility: an older or mixed-version authentication project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to authentication, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`security`, `backend`, `database`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

`supabase-platform`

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

library/skills/auth/SKILL.md — identity provider discovery, deny-by-default server checks, session expiry/rotation, tests for denied/allowed paths.

## Open questions

None.
