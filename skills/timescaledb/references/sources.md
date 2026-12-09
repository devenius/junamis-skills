# Sources

All entries were opened and checked on 2026-12-09. Versions drift; the installed project version always wins.

| Source | Version or date | What it supports | URL |
|---|---|---|---|
| TimescaleDB releases | 2.32.2, 2026-12-01 | Latest release; 2.32.1 PostgreSQL compatibility (18.7, 17.12, 16.16+); upgrade TimescaleDB before PostgreSQL minor; 2.29.0 dropped PostgreSQL 15 | https://github.com/timescale/timescaledb/releases |
| Compare TimescaleDB editions | Current page, 2026-12-09 | Apache 2 versus Community/TSL; `SHOW timescaledb.license`; feature matrix (continuous aggregates, retention, columnstore and jobs are Community) | https://www.tigerdata.com/docs/get-started/choose-your-path/timescaledb-editions |
| Timescale License (TSL) | Effective 2025-06-17 | TSL terms; no database-as-a-service or time-sharing offering; Apache-2 core | https://www.tigerdata.com/legal/licenses |
| Understand hypertables | Current docs, 2026-12-09 | Hypertables are PostgreSQL tables partitioned into chunks by time and optional dimensions | https://docs.timescale.com/use-timescale/latest/hypertables/ |
| Understand continuous aggregates | Current docs, 2026-12-09 | Materialization hypertable, invalidation engine, refresh policies, JOIN support by version, real-time aggregates disabled by default since 2.13 | https://docs.timescale.com/use-timescale/latest/continuous-aggregates/ |
| Understand data retention | Current docs, 2026-12-09 | Chunk-level deletion; only whole chunks in the time range are dropped | https://docs.timescale.com/use-timescale/latest/data-retention/ |
| PostgreSQL documentation | Current, 2026-12-09 | Underlying server behaviour, roles, MVCC, backup and upgrade model | https://www.postgresql.org/docs/current/ |

## Notes

- Metadata: family `postgresql`, category `data-persistence`, kind `capability`.
- No TimescaleDB command or benchmark was executed. All technical statements are documentary and the evaluation cases are authored, not run.
- External skill recommendations: none verified in `catalog/external-skills.yaml` for this topic.
