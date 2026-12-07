---
id: fastapi-concurrency
status: planned
kind: capability
category: backend
family: fastapi
title: "async boundaries, lifespan, background tasks and pooling"
updated: 2026-12-07
---

# `fastapi-concurrency` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

async boundaries, lifespan, background tasks and pooling. This capability is part of the `fastapi` family in the `backend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: APIRouter and Pydantic models; dependency injection/yield; async vs sync endpoints/threadpool; lifespan/startup/shutdown; BackgroundTasks; OAuth2/security dependencies; SQLAlchemy/async driver; TestClient/httpx.

## Activation boundary

- Positive: in a fastapi project, this task must produce “async boundaries, lifespan, background tasks and pooling”; inspect async def endpoints vs def endpoints in the threadpool and Depends with yield and cleanup first.
- Positive: an existing fastapi project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad fastapi redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `api-design` or `backend` rather than this one.

## Topics to author

- async boundaries
- lifespan
- background tasks
- pooling
- async def endpoints vs def endpoints in the threadpool
- Depends with yield and cleanup
- lifespan startup/shutdown
- BackgroundTasks
- async DB driver (asyncpg/psycopg) and pool size
- anyio.to_thread for blocking work
- uvicorn/gunicorn workers
- asyncio.Semaphore and timeouts
- Discovery: how to establish the current fastapi version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which fastapi sibling or cross-domain skill owns the rest.

## Likely workflow

1. **Discover.** Inspect async def endpoints vs def endpoints in the threadpool and Depends with yield and cleanup; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use lifespan startup/shutdown and BackgroundTasks to capture what exists before changing it.
3. **Bound.** Confirm the task is `fastapi-concurrency`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “async boundaries, lifespan, background tasks and pooling”; preserve async DB driver (asyncpg/psycopg) and pool size and keep unrelated refactoring out.
5. **Verify.** Use anyio.to_thread for blocking work plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured async def endpoints vs def endpoints in the threadpool; unverified Depends with yield and cleanup; missing rollback for lifespan startup/shutdown; unsafe production or shared-environment change affecting BackgroundTasks.
- Verify async DB driver (asyncpg/psycopg) and pool size before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our fastapi project, we need to async boundaries, lifespan, background tasks and pooling; here are the current async def endpoints vs def endpoints in the threadpool and Depends with yield and cleanup.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `api-design` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version fastapi project with lifespan startup/shutdown; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break BackgroundTasks, leak async DB driver (asyncpg/psycopg) and pool size, or affect production anyio.to_thread for blocking work; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual fastapi anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`api-design`, `backend`, `fastapi`, `python`, `sqlalchemy`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper fastapi techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://fastapi.tiangolo.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
