---
name: search-relevance
description: "Use when search results exist but their order, recall or precision is wrong, or when relevance changes must be proven: ranking signals and boosts, field weights, synonyms, typo tolerance, query forms, function scoring, reranking, judgment sets and offline/online metrics (precision@k, recall@k, MRR, NDCG, CTR, zero-result rate). Changes one lever at a time and measures the delta against a held-out set with a rollback path."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: search
  category: data-persistence
  kind: capability
---

# Search relevance

## Purpose and activation

Improve the quality of an existing search index and query layer, and prove the improvement instead of asserting it. Relevance is a product definition before it is a score: what should rank first for which query class, and which results must never be buried.

Activate when:

- users report "bad results", "nothing found" or "the wrong thing is first" while the documents are present;
- misspellings, synonyms, plurals, accents or short queries change recall;
- business signals (stock, recency, popularity, margin) must influence order without destroying exact matches;
- ranking changes feel better but cannot be demonstrated;
- a judgment set, offline metric, A/B test or guardrail needs to be designed;
- query latency or zero-result rate regressed after a relevance change.

## When not to use

- **Documents are missing, stale or duplicated**: use `search-synchronization`; ranking cannot fix absent data.
- **The index schema, analyzers, facets or permission filters need redesign**: use `search-design`.
- **Choosing or resizing the engine**: use `search-engines`.
- **The product decision "what is relevant" is undefined**: define it with the product owner first; this skill supplies the method, not the objective.
- **ML model training or embedding model selection as a standalone task**: use `ai-applications-retrieval`; this skill covers how retrieval quality is measured and wired into search.
- **Pure UI presentation of results**: use `frontend`.

## Project discovery

Record evidence before changing a weight.

| Area | Evidence to collect |
|---|---|
| Engine and version | Server and client version. Current anchors on 2026-12-08: Elasticsearch 9.6, OpenSearch 3.10 (2.19 maintenance), Meilisearch 1.60, Typesense 30.2, PostgreSQL 19. |
| Mappings and analysis | Fields, analyzers, multi-fields, searchable attributes and their order. |
| Query templates | Every form the application sends: match, multi-match, filters, boosts, functions, rescore, fallback. |
| Current ranking config | Boost values, `minimum_should_match`, fuzziness, synonym files, ranking rules, curation rules. |
| Traffic | Top and tail queries, query classes, zero-result rate, click-through, conversions, latency. |
| Existing evaluation | Judgment sets, dashboards, A/B infrastructure, guardrail metrics. |
| Constraints | Latency budget, privacy rules for query logs, deployment path for synonyms/analyzers, rollback mechanism. |
| Acceptance | Measurable: "NDCG@10 +0.03 on the held-out set with no drop on exact-title queries", "zero-result rate for brand misspellings < 5%". |

## Workflow

1. **Define relevance per query class.** For each class (navigational, lookup, exploratory, support), write must-have, should-have and must-not-appear rules. A single global notion of "best" hides conflicts.
2. **Capture the baseline.** Replay the current query set, record results, latency and metrics. Without a baseline there is no delta.
3. **Classify the failure.** For each failing query decide whether it is analysis (tokens do not match), synonym (different words), typo (misspelling), recall (documents absent or dropped), ranking (present but ordered badly) or data quality. Different causes need different levers.
4. **Build a judgment set.** Sample queries by frequency and business value, label top results with a documented rubric (for example 0 = irrelevant, 1 = useful, 2 = ideal), and hold out a portion for testing. Record the labeler, date and rubric version.
5. **Change one lever at a time.** Analyzer, synonym direction, fuzziness, query form, field boost, function score or rerank window. Write the hypothesis and the expected effect before running.
6. **Measure offline.** Compute the agreed metric with uncertainty bounds on the held-out set. Inspect regressions on exact-match and navigational queries, not just the average.
7. **Check operational cost.** Query latency p95/p99, cluster load, index size, timeout rate. A relevance win that doubles latency is not a win.
8. **Experiment online.** A/B or interleave with guardrails (zero-result rate, latency, conversion, revenue, safety/availability results). Define the minimum detectable effect and the stop rule.
9. **Report and keep rollback.** State the hypothesis, the measured delta with uncertainty, the guardrails, and the configuration to roll back to.

## Levers and when they help

| Lever | Helps | Risk |
|---|---|---|
| Field boosts / multi-field weights | Title or SKU should outweigh description | Over-boosting one field hides good matches elsewhere |
| `minimum_should_match` | Long queries return too many weak matches | Too strict returns nothing |
| Phrase / proximity | Multi-word intent, exact names | Slower; can over-constrain |
| Synonyms (query-time) | Different words for the same thing | Bidirectional multi-word rules explode; index-time synonyms need a reindex |
| Typo tolerance / fuzziness | Misspellings, transpositions | Fuzzy on short words or IDs destroys precision |
| Prefix matching | Autocomplete, partial input | Load and noise on every keystroke |
| Function score / decay | Recency, popularity, stock, distance | Unexplainable order; unbounded boosts overwhelm relevance |
| Reranking (rescore, cross-encoder) | Precision in the top N | Latency; candidate window and timeout fallback |
| Curation / pinned results | Merchandising, safety, legal | Can hide organic quality regressions; audit and expire rules |

## Query construction patterns

The query form decides which documents are even candidates; ranking only orders them.

- **Multi-field matching.** For Elasticsearch/OpenSearch `multi_match`, `best_fields` rewards one field matching all terms, `most_fields` rewards terms spread across fields (good for title + description + brand), and `cross_fields` treats fields as one blob (good when terms can be split across fields). Choose per query class and measure.
- **Operator and `minimum_should_match`.** Start permissive enough to return candidates, then tighten. A percentage rule (for example "75%") tolerates long queries while staying strict on short ones; a fixed number is easier to reason about but breaks as query length varies.
- **Phrase and proximity.** Use phrase or `slop` only where word order carries meaning (names, titles, quoted input). It reduces recall and increases cost.
- **Exact-first guardrails.** For identifiers and exact titles, issue a parallel exact query and merge its hits above the fuzzy results, or boost the keyword field strongly. Do not rely on fuzzy scoring to rank an exact SKU.
- **Function scores with bounds.** Combine a normalized text score with bounded business signals: `function_score` with `field_value_factor` (clamped), `gauss`/`exp` decay for recency or distance, and a `weight` per function. Keep the text score dominant unless a product decision says otherwise, and record the intended maximum contribution of each function.
- **Rescore the top window.** Rerank only the first N (for example 50–200) with an expensive scorer; define what happens when the rescore times out (return the first-pass order).
- **Fallbacks.** When strict matching returns zero, progressively relax (drop terms, add fuzziness, broaden fields) and mark the response as relaxed so the UI can say "showing results for…". A silent relaxation is indistinguishable from a good match.

## Relevance specification template

```
Query class: navigational / lookup / exploratory / support
Example queries: ...
Must appear: ...
Should appear: ...
Must not appear: ...
Primary metric: NDCG@10 (or MRR for navigational)
Guardrail: exact-title top-1 rate, p95 latency, zero-result rate, safety results
Hypothesis: ...
Lever: one of analyzer / synonym / typo / query form / boost / rerank
Rollback: config version ...
```

Fill one per change. It forces the hypothesis, the metric and the rollback to exist before the experiment.

## Correctness, security and operations

- **Safety and regulated content outrank relevance.** Never boost or bury items in a way that hides safety recalls, legal notices or availability warnings.
- **Do not log raw queries with personal data.** Hash or aggregate, define retention, and restrict access.
- **Exact-match guardrails.** Keep SKU, email, order ID and exact-title queries deterministic; fuzzy matching on identifiers is a common self-inflicted bug.
- **Analyzer and synonym changes are index changes.** Query-time synonyms can deploy without reindex; index-time synonyms require one. Record which is in use.
- **Metric gaming.** A tiny judgment set overfits. Use a held-out set, stratified sampling and online validation.
- **Latency budget.** Rescoring and script scoring are the usual blow-up. Bound the window and define the timeout fallback.
- **Version-dependent defaults.** Typo thresholds, ranking-rule names and fuzziness defaults differ by engine and major. Verify on the installed version.

## Failure modes and recovery

- **Synonym explosion.** Bidirectional multi-word synonyms generate many clauses; queries slow and results drift. Detect via analyzed output and latency. Recover with one-way rules, graph-form synonyms and expansion caps.
- **Fuzzy overreach.** High fuzziness matches unrelated short words. Detect with short-query precision. Recover by lowering fuzziness, requiring a prefix, and disabling typos on IDs.
- **Analyzer drift.** Changing analysis without reindexing leaves old segments inconsistent. Detect by comparing analyzed terms with stored terms. Recover with a new index and alias swap.
- **Boost creep.** Values accumulate over releases with no owner. Keep boosts in versioned config, with a rationale per value and periodic pruning.
- **Judgment-set leakage.** Test queries were used to tune. Keep a true holdout and re-label periodically.
- **Optimizing an average while a class regresses.** Always segment metrics by query class.
- **Unverified improvement.** Never claim a gain from anecdote. Report the metric, the set and the uncertainty, or say it was not measured.

## Verification and completion criteria

Complete when:

- relevance objectives are written per query class;
- a baseline and a versioned judgment set exist, with a held-out portion;
- each change names one lever, a hypothesis and a measured delta with uncertainty;
- exact-match and safety guardrails were checked, not just the aggregate;
- latency and error rate were measured on a production-shaped environment;
- an online experiment plan (or a stated reason it cannot run) exists;
- a rollback configuration is ready and documented;
- no metric is reported that was not actually computed.

Methods: analyzer inspection for token-level bugs; replay of the judgment set with precision@k, recall@k, MRR and NDCG@k; a click/zero-result dashboard for online signals; an A/B test with guardrails. If no traffic or labels exist, mark the relevance claim `unverified` and propose how to collect them.

## Related first-party skills

- `search` and the sibling capabilities `search-design`, `search-engines`, `search-synchronization`.
- `testing` for the judgment-set test harness; `ai-applications-evaluation` for metric selection and LLM-judge pitfalls.
- `ai-applications-retrieval` when embeddings or hybrid retrieval are involved.
- `observability` for latency, zero-result and query logging (privacy-aware).
- `security-privacy` for query-log handling and safety-content rules.
- `backend`, `database` for the query path and source data quality.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies; use official engine documentation and first-party guidance.

## Sources

- Elasticsearch reference: query DSL, analysis, fuzziness, synonyms, function score and rescore, 9.6 line, accessed 2026-12-08: https://www.elastic.co/docs/reference/elasticsearch
- OpenSearch documentation, 3.10 current, accessed 2026-12-08: https://docs.opensearch.org/latest/
- Meilisearch settings: ranking rules, typo tolerance, synonyms, 1.60.0, accessed 2026-12-08: https://www.meilisearch.com/docs/reference/api/settings
- Typesense search parameters: `num_typos`, `min_len_1typo`, `min_len_2typo`, `typo_tokens_threshold`, `drop_tokens_threshold`, 30.2, accessed 2026-12-08: https://typesense.org/docs/30.2/api/search.html
- PostgreSQL 19 text search: ranking with `ts_rank`/`ts_rank_cd`, accessed 2026-12-08: https://www.postgresql.org/docs/19/textsearch-controls.html

Versions and caveats: [references/sources.md](references/sources.md).

## Reference map

- [Relevance engineering](references/relevance.md): signals, query forms, synonyms, typo tolerance and reranking.
- [Evaluation](references/evaluation.md): judgment sets, offline/online metrics, experimentation and guardrails.
- [Failure modes](references/failure-modes.md): diagnosis of recall, precision, latency and leakage problems.
- [Sources](references/sources.md): version record.
