# Sources and version record

Checked 2026-12-08. These versions describe the documentation baseline, not any particular deployment. Verify the installed engine, client, database and connector before relying on a specific API.

## Primary sources

| Source | Version / state on 2026-12-08 | URL |
|---|---|---|
| Elasticsearch reference (bulk, refresh, aliases, reindex, versioning) | 9.6 line current | https://www.elastic.co/docs/reference/elasticsearch |
| Elasticsearch release notes | 9.6.0 latest listed | https://www.elastic.co/docs/release-notes/elasticsearch |
| OpenSearch documentation (aliases, reindex, bulk) | 3.10 current; 2.19 maintenance | https://docs.opensearch.org/latest/ |
| OpenSearch release schedule | 3.10.1 current; 2.19.8 maintenance | https://opensearch.org/releases.html |
| Meilisearch documentation (documents, tasks, settings) | engine 1.60.0 | https://www.meilisearch.com/docs |
| Meilisearch releases | v1.60.0 released 2026-12-07 | https://github.com/meilisearch/meilisearch/releases |
| Typesense documentation (documents, import) | server 30.2 | https://typesense.org/docs/ |
| Typesense releases | v30.2 latest | https://github.com/typesense/typesense/releases |
| PostgreSQL documentation (logical replication, `SELECT ... FOR UPDATE SKIP LOCKED`) | 19.0 (2026-11-19) | https://www.postgresql.org/docs/19/logical-replication.html and https://www.postgresql.org/docs/19/sql-select.html |
| Transactional outbox pattern | conceptual reference | https://microservices.io/patterns/data/transactional-outbox.html |

## Version-dependent behavior

- **Versioning APIs**: Elasticsearch/OpenSearch support internal and external versioning, but conflict behavior and `seq_no`/`primary_term` details differ across majors. Read the installed version.
- **Bulk and refresh options**: `refresh=wait_for`, `refresh=true` and per-item status shapes are engine-specific and can change.
- **Alias actions**: the atomic `_aliases` action format is similar in Elasticsearch and OpenSearch but not guaranteed identical; verify.
- **Reindex APIs**: source/destination options, slicing and throttling differ by version and engine.
- **Meilisearch tasks**: indexing and many setting changes are asynchronous tasks; task states and swap support are version-specific.
- **Typesense schema changes**: write blocking and the switch/alias mechanism should be confirmed for the server version.
- **PostgreSQL features**: `SKIP LOCKED` (9.5+), logical replication (10+), and generated columns (12+) have version floors; on 19 they are available, but a project may run an older server.
- **CDC connectors**: Debezium or a managed equivalent have their own versions and PostgreSQL compatibility matrix; check both.

## Caveats

- Managed search services lag upstream and may expose a subset of alias, reindex and versioning features.
- Client SDKs lag server APIs; confirm both versions.
- No count, latency or convergence number in this skill was measured; all values are targets to be established per project.
