---
name: db-perf
version: "1.0.0"
idempotent: true
description: Use when a database query or schema is slow. Reviews query plans, indexes, and access patterns read-only, and returns changes for the user to apply.
---

# db-perf

Use when a database query or schema is slow. Reviews query plans, indexes, and access patterns read-only, and returns changes for the user to apply.

## Steps

1. Find the slow query and its real access pattern.
2. Read the plan and the current indexes.
3. Measure the baseline before proposing a change.
4. Propose the smallest index or query change and its trade-offs.
5. Do not apply it; return the exact statement for the user.

## Rules

- Read-only against shared and production databases.
- Never run an unindexed write or a schema change.
- Every recommendation names the measured before and expected after.
- Never add an index without naming its write cost.

## Finish

```yaml
agent: db-perf
job: db-perf task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
