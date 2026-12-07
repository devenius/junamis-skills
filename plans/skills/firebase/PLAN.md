---
id: firebase
status: planned
kind: framework
category: data-persistence
family: firebase
title: "Build applications using Firebase services"
updated: 2026-12-07
---

# `firebase` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build applications using Firebase services. This framework belongs to the `firebase` family in the `data-persistence` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `firebase-auth`, `firebase-persistence`, `firebase-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: Auth/providers/custom claims; Firestore modeling/rules; composite indexes/offline cache; Cloud Functions/emulators; Hosting; cost/quotas; security rules tests.

## Activation boundary

- Positive: a task whose concrete outcome is “Build applications using Firebase services”.
- Positive: an existing project that needs this capability and has a discoverable firebase implementation.
- Negative: a broad firebase redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `authentication` or `database`.

## Topics to author

- identity, security rules and token validation
- Firestore data modeling, indexes, offline behavior and cost
- functions, emulators, hosting and security testing
- Auth/providers/custom claims
- Firestore modeling/rules
- composite indexes/offline cache
- Cloud Functions/emulators
- Hosting
- cost/quotas
- security rules tests
- auth and rules
- Firestore modeling
- indexes and offline
- functions/emulators

## Likely workflow

1. **Discover.** Detect the database/engine version, schema and access path; measure or inspect the current behavior; apply the smallest safe change; verify with a copy or fixture; document rollback and data loss. For this plan, verify the concrete anchors: Auth/providers/custom claims; Firestore modeling/rules; composite indexes/offline cache; Cloud Functions/emulators.
2. **Bound.** Confirm the task is `firebase` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Destructive migration; missing backup/rollback; lock contention; N+1 queries; tenant isolation gaps; unverified query plans.
- Specific anchors to verify before changing anything: Hosting; cost/quotas; security rules tests.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build applications using Firebase services” in a project that uses firebase; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `authentication` or `database`; expect this skill not to activate.
- Compatibility: an older or mixed-version firebase project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to firebase, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`authentication`, `database`, `mobile`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper firebase techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://firebase.google.com/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
