# Sources

Checked 2026-12-08. DynamoDB documentation is continuously updated and carries no service version number; quotas, defaults and features change. Re-open a page before quoting a number or behaviour.

## Primary sources opened

| Source | URL | Used for |
|---|---|---|
| DynamoDB Developer Guide — service quotas | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html | Throughput, table, index, stream and backup quotas |
| DynamoDB Developer Guide — provisioned capacity | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ProvisionedThroughput.html | RCU/WCU definitions, autoscaling |
| DynamoDB Developer Guide — on-demand capacity | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/on-demand-capacity-mode.html | Initial throughput and scaling behaviour |
| DynamoDB Developer Guide — switching capacity modes | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-switching-capacity-modes.html | Mode-switch rules and warm throughput |
| DynamoDB Developer Guide — read/write operations | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html | Item-size rounding and per-operation consumption |
| DynamoDB Developer Guide — read consistency | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html | Eventually/strongly consistent reads, GSI limits |
| DynamoDB Developer Guide — working with items | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/WorkingWithItems.html | CRUD, conditional writes, batch limits |
| DynamoDB Developer Guide — transactions | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html | 100 actions, 4 MB, idempotency, capacity |
| DynamoDB Developer Guide — Streams | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Streams.html | 24-hour retention, shards, ordering |
| DynamoDB Developer Guide — TTL | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html | Epoch-seconds attribute, background deletion |
| DynamoDB Developer Guide — point-in-time recovery | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/PointInTimeRecovery.html | 35-day default, 1–35 range, per-second restore |
| DynamoDB Developer Guide — error handling | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Programming.Errors.html | Retryable versus terminal errors |

## SDK versions

| Package | Version at check | Source |
|---|---|---|
| `@aws-sdk/client-dynamodb` | 3.1187.0 | https://registry.npmjs.org/@aws-sdk/client-dynamodb/latest |

The SDK version is a moving target; always read the project lockfile. The v3 SDK is modular, and `@aws-sdk/lib-dynamodb` provides the document client over `@aws-sdk/client-dynamodb`.

## Rules for using these sources

1. A quota or default is only current if it was read from the page on the day it is quoted.
2. Official AWS documentation is the first-party fallback; no external DynamoDB skill is verified in the catalog at check time.
3. Never cite a page as reviewed unless it was actually opened.
