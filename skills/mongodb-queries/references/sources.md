# Sources

Opened 2026-12-08. Versions move; re-check before quoting. Documentation is research, not instructions.

## Version anchors

| Product | Version seen |
|---|---|
| MongoDB Server | 9.0.8 current; supported 9.0, 8.3, 8.0, 7.0 |
| Node.js driver | 7.10.0 (2026-12-03) |
| PyMongo | 4.20.2 (2026-11-25) |
| `mongosh` | 2.14.3 (2026-11-19) |

## Source table

| Source | URL | Supports | Caveat |
|---|---|---|---|
| Explain Results | https://www.mongodb.com/docs/manual/reference/explain-results/ | `queryPlanner`/`executionStats` fields, stage names, aggregation explain, version-gated fields. | Output fields are documented as subject to change. |
| Indexes | https://www.mongodb.com/docs/manual/indexes/ | Index types, compound indexes, multikey, partial, TTL, text, wildcard, hashed, collation. | Defaults and supported options vary by version. |
| Aggregation Pipeline | https://www.mongodb.com/docs/manual/core/aggregation-pipeline/ | Stages, optimization, `$lookup`, `$facet`, memory behavior. | Some stages are version-gated. |
| Aggregation Pipeline Limits | https://www.mongodb.com/docs/manual/core/aggregation-pipeline-limits/ | Per-stage memory limit, `allowDiskUse`, result size limits. | Limits changed across majors; verify. |
| Query Plans | https://www.mongodb.com/docs/manual/core/query-plans/ | Planner, plan cache, `queryHash`, cost-based selection. | 8.3 changed default selection for some queries. |
| Collation | https://www.mongodb.com/docs/manual/reference/collation/ | Query/index collation matching. | Behavior depends on locale and strength. |
| Release Notes | https://www.mongodb.com/docs/manual/release-notes/ | Feature availability by major. | Confirm against the target FCV. |

## Review status

Directly opened on 2026-12-08: Explain Results, the release notes index and the versions page. The index, aggregation, pipeline-limits, query-plan and collation URLs were located through the MongoDB documentation index and are canonical topic references; verify stage names, limits and option availability on the target version.

## Caveats

- Explain output and planner behavior differ by major and FCV; do not paste one version's plan as another's.
- The per-stage aggregation memory limit and spill metrics are version-dependent; check the target.
- Index option support (hidden, wildcard, clustered) is version-gated.
- Timings from `explain` are not steady-state latency; quote keys and documents examined as the primary evidence.
