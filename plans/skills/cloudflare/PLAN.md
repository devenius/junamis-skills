---
id: cloudflare
status: planned
kind: framework
category: infrastructure-devops
family: cloudflare
title: "Build and operate Cloudflare services"
updated: 2026-12-07
---

# `cloudflare` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build and operate Cloudflare services. This framework belongs to the `cloudflare` family in the `infrastructure-devops` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `cloudflare-network`, `cloudflare-workers`, `cloudflare-storage`. The family must not require all of them.

Technology anchors to verify against the installed version: DNS/TLS/CDN; WAF/Tunnel; Workers bindings/routes; R2/KV/D1/Queues; cache rules; limits; observability.

## Activation boundary

- Positive: a task whose concrete outcome is “Build and operate Cloudflare services”.
- Positive: an existing project that needs this capability and has a discoverable cloudflare implementation.
- Negative: a broad cloudflare redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `cloud` or `networking`.

## Topics to author

- DNS, TLS, CDN, WAF, Tunnel and cache
- bindings, edge runtime, queues and durable objects
- R2, KV, D1 and consistency constraints
- DNS/TLS/CDN
- WAF/Tunnel
- Workers bindings/routes
- R2/KV/D1/Queues
- cache rules
- limits
- observability
- Workers bindings
- R2/KV/D1
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.

## Likely workflow

1. **Discover.** Discover the current pipeline/environment/IaC conventions; make a reviewable configuration change; pin versions and permissions; validate locally/plan-only; stop before apply/deploy/publish. For this plan, verify the concrete anchors: DNS/TLS/CDN; WAF/Tunnel; Workers bindings/routes; R2/KV/D1/Queues.
2. **Bound.** Confirm the task is `cloudflare` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unpinned images/actions; excessive permissions; secrets in config; apply before plan review; missing rollback; environment drift.
- Specific anchors to verify before changing anything: cache rules; limits; observability.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build and operate Cloudflare services” in a project that uses cloudflare; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `cloud` or `networking`; expect this skill not to activate.
- Compatibility: an older or mixed-version cloudflare project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to cloudflare, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cloud`, `networking`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

`cloudflare-official`

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper cloudflare techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://developers.cloudflare.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
