---
id: realtime
status: planned
kind: domain
category: product-integrations
family: realtime
title: "Build real-time and event-driven user features"
updated: 2026-12-07
---

# `realtime` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build real-time and event-driven user features. This domain is part of the `realtime` family in the `product-integrations` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `realtime-websockets`, `realtime-sse`, `realtime-synchronization`. The family must not require all of them.

Technology anchors to verify against the installed version: WebSocket handshake/auth; rooms/channels/fan-out; SSE event IDs/reconnect/proxy buffering; ordering/dedup/presence; backpressure/heartbeat/cleanup; scaling/Redis pub-sub; load tests.

## Activation boundary

- Positive: in a realtime project, this task must produce “Build real-time and event-driven user features”; inspect WebSocket handshake/auth and rooms/channels/fan-out first.
- Positive: an existing realtime project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad realtime redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `api-design` rather than this one.

## Topics to author

- connection lifecycle, auth, rooms and reconnect
- event IDs, reconnection, proxy buffering and cleanup
- ordering, duplicate handling, presence and backpressure
- WebSocket handshake/auth
- rooms/channels/fan-out
- SSE event IDs/reconnect/proxy buffering
- ordering/dedup/presence
- backpressure/heartbeat/cleanup
- scaling/Redis pub-sub
- load tests
- WebSocket lifecycle
- SSE reconnection
- authorization/rooms
- fan-out/backpressure

## Likely workflow

1. **Discover.** Inspect WebSocket handshake/auth and rooms/channels/fan-out; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use SSE event IDs/reconnect/proxy buffering and ordering/dedup/presence to capture what exists before changing it.
3. **Bound.** Confirm the task is `realtime`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build real-time and event-driven user features”; preserve backpressure/heartbeat/cleanup and keep unrelated refactoring out.
5. **Verify.** Use scaling/Redis pub-sub plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured WebSocket handshake/auth; unverified rooms/channels/fan-out; missing rollback for SSE event IDs/reconnect/proxy buffering; unsafe production or shared-environment change affecting ordering/dedup/presence.
- Verify backpressure/heartbeat/cleanup before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our realtime project, we need to Build real-time and event-driven user features; here are the current WebSocket handshake/auth and rooms/channels/fan-out.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `api-design`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version realtime project with SSE event IDs/reconnect/proxy buffering; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break ordering/dedup/presence, leak backpressure/heartbeat/cleanup, or affect production scaling/Redis pub-sub; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual realtime anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `api-design`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper realtime techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

library/skills/realtime/SKILL.md — transport discovery, authorize before subscribe, reconnect/heartbeat/cleanup, bounded fan-out.

## Open questions

None.
