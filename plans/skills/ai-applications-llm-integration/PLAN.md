---
id: ai-applications-llm-integration
status: planned
kind: capability
category: product-integrations
family: ai-applications
title: "structured outputs, streaming, retries and provider abstractions"
updated: 2026-12-07
---

# `ai-applications-llm-integration` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

structured outputs, streaming, retries and provider abstractions. This capability is part of the `ai-applications` family in the `product-integrations` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: structured outputs/JSON schema; streaming/cancellation; embeddings/chunking/retrieval/reranking; evaluation datasets/metrics/regression; prompt injection/tool boundaries; MCP tool schemas/auth; privacy/cost/rate limits.

## Activation boundary

- Positive: in a ai-applications project, this task must produce “structured outputs, streaming, retries and provider abstractions”; inspect structured outputs/JSON schema and streaming/cancellation first.
- Positive: an existing ai-applications project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad ai-applications redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `api-design` or `observability` rather than this one.

## Topics to author

- structured outputs
- streaming
- retries
- provider abstractions
- structured outputs/JSON schema
- streaming/cancellation
- embeddings/chunking/retrieval/reranking
- evaluation datasets/metrics/regression
- prompt injection/tool boundaries
- MCP tool schemas/auth
- privacy/cost/rate limits
- Discovery: how to establish the current ai-applications version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which ai-applications sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the structured outputs, streaming, retries and provider abstractions outcome.

## Likely workflow

1. **Discover.** Inspect structured outputs/JSON schema and streaming/cancellation; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use embeddings/chunking/retrieval/reranking and evaluation datasets/metrics/regression to capture what exists before changing it.
3. **Bound.** Confirm the task is `ai-applications-llm-integration`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “structured outputs, streaming, retries and provider abstractions”; preserve prompt injection/tool boundaries and keep unrelated refactoring out.
5. **Verify.** Use MCP tool schemas/auth plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured structured outputs/JSON schema; unverified streaming/cancellation; missing rollback for embeddings/chunking/retrieval/reranking; unsafe production or shared-environment change affecting evaluation datasets/metrics/regression.
- Verify prompt injection/tool boundaries before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our ai-applications project, we need to structured outputs, streaming, retries and provider abstractions; here are the current structured outputs/JSON schema and streaming/cancellation.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `api-design` or `observability`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version ai-applications project with embeddings/chunking/retrieval/reranking; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break evaluation datasets/metrics/regression, leak prompt injection/tool boundaries, or affect production MCP tool schemas/auth; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual ai-applications anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`ai-applications`, `api-design`, `observability`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper ai-applications techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://platform.openai.com/docs (verify current version at authoring time)
- https://docs.anthropic.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
