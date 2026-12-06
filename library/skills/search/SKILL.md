---
name: search
version: "1.0.0"
idempotent: false
description: Use when a project needs search or indexing. Covers query shape, ranking, filters, and index updates against the existing search system. Never reindexes production without approval.
---

# search

Use when a project needs search or indexing. Covers query shape, ranking, filters, and index updates against the existing search system. Never reindexes production without approval.

## Steps

1. Detect the search engine, index, and query path.
2. Define the fields, filters, and ranking signals.
3. Implement indexing and query changes with a local fixture.
4. Check empty, typo, and permission-filtered results.
5. Do not run a production reindex without approval.

## Rules

- Never expose a document the user is not allowed to see.
- Never run a production reindex or delete an index without approval.
- Keep the index update idempotent.
- Measure recall and latency on a fixture before claiming improvement.

## Finish

```yaml
agent: search
job: search task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
