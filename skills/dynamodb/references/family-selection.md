# Family selection

The `dynamodb` family is an entry point, not a bundle. Select the smallest child, or none, from evidence.

## Selection table

| Evidence in the request | Select | Why |
|---|---|---|
| Access patterns, key schema, sort keys, GSI/LSI, projections, single-table layout, sparse indexes, hot partitions, item-size limits, Query versus Scan | `dynamodb-modeling` | The question is how data and queries are shaped. |
| Capacity mode, autoscaling, throttling, streams, TTL, backups/PITR, transactions, retries, conditional-write conflicts, cost monitoring | `dynamodb-operations` | The question is how a fixed table is run. |
| Both, with a shared decision such as "redesign keys and re-tune capacity" | This family first, then both children in order | Modeling precedes operations; a capacity tweak cannot fix a key problem. |
| Generic persistence choice, no DynamoDB constraint yet | `database` | Engine-neutral decision. |
| IAM, VPC, account quota, deployment | `aws` and its children | Not DynamoDB-specific. |
| Relational schema, SQL, joins | `database-modeling`, `sql` | Different data model. |

## Sequencing

1. **Model**: access patterns → keys → indexes → queries → cost estimate.
2. **Operate**: capacity mode → streams/TTL/backup → transactions and retries → monitoring.
3. **Re-verify** after each stage, because a change in one invalidates assumptions in the other.

## Non-selection

State why a child is not loaded:

- "No `dynamodb-modeling`: the schema is fixed and the incident is throttling on an existing GSI."
- "No `dynamodb-operations`: the table has no backup or stream question; this is a projection redesign."

## Handoffs

- To `database` for engine choice or portable persistence design.
- To `aws` for account, network, IAM and deployment.
- To `database-migrations` for the rollout of a key or index change.
- To `observability` for metrics and alarms, and `reliability-incident-response` for a live incident.
