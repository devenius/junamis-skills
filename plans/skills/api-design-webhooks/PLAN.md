---
id: api-design-webhooks
status: planned
kind: capability
category: product-integrations
family: api-design
title: "signature verification, replay protection and retries"
updated: 2026-12-07
---

# `api-design-webhooks` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

signature verification, replay protection and retries. This capability belongs to the `api-design` family in the `product-integrations` category. It is independently selectable; it does not require the whole `api-design` family.



Technology anchors to verify against the installed version: resource modeling; HTTP status/errors/problem details; pagination/filtering/versioning; GraphQL schema/resolvers/complexity/auth; gRPC protobuf/deadlines/streams; webhooks/signatures/replay; OpenAPI contract tests.

## Activation boundary

- Positive: a task whose concrete outcome is “signature verification, replay protection and retries”.
- Positive: an existing project that needs this capability and has a discoverable api-design implementation.
- Negative: a broad api-design redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `backend` or `security`.

## Topics to author

- signature verification
- replay protection
- retries
- resource modeling
- HTTP status/errors/problem details
- pagination/filtering/versioning
- GraphQL schema/resolvers/complexity/auth
- gRPC protobuf/deadlines/streams
- webhooks/signatures/replay
- OpenAPI contract tests
- Discovery: how to establish the current api-design version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which api-design sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the signature verification, replay protection and retries outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Identify the provider, API version and event model; use test mode/sandbox; implement idempotent, verified integration paths; cover failure/replay/reconciliation; never use live credentials in tests. For this plan, verify the concrete anchors: resource modeling; HTTP status/errors/problem details; pagination/filtering/versioning; GraphQL schema/resolvers/complexity/auth.
2. **Bound.** Confirm the task is `api-design-webhooks` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unverified webhook signatures; duplicate charges/messages; out-of-order events; live credentials in tests; missing reconciliation.
- Specific anchors to verify before changing anything: gRPC protobuf/deadlines/streams; webhooks/signatures/replay; OpenAPI contract tests.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “signature verification, replay protection and retries” in a project that uses api-design; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `backend` or `security`; expect this skill not to activate.
- Compatibility: an older or mixed-version api-design project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to api-design, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`api-design`, `backend`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper api-design techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://spec.openapis.org/oas/latest.html (verify current version at authoring time)
- https://graphql.org/learn/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
