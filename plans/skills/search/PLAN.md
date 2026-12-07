---
id: search
status: planned
kind: domain
category: data-persistence
family: search
title: "Implement application search systems"
updated: 2026-12-07
---

# `search` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Implement application search systems. This domain is part of the `search` family in the `data-persistence` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `search-design`, `search-synchronization`, `search-relevance`, `search-engines`. The family must not require all of them.

Technology anchors to verify against the installed version: index/mapping/tokenization; ranking/relevance; filters/facets/pagination; outbox/incremental indexing/reindex; engine selection (Postgres FTS/OpenSearch/Elasticsearch/Meilisearch); evaluation metrics; permission-filtered results.

## Activation boundary

- Positive: in a search project, this task must produce “Implement application search systems”; inspect index/mapping/tokenization and ranking/relevance first.
- Positive: an existing search project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad search redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `database` or `backend` rather than this one.

## Topics to author

- indexing, tokenization, ranking, filters and pagination
- incremental indexing, outbox, reindex and consistency
- synonyms, typo tolerance, evaluation and metrics
- PostgreSQL FTS, OpenSearch, Elasticsearch or Meilisearch selection
- index/mapping/tokenization
- ranking/relevance
- filters/facets/pagination
- outbox/incremental indexing/reindex
- engine selection (Postgres FTS/OpenSearch/Elasticsearch/Meilisearch)
- evaluation metrics
- permission-filtered results
- index design
- tokenization/ranking
- filters and pagination

## Likely workflow

1. **Discover.** Inspect index/mapping/tokenization and ranking/relevance; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use filters/facets/pagination and outbox/incremental indexing/reindex to capture what exists before changing it.
3. **Bound.** Confirm the task is `search`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Implement application search systems”; preserve engine selection (Postgres FTS/OpenSearch/Elasticsearch/Meilisearch) and keep unrelated refactoring out.
5. **Verify.** Use evaluation metrics plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured index/mapping/tokenization; unverified ranking/relevance; missing rollback for filters/facets/pagination; unsafe production or shared-environment change affecting outbox/incremental indexing/reindex.
- Verify engine selection (Postgres FTS/OpenSearch/Elasticsearch/Meilisearch) before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our search project, we need to Implement application search systems; here are the current index/mapping/tokenization and ranking/relevance.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `database` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version search project with filters/facets/pagination; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break outbox/incremental indexing/reindex, leak engine selection (Postgres FTS/OpenSearch/Elasticsearch/Meilisearch), or affect production evaluation metrics; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual search anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`database`, `backend`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper search techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.elastic.co/guide/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

library/skills/search/SKILL.md — index/query path, fields/filters/ranking, local fixture, empty/typo/permission cases, no production reindex.

## Open questions

None.
