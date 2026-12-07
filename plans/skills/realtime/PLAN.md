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

## Distinctive scope

Build real-time and event-driven user features. This domain belongs to the `realtime` family in the `product-integrations` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `realtime-websockets`, `realtime-sse`, `realtime-synchronization`. The family must not require all of them.

Technology anchors to verify against the installed version: WebSocket handshake/auth; rooms/channels/fan-out; SSE event IDs/reconnect/proxy buffering; ordering/dedup/presence; backpressure/heartbeat/cleanup; scaling/Redis pub-sub; load tests.

## Activation boundary

- Positive: a task whose concrete outcome is “Build real-time and event-driven user features”.
- Positive: an existing project that needs this capability and has a discoverable realtime implementation.
- Negative: a broad realtime redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `backend` or `api-design`.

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

1. **Discover.** Identify the provider, API version and event model; use test mode/sandbox; implement idempotent, verified integration paths; cover failure/replay/reconciliation; never use live credentials in tests. For this plan, verify the concrete anchors: WebSocket handshake/auth; rooms/channels/fan-out; SSE event IDs/reconnect/proxy buffering; ordering/dedup/presence.
2. **Bound.** Confirm the task is `realtime` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unverified webhook signatures; duplicate charges/messages; out-of-order events; live credentials in tests; missing reconciliation.
- Specific anchors to verify before changing anything: backpressure/heartbeat/cleanup; scaling/Redis pub-sub; load tests.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build real-time and event-driven user features” in a project that uses realtime; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `backend` or `api-design`; expect this skill not to activate.
- Compatibility: an older or mixed-version realtime project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to realtime, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
