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

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build and operate Cloudflare services. This framework is part of the `cloudflare` family in the `infrastructure-devops` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `cloudflare-network`, `cloudflare-workers`, `cloudflare-storage`. The family must not require all of them.

Technology anchors to verify against the installed version: DNS/TLS/CDN; WAF/Tunnel; Workers bindings/routes; R2/KV/D1/Queues; cache rules; limits; observability.

## Activation boundary

- Positive: in a cloudflare project, this task must produce “Build and operate Cloudflare services”; inspect DNS/TLS/CDN and WAF/Tunnel first.
- Positive: an existing cloudflare project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad cloudflare redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `cloud` or `networking` rather than this one.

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

1. **Discover.** Inspect DNS/TLS/CDN and WAF/Tunnel; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Workers bindings/routes and R2/KV/D1/Queues to capture what exists before changing it.
3. **Bound.** Confirm the task is `cloudflare`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build and operate Cloudflare services”; preserve cache rules and keep unrelated refactoring out.
5. **Verify.** Use limits plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured DNS/TLS/CDN; unverified WAF/Tunnel; missing rollback for Workers bindings/routes; unsafe production or shared-environment change affecting R2/KV/D1/Queues.
- Verify cache rules before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our cloudflare project, we need to Build and operate Cloudflare services; here are the current DNS/TLS/CDN and WAF/Tunnel.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `cloud` or `networking`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version cloudflare project with Workers bindings/routes; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break R2/KV/D1/Queues, leak cache rules, or affect production limits; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual cloudflare anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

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
