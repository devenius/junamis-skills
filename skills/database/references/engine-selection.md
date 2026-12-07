# Engine and persistence-model selection

Use when the task is to choose a database engine, change engine, or decide whether a relational store is still the right fit. The goal is a defensible decision tied to workload evidence, not a product ranking.

## 1. Describe the workload first

Collect before comparing engines:

- **Shape of data**: entities, relationships, nesting, variable attributes, schema stability.
- **Access patterns**: point lookup by key, range scan, join across entities, full-text search, aggregation, append-only events, time-window queries.
- **Consistency needs**: must a write be immediately visible to every reader? Are cross-entity invariants required? Is multi-row atomicity required?
- **Volume and growth**: current rows, bytes, writes/second, reads/second, peak-to-average ratio, retention.
- **Latency budget**: p50 and p95 targets for each access pattern.
- **Durability**: acceptable data loss window (RPO), acceptable downtime (RTO).
- **Deployment**: self-hosted, managed, edge, single region or multi-region.
- **Constraints**: team experience, budget, compliance, data residency, existing operational tooling.

Write the workload down. A comparison without this is opinion.

## 2. Match model to access pattern

| Need | Suitable model | Avoid when |
|---|---|---|
| Many relationships, ad-hoc joins, strong invariants | Relational | The workload is a single key-value pattern at extreme scale and joins are absent. |
| Nested documents read and written as a unit | Document | Cross-document invariants and multi-document transactions are central. |
| Very high-throughput key lookup, cache, counters | Key-value | Range queries, secondary access patterns or reporting are required. |
| Wide, sparse, high-write time-series or event data | Wide-column / time-series | The team needs ad-hoc joins and flexible querying. |
| Relevance-ranked text search | Search engine alongside a system of record | It is used as the primary transactional store. |
| Graph traversal with variable depth | Graph | The queries are simple joins that a relational engine handles well. |

Most systems are polyglot: one system of record plus specialized stores for search, cache, analytics or events. Each added store adds a consistency boundary and an operational cost. Justify every one.

## 3. Compare on operational fit

For each candidate, record:

- **Consistency model** and what the application must handle (stale reads, write conflicts, retries).
- **Transaction scope**: single row, single partition, multi-row, cross-collection.
- **Schema flexibility** versus the cost of enforcing invariants in application code.
- **Indexing and query capability** for the actual access patterns.
- **Scaling model**: vertical, read replicas, sharding/partitioning; who operates it.
- **Backup, restore, point-in-time recovery** and whether restore has been proven.
- **Migration path** on and off the engine; export format and lock-in.
- **Operational maturity**: monitoring, upgrade cadence, failure modes, team familiarity.
- **Cost at current and projected volume**, including replicas, backup storage and egress.

## 4. Decide

Prefer the engine the team can operate safely. A simpler engine with a proven restore beats a sophisticated one nobody can recover.

State:

1. the chosen engine and version;
2. the two or three requirements that drove the choice;
3. the rejected alternative and the condition that would change the decision;
4. the consistency and migration risks the application must absorb;
5. the proof required before committing (see below).

## 5. Prove the risky assumptions

A short, representative proof is stronger than a synthetic benchmark:

- Load a production-like sample with realistic cardinality and skew.
- Run the top access patterns, including the slowest report and the hottest write.
- Measure p50/p95 latency, throughput and resource saturation.
- Kill a node or interrupt a write and observe recovery behavior if durability matters.
- Rehearse backup and restore on the candidate.

Do not publish benchmark numbers you did not measure on the actual candidate and workload. Label projections as projections.

## 6. Report

Use a short decision record: context, requirements, options, decision, consequences, evidence, open questions. Link the measured evidence. If the decision cannot be made without access to a real workload, say `blocked` and name the missing evidence.
