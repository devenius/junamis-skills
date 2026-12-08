# Sources and version record

Checked 2026-12-08. Versions are anchors for what the documentation looked like on that date, not a statement about what a particular project runs. Always discover the installed engine, client and database version from the project's manifests or service endpoint before advising.

## Primary sources

| Source | Version / state on 2026-12-08 | URL |
|---|---|---|
| Elasticsearch reference | 9.6 line current (release notes show 9.6.0) | https://www.elastic.co/docs/reference/elasticsearch |
| Elasticsearch release notes | 9.6.0 latest listed | https://www.elastic.co/docs/release-notes/elasticsearch |
| OpenSearch documentation | 3.10 current; 2.19 in maintenance | https://docs.opensearch.org/latest/ |
| OpenSearch release schedule | 3.10.1 current; 2.19.8 maintenance (2026-11-24) | https://opensearch.org/releases.html |
| Meilisearch documentation | engine 1.60.0 | https://www.meilisearch.com/docs |
| Meilisearch settings API | OpenAPI version 1.60.0 | https://www.meilisearch.com/docs/reference/api/settings |
| Meilisearch releases | v1.60.0 released 2026-12-07 | https://github.com/meilisearch/meilisearch/releases |
| Typesense documentation | server 30.2 | https://typesense.org/docs/ |
| Typesense search API | 30.2 | https://typesense.org/docs/30.2/api/search.html |
| Typesense releases | v30.2 latest | https://github.com/typesense/typesense/releases |
| PostgreSQL full text search | 19.0 (released 2026-11-19); 15–19 supported | https://www.postgresql.org/docs/19/textsearch.html |
| PostgreSQL text search controls | 19.0 | https://www.postgresql.org/docs/19/textsearch-controls.html |

## Version caveats

- **Engine majors change APIs and defaults.** Analyzer behavior, typo-tolerance defaults, pagination limits, vector search support and alias APIs differ across majors and even minors. Read the installed version's documentation, not `latest`.
- **Elasticsearch and OpenSearch are not interchangeable despite a shared lineage.** Query DSL overlaps but plugins, security defaults, vector features and release cadence diverge. Do not copy a setting from one to the other without verification.
- **Meilisearch and Typesense are opinionated engines.** Their defaults (ranking rules, typo tolerance, filterable attributes, result caps) are product decisions; changing them can reindex data. Verify defaults on the running version.
- **PostgreSQL full-text search is versioned with the server.** Dictionary and parser behavior, ranking functions and index support should be checked against the server major in use.
- **Managed services lag upstream.** A managed "Elasticsearch-compatible" or "OpenSearch" service may expose a different version or subset of features. Record the actual service version from the console or API.
- **Clients lag servers.** An SDK major may not expose a newer API; check both.

## How to use this record

1. Quote the version in any recommendation that depends on it.
2. If you could not open a source for a claim, mark the claim as an assumption and give the check that would confirm it.
3. Do not treat a version listed here as installed. Treat it as the documentation baseline you verified.
