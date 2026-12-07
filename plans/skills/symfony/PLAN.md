---
id: symfony
status: planned
kind: framework
category: backend
family: symfony
title: "Build Symfony applications and services"
updated: 2026-12-07
---

# `symfony` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build Symfony applications and services. This framework is part of the `symfony` family in the `backend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `symfony-architecture`, `symfony-data-security`, `symfony-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: services/DI/bundles; routing/controllers; Doctrine/transactions/migrations; validator/security voters; Messenger/console; cache/http-client; PHPUnit.

## Activation boundary

- Positive: in a symfony project, this task must produce “Build Symfony applications and services”; inspect services/DI/bundles and routing/controllers first.
- Positive: an existing symfony project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad symfony redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `php` rather than this one.

## Topics to author

- services, DI, bundles, routing and configuration
- Doctrine, validation, security voters and transactions
- Messenger, console, testing and deployment
- services/DI/bundles
- routing/controllers
- Doctrine/transactions/migrations
- validator/security voters
- Messenger/console
- cache/http-client
- PHPUnit
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.
- How to keep the family independently useful when a child skill is unavailable.

## Likely workflow

1. **Discover.** Inspect services/DI/bundles and routing/controllers; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Doctrine/transactions/migrations and validator/security voters to capture what exists before changing it.
3. **Bound.** Confirm the task is `symfony`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build Symfony applications and services”; preserve Messenger/console and keep unrelated refactoring out.
5. **Verify.** Use cache/http-client plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured services/DI/bundles; unverified routing/controllers; missing rollback for Doctrine/transactions/migrations; unsafe production or shared-environment change affecting validator/security voters.
- Verify Messenger/console before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our symfony project, we need to Build Symfony applications and services; here are the current services/DI/bundles and routing/controllers.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `php`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version symfony project with Doctrine/transactions/migrations; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break validator/security voters, leak Messenger/console, or affect production cache/http-client; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual symfony anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `php`, `database`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper symfony techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://symfony.com/doc/current/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
