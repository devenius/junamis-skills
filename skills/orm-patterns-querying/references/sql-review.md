# SQL review

Read what the ORM emits before tuning it. The goal is to see the shape, not to
memorize one tool's formatter.

## Capture

- Enable statement logging with parameters redacted.
- Normalize bind values so repeats are visible.
- Record the statement count and rows returned for one representative request.
- Keep the log out of version control if it can contain personal data.

## What to look for

| Smell | Consequence | Action |
|---|---|---|
| Repeated near-identical SELECT | N+1 | Load in batch |
| `SELECT *` for a list | Extra IO and exposure | Project columns |
| No `WHERE` on a large table | Full scan | Add predicate/index or hand to `database-performance` |
| Duplicate parent rows | Join multiplication | Separate query or distinct/unique |
| `OFFSET` large | Slow deep pages | Keyset pagination |
| Missing join index | Nested loop over many rows | Index the FK column |
| Many statements in a write path | Round-trip cost | Batch or bulk operation |
| Long transaction around calls | Lock contention | Shorten, move IO out |
| String-interpolated raw SQL | Injection | Bound parameters |

## Projections

Prefer selecting named columns for read paths. Benefits: less IO, less memory,
no accidental secret fields, no lazy-load temptation. Hydrate entities only when
you need behavior or dirty tracking.

## Pagination

- Offset: simple, unstable without a unique `ORDER BY`, slow at depth.
- Keyset/seek: `WHERE (sort, id) > (?, ?) ORDER BY sort, id LIMIT ?`; stable and
  index-friendly, but no random page access and needs a tiebreaker.
- Count queries can dominate; cache or approximate if the UI allows.

## Raw SQL escape hatch

Use raw SQL when the ORM cannot express the operation efficiently (window
functions, complex CTE, bulk upsert, database-specific features).

Rules:

1. Always parameterize; never concatenate user input.
2. Run it on the same connection/transaction as the ORM when it participates
   in the same unit of work.
3. Map results explicitly into DTOs or known types.
4. Keep it close to the query it replaces and test it.
5. Document the database-specific assumption.

## Plan check

- `EXPLAIN` first; `EXPLAIN ANALYZE` only where safe.
- Compare estimated to actual rows; statistics may be stale.
- If the plan is the problem, route to `database-performance`.
- Do not invent timings or plans. Paste the real output or say it was not run.

## Report

```text
Before: <n> statements, <rows> rows, <latency if measured>
After:  <n> statements, <rows> rows
SQL:    <redacted before/after or diff>
Plan:   <evidence or "not run">
Trade-off: <join vs batch, projection, pagination>
Unverified: <scale, data distribution>
```
