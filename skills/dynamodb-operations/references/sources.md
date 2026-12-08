# Sources

Checked 2026-12-08. DynamoDB documentation is continuously updated and has no service version; quotas, defaults and pricing change. Re-open a page before quoting a number.

## Primary sources opened

| Source | URL | Used for |
|---|---|---|
| DynamoDB Developer Guide — provisioned capacity | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ProvisionedThroughput.html | RCU/WCU, autoscaling |
| DynamoDB Developer Guide — on-demand capacity | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/on-demand-capacity-mode.html | Initial throughput, scaling, maximum throughput |
| DynamoDB Developer Guide — switching capacity modes | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-switching-capacity-modes.html | Switch limits, warm throughput |
| DynamoDB Developer Guide — read/write operations | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html | Capacity arithmetic |
| DynamoDB Developer Guide — service quotas | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html | Throughput, streams, backup and restore quotas |
| DynamoDB Developer Guide — Streams | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Streams.html | Retention, shards, ordering, readers |
| DynamoDB Developer Guide — TTL | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html | Expiry behaviour, streams, global tables |
| DynamoDB Developer Guide — point-in-time recovery | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/PointInTimeRecovery.html | Recovery window, restore behaviour |
| DynamoDB Developer Guide — transactions | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html | Limits, isolation, idempotency, capacity |
| DynamoDB Developer Guide — error handling | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Programming.Errors.html | Retryable errors, backoff |
| DynamoDB Developer Guide — working with items | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/WorkingWithItems.html | Conditional writes |
| DynamoDB Developer Guide — read consistency | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html | Consistency limits |

## SDK versions

| Package | Version at check | Source |
|---|---|---|
| `@aws-sdk/client-dynamodb` | 3.1187.0 | https://registry.npmjs.org/@aws-sdk/client-dynamodb/latest |

Read the project lockfile for the installed version. The SDK's retry defaults change between releases; verify the configured retry strategy rather than assuming one.

## Rules

1. Quote a limit only after reading it on the current page.
2. Use official AWS documentation; no external DynamoDB skill is verified at check time.
3. Never mark a source reviewed unless it was opened.
