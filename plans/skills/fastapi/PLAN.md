---
id: fastapi
status: planned
kind: framework
category: backend
family: fastapi
title: "Build typed Python APIs with FastAPI"
updated: 2026-12-07
---

# `fastapi` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build typed Python APIs with FastAPI. This framework is part of the `fastapi` family in the `backend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `fastapi-api`, `fastapi-concurrency`, `fastapi-security`, `fastapi-testing-deployment`. The family must not require all of them.

Technology anchors to verify against the installed version: APIRouter and Pydantic models; dependency injection/yield; async vs sync endpoints/threadpool; lifespan/startup/shutdown; BackgroundTasks; OAuth2/security dependencies; SQLAlchemy/async driver; TestClient/httpx.

## Activation boundary

- Positive: in a fastapi project, this task must produce “Build typed Python APIs with FastAPI”; inspect APIRouter and Pydantic models and dependency injection/yield first.
- Positive: an existing fastapi project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad fastapi redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `python` rather than this one.

## Topics to author

- routers, Pydantic models, dependencies and OpenAPI
- async boundaries, lifespan, background tasks and pooling
- OAuth integrations, authorization, validation and error handling
- dependency overrides, ASGI tests, workers and containers
- APIRouter and Pydantic models
- dependency injection/yield
- async vs sync endpoints/threadpool
- lifespan/startup/shutdown
- BackgroundTasks
- OAuth2/security dependencies
- SQLAlchemy/async driver
- TestClient/httpx
- uvicorn workers/containers
- How to select the right child capability by task, stack, version and risk.

## Likely workflow

1. **Discover.** Inspect APIRouter and Pydantic models and dependency injection/yield; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use async vs sync endpoints/threadpool and lifespan/startup/shutdown to capture what exists before changing it.
3. **Bound.** Confirm the task is `fastapi`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build typed Python APIs with FastAPI”; preserve BackgroundTasks and keep unrelated refactoring out.
5. **Verify.** Use OAuth2/security dependencies plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured APIRouter and Pydantic models; unverified dependency injection/yield; missing rollback for async vs sync endpoints/threadpool; unsafe production or shared-environment change affecting lifespan/startup/shutdown.
- Verify BackgroundTasks before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our fastapi project, we need to Build typed Python APIs with FastAPI; here are the current APIRouter and Pydantic models and dependency injection/yield.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `python`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version fastapi project with async vs sync endpoints/threadpool; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break lifespan/startup/shutdown, leak BackgroundTasks, or affect production OAuth2/security dependencies; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual fastapi anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `python`, `api-design`, `sqlalchemy`, `testing`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
