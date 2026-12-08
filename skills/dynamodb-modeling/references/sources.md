# Sources

Checked 2026-12-08. DynamoDB documentation is continuously updated and has no service version; limits and features change. Re-open a page before quoting a number.

## Primary sources opened

| Source | URL | Used for |
|---|---|---|
| DynamoDB Developer Guide — partition key design | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html | Partition throughput, adaptive capacity |
| DynamoDB Developer Guide — distributing workload | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-uniform-load.html | Key uniformity examples |
| DynamoDB Developer Guide — secondary-index best practices | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-indexes.html | Sparse indexes, overloading, projections |
| DynamoDB Developer Guide — Global Secondary Indexes | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GSI.html | GSI capacity, projections, eventual consistency |
| DynamoDB Developer Guide — Local Secondary Indexes | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/LSI.html | LSI limits, 10 GB item collections |
| DynamoDB Developer Guide — Query | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Query.html | Query shape |
| DynamoDB Developer Guide — key condition expressions | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Query.KeyConditionExpressions.html | Allowed sort-key operators, 1 MB page |
| DynamoDB Developer Guide — Scan | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Scan.html | Filter-after-read cost, pagination, parallel scan |
| DynamoDB Developer Guide — service quotas | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html | Item, key, index and projection limits |
| DynamoDB Developer Guide — read/write operations | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html | Capacity arithmetic |
| DynamoDB Developer Guide — working with items | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/WorkingWithItems.html | Conditional writes |
| DynamoDB Developer Guide — DynamoDB local | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html | Local testing options |

## SDK versions

| Package | Version at check | Source |
|---|---|---|
| `@aws-sdk/client-dynamodb` | 3.1187.0 | https://registry.npmjs.org/@aws-sdk/client-dynamodb/latest |

Read the project lockfile for the version actually installed.

## Rules

1. Quote a limit only after reading it on the current page.
2. Use official AWS documentation; no external DynamoDB skill is verified at check time.
3. Never mark a source reviewed unless it was opened.
