---
id: observability-tracing
status: planned
kind: capability
category: infrastructure-devops
family: observability
title: "OpenTelemetry, context propagation and sampling"
updated: 2026-12-07
---

# `observability-tracing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

OpenTelemetry, context propagation and sampling. This capability is part of the `observability` family in the `infrastructure-devops` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: structured logs/correlation IDs; RED/USE metrics; OpenTelemetry traces/propagation/sampling; SLI/SLO/error budgets; alert ownership/runbooks; retention/redaction; dashboards.

## Activation boundary

- Positive: in a observability project, this task must produce “OpenTelemetry, context propagation and sampling”; inspect OpenTelemetry SDK/TracerProvider and BatchSpanProcessor/exporter first.
- Positive: an existing observability project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad observability redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `devops` or `reliability` rather than this one.

## Topics to author

- OpenTelemetry
- context propagation
- sampling
- OpenTelemetry SDK/TracerProvider
- BatchSpanProcessor/exporter
- OTEL_EXPORTER_OTLP_ENDPOINT
- W3C traceparent propagation
- head/tail sampling
- span attributes and cardinality
- PII redaction
- HTTP semantic conventions
- Discovery: how to establish the current observability version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which observability sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the OpenTelemetry, context propagation and sampling outcome.

## Likely workflow

1. **Discover.** Inspect OpenTelemetry SDK/TracerProvider and BatchSpanProcessor/exporter; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use OTEL_EXPORTER_OTLP_ENDPOINT and W3C traceparent propagation to capture what exists before changing it.
3. **Bound.** Confirm the task is `observability-tracing`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “OpenTelemetry, context propagation and sampling”; preserve head/tail sampling and keep unrelated refactoring out.
5. **Verify.** Use span attributes and cardinality plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured OpenTelemetry SDK/TracerProvider; unverified BatchSpanProcessor/exporter; missing rollback for OTEL_EXPORTER_OTLP_ENDPOINT; unsafe production or shared-environment change affecting W3C traceparent propagation.
- Verify head/tail sampling before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our observability project, we need to OpenTelemetry, context propagation and sampling; here are the current OpenTelemetry SDK/TracerProvider and BatchSpanProcessor/exporter.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `devops` or `reliability`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version observability project with OTEL_EXPORTER_OTLP_ENDPOINT; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break W3C traceparent propagation, leak head/tail sampling, or affect production span attributes and cardinality; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual observability anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`devops`, `observability`, `reliability`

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
