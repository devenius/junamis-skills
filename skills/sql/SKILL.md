---
name: sql
description: "Use for portable SQL work that spans concerns or has no single engine skill yet: reading and writing relational data, reasoning about keys, constraints and normalization, classifying statements, NULL and three-valued logic, logical execution order, and choosing between engine (postgresql, mysql, sqlite) and ORM capabilities. Establishes the actual engine, version and dialect before giving syntax-specific advice."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sql
  category: languages
  kind: language
---

# SQL

## Purpose and activation

Write correct SQL that states its assumptions about the engine, and route detail to the capability that owns it. SQL is a standard (ISO/IEC 9075) with a shared core and many vendor extensions; a statement that is valid on one engine can be wrong, slow or rejected on another. This family entry owns the portable model, the reasoning method and the selection of children.

Activate when:

- the request is broad ("review our SQL", "why is this report wrong", "model this schema and query it") and no single child owns it;
- the engine is not yet known, or several engines are in play;
- a question is about the relational model itself: keys, constraints, normalization, statement classes, NULL, or the logical order clauses are evaluated;
- you must decide whether a task belongs to `sql-queries`, `sql-safety`, `sql-transactions`, an engine skill or an ORM skill.

Deactivate once the task resolves to one concern. A join or window question is `sql-queries`; an injection or role question is `sql-safety`; an isolation or deadlock question is `sql-transactions`; a server-specific plan or lock detail is the matching `postgresql*`, `mysql*` or `sqlite*` skill.

## When not to use

- **Engine internals, configuration, replication, storage or tuning**: use the matching engine family (`postgresql*`, `mysql*`, `sqlite*`).
- **Choosing a database engine or persistence strategy**: use `database`.
- **Schema design as a discipline (keys, constraints, normalization trade-offs at scale)**: use `database-modeling`; this skill keeps only the portable basics.
- **Migration sequencing and rollback**: use `database-migrations`.
- **Transaction correctness under concurrency in depth**: use `sql-transactions` here or `database-transactions` for the cross-engine invariant method.
- **ORM mapping, identity map, unit of work, N+1**: use `orm-patterns`, then the concrete `sqlalchemy*` or `typeorm*` skill.
- **Parameterization and privilege design in depth**: use `sql-safety`; authorization policy is `authentication-authorization`.
- **Query performance on one engine with real plans**: use `postgresql-queries`, `mysql-performance` or `sqlite-design`.

## Project discovery

Record evidence before recommending syntax. Do not assume a dialect from the language of the request.

| Area | Evidence to collect |
|---|---|
| Engine and version | Server version string, e.g. `SELECT version()` on PostgreSQL, `SELECT VERSION()` on MySQL, `SELECT sqlite_version()` on SQLite. |
| Standard conformance | Which edition the code targets (SQL:2023 is current, first published 2023-06) and which vendor extensions it already relies on. |
| Schema | Tables, primary and foreign keys, unique and check constraints, nullability, defaults, generated columns. |
| Data types | Exact types: integer width, decimal vs floating point, timestamp with or without time zone, text vs fixed char, JSON. |
| Statement mix | Read/write ratio, reporting queries, batch jobs, application paths, ad-hoc analysis. |
| Client and driver | Library and version, placeholder style (`$1`, `?`, `%s`, named), autocommit default, statement timeout. |
| Conventions | Naming, case folding of identifiers, reserved words, migration tool, review process. |
| Acceptance | The observable result: a query returns the expected rows, a constraint rejects bad data, a report reconciles to a known total. |

Quoting rules differ and are not cosmetic: an unquoted identifier is folded to lower case in PostgreSQL, is case-insensitive on MySQL depending on `lower_case_table_names`, and is case-insensitive but preserved in SQLite. Always know which engine you are on before writing quoted identifiers.

## Workflow

1. **Discover.** Establish engine, version, driver and schema. If the engine is unknown, ask or infer from the connection, not from the SQL text alone.
2. **Frame the outcome.** One sentence plus an acceptance test, e.g. "monthly revenue per region matches the finance total for a closed month".
3. **Classify the statement(s).** Name each as DDL, DML, DQL, TCL, DCL or procedural (see `references/query-semantics.md`). The class decides transaction, privilege and locking behavior.
4. **Reason about the data.** State keys, cardinality (one-to-one, one-to-many, many-to-many), nullability and the invariant the query must preserve.
5. **Write the logical shape first.** Express the question with joins, filters, grouping, windows and ordering before optimizing. Use a CTE to name each step when it clarifies.
6. **Check NULL and three-valued logic.** Decide explicitly how NULLs are treated in filters, joins, aggregates and comparisons; `= NULL` is never true.
7. **Confirm execution order.** Remember that `WHERE` runs before grouping, `HAVING` after, and window functions after both; an alias from `SELECT` is not visible in `WHERE`.
8. **Bound the dialect.** Mark each construct as standard or engine-specific; verify the specific syntax on the target engine.
9. **Select the minimum children.** Use the table in `references/child-selection.md` and name rejected children.
10. **Implement or review the smallest change.** Preserve existing indexes, constraints and naming; keep unrelated refactoring out.
11. **Verify.** Run the query against representative data, check row counts and edge cases (empty set, all-NULL column, duplicates), and compare to an independent source where possible.
12. **Report.** State the artifact, evidence, dialect assumptions, residual risk and whether the work is complete or blocked.

## Correctness, security and operations

### Correctness

- A join on a non-unique key multiplies rows; check cardinality before trusting an aggregate.
- `COUNT(*)` counts rows; `COUNT(column)` skips NULLs; `COUNT(DISTINCT column)` counts distinct non-NULL values. Choose deliberately.
- `NOT IN` over a set containing NULL returns no rows; prefer `NOT EXISTS` or filter NULLs.
- `AVG` and `SUM` ignore NULL while `SUM` of no rows is NULL, not 0; use `COALESCE` when a total of zero is required.
- Integer division truncates on many engines; cast one operand to a decimal type.
- `GROUP BY` requires every non-aggregated selected column (functional-dependency exceptions are engine-specific).
- `ORDER BY` without a unique tiebreaker is nondeterministic; pagination needs a stable total order.
- `UNION` deduplicates and `UNION ALL` does not; choose deliberately and remember that `UNION` can change row counts.
- String comparison depends on collation; case- and accent-sensitivity are not portable assumptions.
- `LIMIT` without `ORDER BY` returns an arbitrary subset; never paginate without a total order.

### Security

- Never interpolate values into SQL text; use parameter binding (owned in depth by `sql-safety`).
- Identifiers (table, column, sort direction) cannot be bound as values; allow-list them.
- Grant the least privilege the statement needs; a reporting role needs no write.
- Do not put secrets or real personal data into examples, logs or test fixtures.

### Operations

- Wrap multi-statement writes in an explicit transaction with a defined boundary.
- Set a statement timeout for ad-hoc and reporting queries so a bad plan cannot run unbounded.
- For large changes, separate DDL from backfill and verify on a copy first.
- Record the engine and version in every report; behavior is version-dependent.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Dialect assumption | Statement works in dev, fails in prod | Name the engine, port syntax, re-test on the target. |
| Fan-out join | Totals inflated after adding a join | Check key uniqueness; aggregate in a subquery or CTE before joining. |
| NULL comparison | Filter drops expected rows | Use `IS NULL` / `IS NOT NULL`; use `NOT EXISTS` instead of `NOT IN`. |
| Wrong aggregate scope | Grouped value looks right for one group only | Move the aggregate to the correct level; use window functions for per-row context. |
| Implicit cast | Index unused or precision lost | Match parameter types to column types explicitly. |
| Nondeterministic order | Pagination repeats or skips rows | Add a unique tiebreaker to `ORDER BY`; prefer keyset pagination. |
| Unbounded write | Lock held during a long scan | Bound the batch, commit in chunks, set timeouts. |
| Quoted-identifier mismatch | "relation does not exist" | Match the engine's case-folding; quote consistently. |

Recovery: stop, capture the failing statement, engine version and error code, reduce to a minimal reproduction, then fix the model or dialect issue before re-running against real data. Never retry a write blindly; determine whether it committed.

## Verification and completion criteria

Complete when:

- engine, version and driver are recorded;
- every non-standard construct is marked and verified on the target;
- NULL behavior is decided for each filter, join and aggregate;
- the query returns the expected rows on representative data, including empty and all-NULL cases;
- cardinality is checked so aggregates are not inflated;
- ordering is total wherever pagination or reporting depends on it;
- the correct child skill owns each non-portable detail;
- no query, plan or benchmark is reported as run unless it was actually run.

## Related first-party skills

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

| Skill | Load when | Boundary |
|---|---|---|
| `sql-queries` | The question is joins, aggregation, windows, CTEs, subqueries, pagination or plan shape | Query construction and reasoning |
| `sql-safety` | The question is parameterization, identifier handling, roles, migrations or DDL safety | Injection safety and privileges |
| `sql-transactions` | The question is ACID, isolation, anomalies, locking, savepoints or retry | Transaction semantics |
| `database` | Engine choice, persistence architecture or shared correctness rules | Family context |
| `database-modeling` | Keys, constraints and normalization need a deeper design | Schema invariants |
| `database-transactions` | The invariant spans services or the engine is undecided | Cross-engine concurrency |
| `postgresql`, `mysql`, `sqlite` | The target engine is known and behavior is engine-specific | Engine internals |
| `orm-patterns` | The SQL is generated by an ORM or repository layer | Persistence patterns |
| `sqlalchemy`, `typeorm` | The concrete ORM API is the question | ORM implementation |

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry for portable SQL, and behavior must be verified on the installed engine. First-party fallback is this family, the matching engine skill and the official documentation below. Recommendations are optional, disabled by default and never bundled.

## Sources

- ISO/IEC 9075-1:2023 and 9075-2:2023, *SQL Framework and Foundation*, 6th edition (published 2023-06; Cor 1:2026), accessed 2026-12-08: https://www.iso.org/standard/76583.html and https://www.iso.org/standard/76584.html
- PostgreSQL 19.0, *The SQL Language* (released 2026-11-19), accessed 2026-12-08: https://www.postgresql.org/docs/current/
- MySQL 8.4 Reference Manual, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/
- SQLite documentation, *SELECT* (updated 2026-11-16), accessed 2026-12-08: https://sqlite.org/lang_select.html
- SQLite release history, *3.39.0 added RIGHT and FULL OUTER JOIN* (2022-06-25), accessed 2026-12-08: https://sqlite.org/changes.html

## Reference map

- [Relational model](references/relational-model.md): load when reasoning about tables, keys, constraints, cardinality or normalization.
- [Query semantics](references/query-semantics.md): load when classifying statements or when a result is surprising because of NULLs, aliases or clause order.
- [Child selection](references/child-selection.md): load when choosing among the sql, engine and ORM skills.
- [Failure modes](references/failure-modes.md): load when diagnosing wrong results, dialect errors or unsafe writes.
- [Sources](references/sources.md): load when checking versions, URLs and what was actually verified.
