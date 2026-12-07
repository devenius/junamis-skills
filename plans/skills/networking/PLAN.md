---
id: networking
status: planned
kind: domain
category: infrastructure-devops
family: networking
title: "Design and troubleshoot application networking"
updated: 2026-12-07
---

# `networking` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Design and troubleshoot application networking. This domain is part of the `networking` family in the `infrastructure-devops` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `networking-protocols`, `networking-topology`, `networking-diagnostics`. The family must not require all of them.

Technology anchors to verify against the installed version: DNS/HTTP/TLS/TCP; subnets/routing/VPN; reachability/dig/mtr/curl; packet capture/tcpdump; firewall changes; load balancing; WebSocket/proxies.

## Activation boundary

- Positive: in a networking project, this task must produce “Design and troubleshoot application networking”; inspect DNS/HTTP/TLS/TCP and subnets/routing/VPN first.
- Positive: an existing networking project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad networking redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `linux` or `security` rather than this one.

## Topics to author

- DNS, HTTP, TLS, TCP and WebSockets
- segmentation, routing, VPNs, Tailscale and private services
- reachability, packet evidence, DNS failures and safe firewall changes
- DNS/HTTP/TLS/TCP
- subnets/routing/VPN
- reachability/dig/mtr/curl
- packet capture/tcpdump
- firewall changes
- load balancing
- WebSocket/proxies
- segmentation/routing/VPN
- reachability diagnostics
- packet evidence
- How to select the right child capability by task, stack, version and risk.

## Likely workflow

1. **Discover.** Inspect DNS/HTTP/TLS/TCP and subnets/routing/VPN; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use reachability/dig/mtr/curl and packet capture/tcpdump to capture what exists before changing it.
3. **Bound.** Confirm the task is `networking`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Design and troubleshoot application networking”; preserve firewall changes and keep unrelated refactoring out.
5. **Verify.** Use load balancing plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured DNS/HTTP/TLS/TCP; unverified subnets/routing/VPN; missing rollback for reachability/dig/mtr/curl; unsafe production or shared-environment change affecting packet capture/tcpdump.
- Verify firewall changes before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our networking project, we need to Design and troubleshoot application networking; here are the current DNS/HTTP/TLS/TCP and subnets/routing/VPN.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `linux` or `security`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version networking project with reachability/dig/mtr/curl; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break packet capture/tcpdump, leak firewall changes, or affect production load balancing; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual networking anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`linux`, `security`, `devops`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper networking techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://developer.mozilla.org/en-US/docs/Web/Network (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
