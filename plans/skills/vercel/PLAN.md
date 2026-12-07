---
id: vercel
status: planned
kind: framework
category: infrastructure-devops
family: vercel
title: "Deploy and optimize applications on Vercel"
updated: 2026-12-07
---

# `vercel` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Deploy and optimize applications on Vercel. This framework is part of the `vercel` family in the `infrastructure-devops` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `vercel-deployment`, `vercel-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: projects/environments; domains/functions; preview deployments; caching/observability; runtime limits; cost; rollback.

## Activation boundary

- Positive: in a vercel project, this task must produce “Deploy and optimize applications on Vercel”; inspect projects/environments and domains/functions first.
- Positive: an existing vercel project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad vercel redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `cloud` or `nextjs` rather than this one.

## Topics to author

- projects, environments, domains, functions and previews
- caching, observability, quotas, costs and runtime limits
- projects/environments
- domains/functions
- preview deployments
- caching/observability
- runtime limits
- cost
- rollback
- previews
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.
- How to keep the family independently useful when a child skill is unavailable.

## Likely workflow

1. **Discover.** Inspect projects/environments and domains/functions; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use preview deployments and caching/observability to capture what exists before changing it.
3. **Bound.** Confirm the task is `vercel`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Deploy and optimize applications on Vercel”; preserve runtime limits and keep unrelated refactoring out.
5. **Verify.** Use cost plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured projects/environments; unverified domains/functions; missing rollback for preview deployments; unsafe production or shared-environment change affecting caching/observability.
- Verify runtime limits before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our vercel project, we need to Deploy and optimize applications on Vercel; here are the current projects/environments and domains/functions.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `cloud` or `nextjs`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version vercel project with preview deployments; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break caching/observability, leak runtime limits, or affect production cost; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual vercel anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cloud`, `nextjs`, `performance`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

`vercel-optimize`

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper vercel techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://vercel.com/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
