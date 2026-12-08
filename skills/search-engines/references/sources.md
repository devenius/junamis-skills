# Sources and version record

Checked 2026-12-08. These are the documentation baselines used for the comparison; they are not claims about what a project runs. Discover the installed engine and version before advising, and read that version's own documentation.

## Primary sources

| Source | Version / state on 2026-12-08 | URL |
|---|---|---|
| Elasticsearch reference | 9.6 line current | https://www.elastic.co/docs/reference/elasticsearch |
| Elasticsearch release notes | 9.6.0 latest listed | https://www.elastic.co/docs/release-notes/elasticsearch |
| OpenSearch documentation | 3.10 current; 2.19 maintenance | https://docs.opensearch.org/latest/ |
| OpenSearch release schedule and history | 3.10.1 current; 2.19.8 maintenance (2026-11-24) | https://opensearch.org/releases.html |
| Meilisearch documentation | engine 1.60.0 | https://www.meilisearch.com/docs |
| Meilisearch settings API | OpenAPI version 1.60.0 | https://www.meilisearch.com/docs/reference/api/settings |
| Meilisearch releases | v1.60.0 released 2026-12-07 | https://github.com/meilisearch/meilisearch/releases |
| Typesense documentation | server 30.2 | https://typesense.org/docs/ |
| Typesense search API | 30.2 | https://typesense.org/docs/30.2/api/search.html |
| Typesense releases | v30.2 latest | https://github.com/typesense/typesense/releases |
| PostgreSQL full text search | 19.0 (released 2026-11-19); 15–19 supported | https://www.postgresql.org/docs/19/textsearch.html |
| PostgreSQL text search controls | 19.0 | https://www.postgresql.org/docs/19/textsearch-controls.html |

## Verified facts recorded

- OpenSearch: 3.10.1 is current (released 2026-11-24); 2.19.8 is in maintenance; 2.x remains supported until a future 4.0 GA.
- Meilisearch: 1.60.0 released 2026-12-07; settings include `searchableAttributes`, `filterableAttributes`, `sortableAttributes`, `rankingRules`, `typoTolerance`, `faceting`, `pagination`, `synonyms`, `embedders`.
- Typesense: 30.2 latest; 30.0 moved synonyms and overrides to top-level sets; whole-number versioning began at 26.0.
- PostgreSQL: 19.0 released 2026-11-19; full text search functions include `to_tsvector`, `to_tsquery`, `plainto_tsquery`, `phraseto_tsquery`, `websearch_to_tsquery`, `ts_rank`, `ts_rank_cd`, `ts_headline`.

## Caveats

- Feature matrices are a snapshot and change every release. Treat the comparison table as a shortlist aid, not a specification.
- Elasticsearch and OpenSearch are not interchangeable despite shared lineage.
- Meilisearch and Typesense iterate quickly; a parameter or default may have changed since the anchor.
- Managed services lag upstream and expose subsets. Record the actual service version and supported settings.
- License and distribution terms differ by engine and version and can change; verify for the exact artifact.
