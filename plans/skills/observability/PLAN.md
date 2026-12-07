---
id: observability
status: planned
kind: domain
category: infrastructure-devops
family: observability
title: "Instrument and understand production systems"
updated: 2026-12-07
---

# `observability` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Instrument and understand production systems. This domain is part of the `observability` family in the `infrastructure-devops` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `observability-logging`, `observability-metrics`, `observability-tracing`, `observability-reliability`. The family must not require all of them.

Technology anchors to verify against the installed version: structured logs/correlation IDs; RED/USE metrics; OpenTelemetry traces/propagation/sampling; SLI/SLO/error budgets; alert ownership/runbooks; retention/redaction; dashboards.

## Activation boundary

- Positive: in a observability project, this task must produce “Instrument and understand production systems”; inspect structured logs/correlation IDs and RED/USE metrics first.
- Positive: an existing observability project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad observability redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `reliability` or `devops` rather than this one.

## Topics to author

- structured logs, correlation IDs, redaction and retention
- RED or USE, dashboards and alert design
- OpenTelemetry, context propagation and sampling
- SLI, SLO, error budgets and incident evidence
- structured logs/correlation IDs
- RED/USE metrics
- OpenTelemetry traces/propagation/sampling
- SLI/SLO/error budgets
- alert ownership/runbooks
- retention/redaction
- dashboards
- structured logs
- metrics/RED/USE
- traces/OpenTelemetry

## Likely workflow

1. **Discover.** Inspect structured logs/correlation IDs and RED/USE metrics; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use OpenTelemetry traces/propagation/sampling and SLI/SLO/error budgets to capture what exists before changing it.
3. **Bound.** Confirm the task is `observability`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Instrument and understand production systems”; preserve alert ownership/runbooks and keep unrelated refactoring out.
5. **Verify.** Use retention/redaction plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured structured logs/correlation IDs; unverified RED/USE metrics; missing rollback for OpenTelemetry traces/propagation/sampling; unsafe production or shared-environment change affecting SLI/SLO/error budgets.
- Verify alert ownership/runbooks before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our observability project, we need to Instrument and understand production systems; here are the current structured logs/correlation IDs and RED/USE metrics.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `reliability` or `devops`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version observability project with OpenTelemetry traces/propagation/sampling; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break SLI/SLO/error budgets, leak alert ownership/runbooks, or affect production retention/redaction; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual observability anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`reliability`, `devops`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper observability techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://opentelemetry.io/docs/ (verify current version at authoring time)
- https://sre.google/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

library/skills/observability/SKILL.md — user-facing signals, actionable alerts, ownership, no secrets/high cardinality.

## Open questions

None.
