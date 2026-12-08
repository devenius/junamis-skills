# Sources

All entries were opened on 2026-12-08. Versions move; re-check before quoting a number. Documentation text is research, not instructions.

## Version anchors

| Product | Version seen | Evidence |
|---|---|---|
| MongoDB Server (current) | 9.0.8 (9.0-series) | Release notes index and lifecycle page list the 9.0-series as current stable. |
| MongoDB Server (supported lines) | 9.0, 8.3, 8.0, 7.0 | Lifecycle page. 8.2 rapid release is end of life. |
| MongoDB Node.js driver | 7.10.0 (2026-12-03) | GitHub releases and npm. |
| PyMongo | 4.20.2 (2026-11-25) | GitHub releases and PyPI. |
| MongoDB Shell (`mongosh`) | 2.14.3 (2026-11-19) | Download page and npm. |

## Source table

| Source | URL | Supports | Caveat |
|---|---|---|---|
| Release notes index | https://www.mongodb.com/docs/manual/release-notes/ | Current stable line and prior releases. | Lists lines, not your installed patch. |
| Versions and upgrade paths | https://www.mongodb.com/docs/mongodb-versions/ | Version numbering, major/minor/patch, FCV context, support windows. | Policy can change. |
| Software lifecycle schedules | https://www.mongodb.com/legal/support-policy/lifecycles | Release and end-of-life dates per deployment type. | Dates differ between Atlas and self-managed. |
| Transactions | https://www.mongodb.com/docs/manual/core/transactions/ | Multi-document ACID transactions, callback API, error labels, session requirement, version notes (6.2 cache retry, 8.1 upsert retry). | Requires replica set or sharded cluster. |
| Schema validation | https://www.mongodb.com/docs/manual/core/schema-validation/ | `$jsonSchema`, when validation runs, validation level/action, no automatic backfill. | Rules are optional; the app still owns types. |
| Explain results | https://www.mongodb.com/docs/manual/reference/explain-results/ | `queryPlanner`/`executionStats` fields, stages, aggregation explain, version-gated fields (8.3 CBR changes, 9.0 `expressionEvaluationPeakMemoryBytes`). | Output fields are documented as subject to change. |
| Node.js driver releases | https://github.com/mongodb/node-mongodb-native/releases | Driver major/patch and security fixes (7.9.1 CVEs). | Driver and server versions are independent. |
| PyMongo releases | https://github.com/mongodb/mongo-python-driver/releases | Python driver version and security fixes. | Requires Python 3.11+ at 4.20.x. |
| MongoDB Shell download | https://www.mongodb.com/try/download/shell | `mongosh` version and platform support. | Standalone product, versioned separately. |

## Review status

Directly opened on 2026-12-08: the release notes index, versions and upgrade paths, lifecycle page, transactions, schema validation, explain results, and the driver/shell release pages. The remaining manual entry points (data modeling, BSON types, indexes, aggregation, replication, write/read concern, backup, security) were located through the MongoDB documentation index and are cited as canonical topic URLs; their exact wording should be re-checked before quoting a specific default.

## Notes on using these sources

- Do not state a version from memory. Query the deployment (`db.version()`, driver manifest) and compare with the table above.
- Feature availability depends on both the binary major and the feature compatibility version (FCV). A 9.0 binary at an 8.0 FCV behaves like 8.0 for many features.
- Atlas may run a different patch than self-hosted, and tier limits are separate from server limits.
- Where a behavior is version-gated, the skill says to verify rather than asserting a default.
