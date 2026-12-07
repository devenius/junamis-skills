---
id: object-storage-providers
status: planned
kind: capability
category: data-persistence
family: object-storage
title: "S3-compatible storage, R2, GCS or Azure Blob"
updated: 2026-12-07
---

# `object-storage-providers` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

S3-compatible storage, R2, GCS or Azure Blob. This capability is part of the `object-storage` family in the `data-persistence` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: signed URLs; multipart uploads; content validation/size limits; retention/encryption/access policies; CDN/cache headers; image variants; provider portability S3/R2/GCS/Azure.

## Activation boundary

- Positive: in a object-storage project, this task must produce “S3-compatible storage, R2, GCS or Azure Blob”; inspect signed URLs and multipart uploads first.
- Positive: an existing object-storage project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad object-storage redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `cloud` rather than this one.

## Topics to author

- S3-compatible storage
- GCS or Azure Blob
- signed URLs
- multipart uploads
- content validation/size limits
- retention/encryption/access policies
- CDN/cache headers
- image variants
- provider portability S3/R2/GCS/Azure
- Discovery: how to establish the current object-storage version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which object-storage sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the S3-compatible storage, R2, GCS or Azure Blob outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect signed URLs and multipart uploads; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use content validation/size limits and retention/encryption/access policies to capture what exists before changing it.
3. **Bound.** Confirm the task is `object-storage-providers`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “S3-compatible storage, R2, GCS or Azure Blob”; preserve CDN/cache headers and keep unrelated refactoring out.
5. **Verify.** Use image variants plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured signed URLs; unverified multipart uploads; missing rollback for content validation/size limits; unsafe production or shared-environment change affecting retention/encryption/access policies.
- Verify CDN/cache headers before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our object-storage project, we need to S3-compatible storage, R2, GCS or Azure Blob; here are the current signed URLs and multipart uploads.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `cloud`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version object-storage project with content validation/size limits; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break retention/encryption/access policies, leak CDN/cache headers, or affect production image variants; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual object-storage anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `cloud`, `object-storage`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper object-storage techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.aws.amazon.com/s3/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
