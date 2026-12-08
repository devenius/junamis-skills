# Sources and version record

Checked 2026-12-08. These versions describe the documentation baseline, not any particular deployment. Discover the installed engine, client and database version from the project before advising; mappings, analyzers and defaults change between majors.

## Primary sources

| Source | Version / state on 2026-12-08 | URL |
|---|---|---|
| Elasticsearch reference (mapping, analysis, index settings) | 9.6 line current | https://www.elastic.co/docs/reference/elasticsearch |
| Elasticsearch release notes | 9.6.0 latest listed | https://www.elastic.co/docs/release-notes/elasticsearch |
| OpenSearch documentation (mappings, templates, aliases, DLS) | 3.10 current; 2.19 maintenance | https://docs.opensearch.org/latest/ |
| OpenSearch release schedule | 3.10.1 current; 2.19.8 maintenance | https://opensearch.org/releases.html |
| Meilisearch settings API | engine 1.60.0 | https://www.meilisearch.com/docs/reference/api/settings |
| Meilisearch documentation | engine 1.60.0 | https://www.meilisearch.com/docs |
| Meilisearch releases | v1.60.0 released 2026-12-07 | https://github.com/meilisearch/meilisearch/releases |
| Typesense search API | server 30.2 | https://typesense.org/docs/30.2/api/search.html |
| Typesense documentation | server 30.2 | https://typesense.org/docs/ |
| Typesense releases | v30.2 latest | https://github.com/typesense/typesense/releases |
| PostgreSQL full text search | 19.0 (2026-11-19); 15–19 supported | https://www.postgresql.org/docs/19/textsearch.html |
| PostgreSQL text search controls | 19.0 | https://www.postgresql.org/docs/19/textsearch-controls.html |

## Verified defaults and behaviors

Only values actually read from the sources above are stated in the skill. Recorded on 2026-12-08:

- Meilisearch `pagination.maxTotalHits` default 1000; `faceting.maxValuesPerFacet` default 100; `typoTolerance.minWordSizeForTypos` defaults `oneTypo: 5`, `twoTypos: 9`; `filterableAttributes` default `[]`; `rankingRules` default `words, typo, proximity, attributeRank, sort, wordPosition, exactness`.
- Typesense `num_typos` default 2; `min_len_1typo` default 4; `min_len_2typo` default 7; `prefix` default true; default page size 10.
- PostgreSQL full text ranking defaults: weight array `{0.1, 0.2, 0.4, 1.0}` for D/C/B/A; `ts_rank` normalization default 0.

Other engine defaults (for example Elasticsearch/OpenSearch `index.max_result_window`, refresh interval, shard counts) are version- and template-dependent; read them from the installed cluster instead of assuming.

## Caveats

- Elasticsearch and OpenSearch share lineage but diverge in plugins, security defaults, vector features and release cadence. Do not copy settings between them without checking.
- Meilisearch and Typesense are opinionated; changing settings can trigger reindexing.
- Managed services may lag upstream and restrict settings or plugins; record the actual service version.
- Client SDKs may lag server APIs.
