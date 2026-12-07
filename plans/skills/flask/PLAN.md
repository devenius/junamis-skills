---
id: flask
status: planned
kind: framework
category: backend
family: flask
title: "Build Flask web applications and APIs"
updated: 2026-12-07
---

# `flask` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build Flask web applications and APIs. This framework belongs to the `flask` family in the `backend` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `flask-architecture`, `flask-security-data`, `flask-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: app factory and blueprints; application/request contexts; extensions; sessions/CSRF; Flask-SQLAlchemy/Alembic; WSGI deployment; pytest fixtures.

## Activation boundary

- Positive: a task whose concrete outcome is “Build Flask web applications and APIs”.
- Positive: an existing project that needs this capability and has a discoverable flask implementation.
- Negative: a broad flask redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `backend` or `python`.

## Topics to author

- app factories, blueprints, contexts and extensions
- sessions, CSRF, validation, ORM and migrations
- WSGI deployment, configuration and testing
- app factory and blueprints
- application/request contexts
- extensions
- sessions/CSRF
- Flask-SQLAlchemy/Alembic
- WSGI deployment
- pytest fixtures
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.
- How to keep the family independently useful when a child skill is unavailable.

## Likely workflow

1. **Discover.** Detect the framework, transport, validation and data layer; define the request/response contract; implement the smallest server path; cover denied and failure paths; run unit/integration checks. For this plan, verify the concrete anchors: app factory and blueprints; application/request contexts; extensions; sessions/CSRF.
2. **Bound.** Confirm the task is `flask` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Missing input validation or authorization; unbounded queries; lost errors; non-idempotent retries; connection pool exhaustion; ungraceful shutdown.
- Specific anchors to verify before changing anything: Flask-SQLAlchemy/Alembic; WSGI deployment; pytest fixtures.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build Flask web applications and APIs” in a project that uses flask; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `backend` or `python`; expect this skill not to activate.
- Compatibility: an older or mixed-version flask project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to flask, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `python`, `sqlalchemy`, `authentication`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper flask techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://flask.palletsprojects.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
