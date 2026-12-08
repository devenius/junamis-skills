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
| Data Modeling | https://www.mongodb.com/docs/manual/data-modeling/ | Embedding versus referencing, document model, entity relationships. | Examples assume recent versions. |
| Schema Validation | https://www.mongodb.com/docs/manual/core/schema-validation/ | `$jsonSchema`, validation level/action, when rules apply, no automatic backfill. | Rules are optional and partial. |
| BSON Types | https://www.mongodb.com/docs/manual/reference/bson-types/ | Type choices (`ObjectId`, `Date`, `Decimal128`, `Int32`/`Int64`, `BinData`). | Driver mapping differs per language. |
| Documents limit | https://www.mongodb.com/docs/manual/reference/limits/ | 16 MB document limit, nested-depth and name limits. | Other limits also listed there. |
| Time Series | https://www.mongodb.com/docs/manual/core/timeseries-collections/ | Time-series collections, options and restrictions. | Options changed across 5.0-9.0. |
| Release Notes | https://www.mongodb.com/docs/manual/release-notes/ | Feature availability by major. | Confirm against the target FCV. |
| Versions and Upgrade Paths | https://www.mongodb.com/docs/mongodb-versions/ | Version numbering and support context. | Policy can change. |

## Review status

Directly opened on 2026-12-08: Schema Validation, the release notes index and the driver release pages. The data-modeling, BSON types, limits and time-series URLs were located through the MongoDB documentation index and are canonical topic references; re-check exact option names and defaults on the target version before quoting them.

## Caveats

- Feature availability depends on server major and FCV, not just the binary.
- `$jsonSchema` keyword support and time-series options differ by version; verify on the target.
- Atlas tiers may impose limits not present in self-hosted deployments.
- ODM behavior (Mongoose, Prisma) adds its own defaults and migration tooling; check the detected ODM docs.
