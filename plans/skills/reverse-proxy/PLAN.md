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

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Configure reverse proxies and gateways. This framework is part of the `reverse-proxy` family in the `infrastructure-devops` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `reverse-proxy-routing`, `reverse-proxy-security`, `reverse-proxy-implementations`. The family must not require all of them.

Technology anchors to verify against the installed version: host/path routing; TLS/ACME; X-Forwarded-*/trusted proxies; rate limits/auth; load balancing/health checks; caching/compression; nginx/Caddy/Traefik validation.

## Activation boundary

- Positive: in a reverse-proxy project, this task must produce “Configure reverse proxies and gateways”; inspect host/path routing and TLS/ACME first.
- Positive: an existing reverse-proxy project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad reverse-proxy redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `networking` or `linux` rather than this one.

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

1. **Discover.** Inspect host/path routing and TLS/ACME; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use X-Forwarded-*/trusted proxies and rate limits/auth to capture what exists before changing it.
3. **Bound.** Confirm the task is `reverse-proxy`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Configure reverse proxies and gateways”; preserve load balancing/health checks and keep unrelated refactoring out.
5. **Verify.** Use caching/compression plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured host/path routing; unverified TLS/ACME; missing rollback for X-Forwarded-*/trusted proxies; unsafe production or shared-environment change affecting rate limits/auth.
- Verify load balancing/health checks before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our reverse-proxy project, we need to Configure reverse proxies and gateways; here are the current host/path routing and TLS/ACME.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `networking` or `linux`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version reverse-proxy project with X-Forwarded-*/trusted proxies; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break rate limits/auth, leak load balancing/health checks, or affect production caching/compression; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual reverse-proxy anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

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
