# Sources

All entries were opened and checked on 2026-12-09. Versions drift; the installed project version always wins.

| Source | Version or date | What it supports | URL |
|---|---|---|---|
| ClickHouse releases | 26.11.14.9 stable, 2026-12-08; LTS line 26.8.59.11 | Current stable line 26.11 and LTS 26.8 | https://github.com/ClickHouse/ClickHouse/releases |
| ClickHouse license | Apache-2.0, copyright 2016-2026 | License and redistribution terms | https://raw.githubusercontent.com/ClickHouse/ClickHouse/master/LICENSE |
| MergeTree table engine | Current docs, 2026-12-09 | Parts, sparse primary index, granules (default 8192), ORDER BY/PRIMARY KEY/PARTITION BY, TTL | https://clickhouse.com/docs/en/engines/table-engines/mergetree-family/mergetree |
| Schema design | Current docs, 2026-12-09 | Denormalization, ordering-key selection, type optimization, no foreign keys, joins used sparingly | https://clickhouse.com/docs/guides/clickhouse/data-modelling/schema-design |
| Incremental materialized views | Current docs, 2026-12-09 | Insert-trigger semantics, target tables, left-most source, aggregate states, backfill implications | https://clickhouse.com/docs/en/materialized-view |
| Replicated table engines | Current docs, 2026-12-09 | Per-table replication, Keeper, async multi-master, insert quorum, deduplication, recovery | https://clickhouse.com/docs/en/engines/table-engines/mergetree-family/replication |
| Distributed table engine | Current docs, 2026-12-09 | Sharding, sharding key, `internal_replication`, cluster configuration, write buffering | https://clickhouse.com/docs/en/engines/table-engines/special/distributed |
| Updates in ClickHouse | Current docs, 2026-12-09 | Mutations, lightweight updates, eventual consistency, replacing/collapsing engines, FINAL cost | https://clickhouse.com/docs/concepts/features/operations/update/overview |
| Transaction statements | Current docs, 2026-12-09 | BEGIN/COMMIT/ROLLBACK are experimental and limited; engine and query restrictions | https://clickhouse.com/docs/reference/statements/transactions |
| Migrating from PostgreSQL appendix | Current docs, 2026-12-09 | Eventual consistency, shards versus replicas, limited ACID, type mappings | https://clickhouse.com/docs/get-started/migrate/postgres/appendix |

## Notes

- Metadata: family `database`, category `data-persistence`, kind `capability`.
- No ClickHouse server, query or benchmark was executed. All technical statements are documentary and the evaluation cases are authored, not run.
- External skill recommendations: none verified in `catalog/external-skills.yaml` for this topic.
