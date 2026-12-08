# Sources and version record

Checked 2026-12-08. These versions describe the documentation baseline; they are not claims about the installed engine. Relevance parameters and defaults change between majors and minors, so verify against the version in use.

## Primary sources

| Source | Version / state on 2026-12-08 | URL |
|---|---|---|
| Elasticsearch reference (query DSL, analysis, functions, rescore) | 9.6 line current | https://www.elastic.co/docs/reference/elasticsearch |
| Elasticsearch release notes | 9.6.0 latest listed | https://www.elastic.co/docs/release-notes/elasticsearch |
| OpenSearch documentation | 3.10 current; 2.19 maintenance | https://docs.opensearch.org/latest/ |
| OpenSearch release schedule | 3.10.1 current | https://opensearch.org/releases.html |
| Meilisearch settings | ranking rules, typo tolerance, synonyms; engine 1.60.0 | https://www.meilisearch.com/docs/reference/api/settings |
| Meilisearch releases | v1.60.0 (2026-12-07) | https://github.com/meilisearch/meilisearch/releases |
| Typesense search API | 30.2 | https://typesense.org/docs/30.2/api/search.html |
| Typesense releases | v30.2 latest | https://github.com/typesense/typesense/releases |
| PostgreSQL text search controls | 19.0 | https://www.postgresql.org/docs/19/textsearch-controls.html |

## Verified defaults recorded

Read from the sources on 2026-12-08:

- Typesense: `num_typos` default 2; `min_len_1typo` default 4; `min_len_2typo` default 7; `typo_tokens_threshold` default 1; `drop_tokens_threshold` default 1; `prefix` default true; default page size 10.
- Meilisearch: `typoTolerance.minWordSizeForTypos` defaults `oneTypo: 5`, `twoTypos: 9`; default ranking rules `words, typo, proximity, attributeRank, sort, wordPosition, exactness`.
- PostgreSQL: `ts_rank`/`ts_rank_cd` weight defaults `{0.1, 0.2, 0.4, 1.0}` for D/C/B/A; normalization default 0.

Other defaults (for example Elasticsearch fuzziness behavior, `max_expansions`, rescore `window_size`, Meilisearch `rankingScoreThreshold`) are version-dependent; read them from the installed version's reference.

## Metric definitions

Precision@k, recall@k, MRR and NDCG@k are standard information-retrieval metrics. Their definitions are stable, but the implementation and the labeling rubric are project-specific: state k, the grading scale and the judgment-set version whenever reporting a number.

## Caveats

- Elasticsearch and OpenSearch share lineage but diverge in query features, analyzers and plugins.
- Meilisearch and Typesense iterate quickly; a parameter can be renamed or its default changed.
- Engine defaults are product decisions, not universal relevance truths; always measure on your own labeled queries.
- No benchmark or improvement number in this skill was measured; all guidance is methodological.
