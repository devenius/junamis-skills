---
id: firebase-persistence
status: planned
kind: capability
category: data-persistence
family: firebase
title: "Firestore data modeling, indexes, offline behavior and cost"
updated: 2026-12-07
---

# `firebase-persistence` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Firestore data modeling, indexes, offline behavior and cost. This capability is part of the `firebase` family in the `data-persistence` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: Auth/providers/custom claims; Firestore modeling/rules; composite indexes/offline cache; Cloud Functions/emulators; Hosting; cost/quotas; security rules tests.

## Activation boundary

- Positive: in a firebase project, this task must produce “Firestore data modeling, indexes, offline behavior and cost”; inspect Auth/providers/custom claims and Firestore modeling/rules first.
- Positive: an existing firebase project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad firebase redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `authentication` or `database` rather than this one.

## Topics to author

- Firestore data modeling
- indexes
- offline behavior
- cost
- Auth/providers/custom claims
- Firestore modeling/rules
- composite indexes/offline cache
- Cloud Functions/emulators
- Hosting
- cost/quotas
- security rules tests
- Discovery: how to establish the current firebase version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which firebase sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the Firestore data modeling, indexes, offline behavior and cost outcome.

## Likely workflow

1. **Discover.** Inspect Auth/providers/custom claims and Firestore modeling/rules; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use composite indexes/offline cache and Cloud Functions/emulators to capture what exists before changing it.
3. **Bound.** Confirm the task is `firebase-persistence`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Firestore data modeling, indexes, offline behavior and cost”; preserve Hosting and keep unrelated refactoring out.
5. **Verify.** Use cost/quotas plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured Auth/providers/custom claims; unverified Firestore modeling/rules; missing rollback for composite indexes/offline cache; unsafe production or shared-environment change affecting Cloud Functions/emulators.
- Verify Hosting before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our firebase project, we need to Firestore data modeling, indexes, offline behavior and cost; here are the current Auth/providers/custom claims and Firestore modeling/rules.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `authentication` or `database`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version firebase project with composite indexes/offline cache; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break Cloud Functions/emulators, leak Hosting, or affect production cost/quotas; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual firebase anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`authentication`, `database`, `firebase`, `mobile`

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
