# Child routing

Load this when a MongoDB task spans several concerns and you must pick a minimum capability set.

## Rules

1. Discover the deployment, version and driver first; a child may be blocked by the deployment shape (for example transactions on standalone).
2. Classify the primary concern by the question being asked, not by the technology named.
3. Select the fewest children that cover the primary concern and any real secondary concern.
4. Name the children you rejected and why. Do not load all three by default.
5. Keep cross-child decisions (versions, deployment, concern defaults) in the family skill.

## Selection matrix

| Signal in the request | Primary child | Possible secondary |
|---|---|---|
| "Should comments be embedded?" "Documents are hitting 16 MB" "Add validation" | `mongodb-modeling` | `mongodb-queries` if index impact must be checked |
| "This query examines 2M rows" "Write the aggregation" "Deep skip pagination" | `mongodb-queries` | `mongodb-modeling` if the fix is really document shape |
| "Transactions" "Replica set" "Backup" "Shard key" "Harden auth" | `mongodb-operations` | `mongodb-queries` for shard-key query support |
| "Design the whole catalog including indexes and backups" | all three, justified | `database` for method |

## Worked examples

- **"Model a catalog, serve reads by tenant and category, and plan backups."** Modeling is primary (shape), queries covers the tenant/category index, operations covers backup. Justify all three.
- **"Our aggregation spills to disk."** Queries is primary. Load modeling only if the pipeline is compensating for a bad shape.
- **"Enable majority write concern and prove failover."** Operations only. Do not pull in modeling.
- **"Migrate from PostgreSQL JSONB to MongoDB."** Family plus `database-modeling`; then the child matching the first real step. State what is lost: foreign keys, joins, row-level security, strict schema, and multi-table atomicity.
- **"Choose MongoDB or PostgreSQL."** `database` decides; this family supplies MongoDB constraints (`$lookup` cost, no foreign keys, document limit).

## Composition with cross-domain skills

| Need | Skill |
|---|---|
| Engine-neutral method | `database` |
| Transaction isolation and retry | `database-transactions` |
| Tenant isolation and encryption | `database-security` |
| RPO/RTO and restore rehearsal | `database-reliability` |
| Backfill and validation sequencing | `database-migrations` |
| Driver session, mapping and pooling | `backend-data-access` |
| Metrics, profiler and alerting | `observability` |

Relationships are advisory. Do not load a cross-domain skill merely because it is related.
