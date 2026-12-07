# Plan caching

## When to load this reference

Load when the same SQL is fast in `psql` and slow from an application, when a prepared statement is fast for one parameter and slow for another, or when a driver, ORM or pooler changes prepare behavior. Load it before changing `plan_cache_mode` globally or adding `PREPARE`/`DEALLOCATE` to application code.

## Two plans per prepared statement

PostgreSQL can plan a parameterized statement in two ways:

| Plan | Sees parameter values | Strength | Risk |
|---|---|---|---|
| Custom | Yes, at execution | Uses MCVs, histograms and current distribution | Planning cost on every execution |
| Generic | No; uses average selectivity | Reused across parameters, cheaper to execute repeatedly | A skewed or unusual value gets the average plan |

With `plan_cache_mode = auto` (the default), the server initially builds custom plans. After a small number of executions it compares the average custom cost with a generic plan cost and may switch to generic. The documented heuristic is five executions, but treat the exact behavior as version-dependent and verify on the target major.

```sql
SHOW plan_cache_mode;
SET plan_cache_mode = force_custom_plan;   -- session scope; prefer SET LOCAL in a transaction
SET plan_cache_mode = force_generic_plan;
RESET plan_cache_mode;
```

`force_custom_plan` is a targeted workaround for a parameter-sensitive statement, not a global default. It increases planning work for every execution and can hurt high-throughput short queries.

## Inspect what the session actually did

```sql
SELECT name, statement, parameter_types,
       generic_plans, custom_plans, prepare_time
FROM pg_prepared_statements;

PREPARE order_page (int, text, timestamptz) AS
SELECT id, created_at
FROM public.orders
WHERE tenant_id = $1 AND status = $2 AND created_at < $3
ORDER BY created_at DESC, id DESC
LIMIT 50;

-- Generic plan: placeholders, no parameter values; types may need casts.
EXPLAIN (GENERIC_PLAN)
SELECT id, created_at
FROM public.orders
WHERE tenant_id = $1::int AND status = $2::text AND created_at < $3::timestamptz
ORDER BY created_at DESC, id DESC
LIMIT 50;

-- Custom plan for these values; shows $n symbols if a generic plan is in use.
EXPLAIN EXECUTE order_page (1, 'open', now());
```

`generic_plans` and `custom_plans` count executions of each kind for that prepared statement. A statement with many `generic_plans` and a bad plan is evidence; a statement that has never executed generically is not.

`EXPLAIN (GENERIC_PLAN)` is version-gated; on a major without it, compare `EXPLAIN EXECUTE` with representative values and inspect `pg_prepared_statements` counters. A custom plan shows the parameter values; a generic plan shows `$n` symbols.

## Recognize a parameter-sensitive query

| Pattern | Why it is sensitive | Response |
|---|---|---|
| A hot tenant or status dominates the table | Generic plan assumes average selectivity | Custom plan, a dedicated query path, or partition by tenant. |
| `ORDER BY ... LIMIT` with a filter | Generic plan may choose a scan that is good on average but bad for a rare value | Test both plan shapes with real values. |
| `IN` list or `= ANY(array)` of varying length | Generic plan cannot see the list length | Cap the list or use a join against a values set. |
| Optional filters (`$1 IS NULL OR col = $1`) | One plan serves very different predicates | Build the SQL for the actual filter set, or split statements. |
| Partition pruning depends on the parameter | Generic plan lacks the value at plan time | Check runtime pruning on the target major; test both plan types. |
| `LIKE` with a parameter prefix | Selectivity varies widely | Consider trigram or a different access path. |

Compare the plans with at least one common value and one rare value. Do not generalize from a single bind set.

## Driver and pooler behavior

Application drivers differ in whether they prepare, when they prepare, and whether they use named or unnamed statements.

| Layer | Question to answer | Evidence |
|---|---|---|
| Driver | Does it use the extended protocol, named statements, a statement cache? At what threshold? | Driver documentation and configuration; query logs with `log_statement`. |
| ORM | Does it prepare automatically, rewrite to `$n`, or use literals? | Generated SQL; ORM query log. |
| Pooler | Transaction or statement pooling may not preserve named prepared statements and session state. | Pooler mode and version; test the exact statement through the pooler. |
| Server | `plan_cache_mode`, `pg_prepared_statements`, `DISCARD PLANS`/`DEALLOCATE` behavior. | Catalog queries and the PostgreSQL docs. |

A session-level `SET plan_cache_mode` on a pooled connection can outlive the request. Use `SET LOCAL` inside a transaction, or configure the pooler to reset session state on release. A session-scoped `PREPARE` can also collide with another request on the same connection; prefer the driver's own statement cache or unique names.

## Invalidation

Plans are invalidated by DDL, statistics changes, some configuration changes and `DISCARD PLANS`. A prepared statement keeps its SQL text and parameter types, but a new plan may be built after invalidation. This is why a plan can change after `ANALYZE`, an index build or a migration without the application redeploying.

```sql
DISCARD PLANS;          -- drop cached plans in this session
DEALLOCATE ALL;         -- drop prepared statements in this session
DISCARD ALL;            -- broader session reset; check pooler behavior
```

Do not use `DISCARD ALL` as a routine performance fix. If a plan regression follows a schema or statistics change, re-capture the plan and fix the estimate or access path; see [statistics](statistics.md) and [index selection](index-selection.md).

## Testing a caching change

1. Reproduce the application's statement and parameters, not a literal query.
2. Record `plan_cache_mode`, driver prepare settings, pooler mode and server major.
3. Capture `EXPLAIN EXECUTE` for a common and a rare value, plus `pg_prepared_statements` counters.
4. Change one variable: plan mode, query shape or driver setting.
5. Re-run both values and compare actual rows, buffers and time; a change that helps the rare value but harms the common one is a trade, not a win.
6. State the rollback: `RESET plan_cache_mode`, revert the driver setting, or restore the previous SQL.

Complete when the statement's plan source is known (custom or generic), the sensitive parameter is identified with evidence, the fix is scoped to the affected statement or session, and both common and rare values were measured.

## Sources

- PostgreSQL 19, *PREPARE* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-prepare.html
- PostgreSQL 19, *EXECUTE*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-execute.html
- PostgreSQL 19, *EXPLAIN* — `GENERIC_PLAN`, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-explain.html
- PostgreSQL 19, *Query Planning* configuration — `plan_cache_mode`, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-query.html
- PostgreSQL 19, *pg_prepared_statements* view, accessed 2026-12-07: https://www.postgresql.org/docs/19/view-pg-prepared-statements.html
- PostgreSQL 19, *DISCARD*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-discard.html
- PostgreSQL 19, *Frontend/Backend Protocol* — extended query and prepared statements, accessed 2026-12-07: https://www.postgresql.org/docs/19/protocol-flow.html
