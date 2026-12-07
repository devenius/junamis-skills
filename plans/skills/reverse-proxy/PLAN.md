---
id: reverse-proxy
status: planned
kind: framework
category: infrastructure-devops
family: reverse-proxy
title: "Configure reverse proxies and gateways"
updated: 2026-12-07
---

# `reverse-proxy` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Configure reverse proxies and gateways. This framework belongs to the `reverse-proxy` family in the `infrastructure-devops` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `reverse-proxy-routing`, `reverse-proxy-security`, `reverse-proxy-implementations`. The family must not require all of them.

Technology anchors to verify against the installed version: host/path routing; TLS/ACME; X-Forwarded-*/trusted proxies; rate limits/auth; load balancing/health checks; caching/compression; nginx/Caddy/Traefik validation.

## Activation boundary

- Positive: a task whose concrete outcome is “Configure reverse proxies and gateways”.
- Positive: an existing project that needs this capability and has a discoverable reverse-proxy implementation.
- Negative: a broad reverse-proxy redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `networking` or `linux`.

## Topics to author

- host rules, path rewrites, forwarding and load balancing
- TLS, trusted proxy headers, access controls and rate limits
- Nginx, Caddy or Traefik configuration and validation
- host/path routing
- TLS/ACME
- X-Forwarded-*/trusted proxies
- rate limits/auth
- load balancing/health checks
- caching/compression
- nginx/Caddy/Traefik validation
- TLS/trusted headers
- rate limits/access
- load balancing
- caching

## Likely workflow

1. **Discover.** Discover the current pipeline/environment/IaC conventions; make a reviewable configuration change; pin versions and permissions; validate locally/plan-only; stop before apply/deploy/publish. For this plan, verify the concrete anchors: host/path routing; TLS/ACME; X-Forwarded-*/trusted proxies; rate limits/auth.
2. **Bound.** Confirm the task is `reverse-proxy` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unpinned images/actions; excessive permissions; secrets in config; apply before plan review; missing rollback; environment drift.
- Specific anchors to verify before changing anything: load balancing/health checks; caching/compression; nginx/Caddy/Traefik validation.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Configure reverse proxies and gateways” in a project that uses reverse-proxy; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `networking` or `linux`; expect this skill not to activate.
- Compatibility: an older or mixed-version reverse-proxy project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to reverse-proxy, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`networking`, `linux`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper reverse-proxy techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://nginx.org/en/docs/ (verify current version at authoring time)
- https://caddyserver.com/docs/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
