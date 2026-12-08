# Selecting an AWS data store

Write the requirement first, then choose.

## Requirement checklist

- **Shape**: object, relational rows, key-value, document, time series, graph, cache.
- **Access**: point lookup, range scan, join, full-text, aggregation.
- **Consistency**: strong, eventual, transactional, session.
- **Scale**: data size, request rate, hot keys, growth.
- **Durability**: RPO, RTO, cross-region need.
- **Latency**: target p50/p99.
- **Operations**: team skill, patching appetite, budget model.

## Comparison

| Store | Model | Strength | Weakness | Good fit |
|---|---|---|---|---|
| S3 | Object | Durable, cheap at scale, lifecycle, versioning | Not a database; high per-request latency | Assets, logs, backups, data lake |
| RDS | Relational | Familiar engines, joins, transactions, managed | Vertical scaling, connection limits | OLTP with relational shape |
| Aurora | Relational (MySQL/PostgreSQL compatible) | Distributed storage, fast replicas, auto-growing volume | Cost model and engine specifics | High-throughput relational |
| DynamoDB | Key-value/document | Serverless, predictable ms, global tables | No joins, key design is fate | Scale-out key access |
| ElastiCache | In-memory | Microsecond latency, offload reads | Volatile unless durability enabled | Cache, sessions, rate limiting |

## Decision heuristics

- Default relational to **RDS** unless throughput, replica count or storage growth justify **Aurora**.
- Use **DynamoDB** only when the access patterns are known and key-shaped; it is a poor fit for ad hoc queries and joins.
- Use **ElastiCache** as an optimization, not a system of record, unless durability is enabled and its guarantees are accepted.
- Use **S3** for bulk objects and backups; pair it with a query engine for analytics.
- Do not pick a store because it is serverless; pick it because the access pattern fits.

## Anti-patterns

- Using S3 as a transactional database.
- Putting a relational schema into DynamoDB without redesigning keys.
- Treating a cache as authoritative.
- Choosing an engine for a feature you have not verified exists in the region or version.
