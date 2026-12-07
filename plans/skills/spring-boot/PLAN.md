---
id: spring-boot
status: planned
kind: framework
category: backend
family: spring-boot
title: "Build Java or Kotlin Spring Boot applications"
updated: 2026-12-07
---

# `spring-boot` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build Java or Kotlin Spring Boot applications. This framework is part of the `spring-boot` family in the `backend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `spring-boot-architecture`, `spring-boot-web`, `spring-boot-data`, `spring-boot-security`, `spring-boot-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: configuration/profiles/beans; DI and scopes; MVC vs WebFlux; validation and error handling; Spring Data JPA/transactions; Spring Security/sessions/OAuth; Actuator; Testcontainers.

## Activation boundary

- Positive: in a spring-boot project, this task must produce “Build Java or Kotlin Spring Boot applications”; inspect configuration/profiles/beans and DI and scopes first.
- Positive: an existing spring-boot project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad spring-boot redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `java` rather than this one.

## Topics to author

- configuration, beans, dependency injection and profiles
- MVC or WebFlux, controllers, validation and error handling
- JPA, transactions, repositories and migrations
- Spring Security, sessions, OAuth and authorization
- Actuator, tests, JVM containers and deployment
- configuration/profiles/beans
- DI and scopes
- MVC vs WebFlux
- validation and error handling
- Spring Data JPA/transactions
- Spring Security/sessions/OAuth
- Actuator
- Testcontainers
- JVM containers

## Likely workflow

1. **Discover.** Inspect configuration/profiles/beans and DI and scopes; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use MVC vs WebFlux and validation and error handling to capture what exists before changing it.
3. **Bound.** Confirm the task is `spring-boot`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build Java or Kotlin Spring Boot applications”; preserve Spring Data JPA/transactions and keep unrelated refactoring out.
5. **Verify.** Use Spring Security/sessions/OAuth plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured configuration/profiles/beans; unverified DI and scopes; missing rollback for MVC vs WebFlux; unsafe production or shared-environment change affecting validation and error handling.
- Verify Spring Data JPA/transactions before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our spring-boot project, we need to Build Java or Kotlin Spring Boot applications; here are the current configuration/profiles/beans and DI and scopes.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `java`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version spring-boot project with MVC vs WebFlux; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break validation and error handling, leak Spring Data JPA/transactions, or affect production Spring Security/sessions/OAuth; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual spring-boot anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `java`, `kotlin`, `database`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper spring-boot techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.spring.io/spring-boot/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
