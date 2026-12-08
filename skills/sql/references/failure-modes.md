# Failure modes: portable SQL

Each entry states the symptom, the usual cause, the diagnostic and the fix. None of these are engine bugs; they are model or dialect mistakes.

## Wrong result

**Inflated aggregates (fan-out).**
Symptom: a total grows after adding a join.
Cause: joining a one-to-many table before aggregating.
Diagnose: compare `COUNT(*)` before and after the join; check whether the join key is unique.
Fix: aggregate the many side in a CTE, then join; or use `EXISTS`/a scalar subquery instead of the join.

**Missing rows after a filter.**
Symptom: fewer rows than expected, often after `WHERE col <> value`.
Cause: NULL makes the predicate UNKNOWN, and UNKNOWN is dropped.
Diagnose: add `OR col IS NULL` and see if rows return; inspect `col IS NULL` counts.
Fix: decide NULL policy explicitly; use `IS DISTINCT FROM` for "different including NULL".

**Empty result from `NOT IN`.**
Symptom: `NOT IN (subquery)` returns nothing although matches should exist.
Cause: the subquery yielded a NULL.
Diagnose: `SELECT ... WHERE col IS NULL` on the subquery.
Fix: `NOT EXISTS`, or filter NULLs in the subquery.

**LEFT JOIN behaves like INNER JOIN.**
Symptom: unmatched left rows disappear.
Cause: a `WHERE` predicate on a right-table column.
Fix: move the predicate into `ON`, or test `IS NULL` deliberately.

**Grouped query rejected.**
Symptom: "column must appear in the GROUP BY clause".
Cause: selecting a non-aggregated column at the wrong grain.
Fix: group by it, aggregate it, or use a window function. Do not rely on an engine's permissive mode.

**Off-by-one / duplicate pagination.**
Symptom: the same row appears on two pages, or a row is skipped.
Cause: non-unique `ORDER BY` with `OFFSET`.
Fix: add a unique tiebreaker; prefer keyset pagination.

**Integer division / rounding.**
Symptom: averages are whole numbers or money drifts by cents.
Cause: integer division or floating point.
Fix: cast to an exact decimal type; round explicitly with a documented rule.

**Timestamp confusion.**
Symptom: times shifted by a time zone.
Cause: mixing `TIMESTAMP` and `TIMESTAMP WITH TIME ZONE`, or a session time zone.
Fix: store UTC instants, be explicit about the type, convert at presentation.

## Dialect errors

**"Works in dev, fails in prod."**
Cause: different engine or version.
Diagnose: record `version()` / `VERSION()` / `sqlite_version()` on both.
Fix: port the syntax, re-test on the target.

**Feature not available.**
Examples: `FULL OUTER JOIN` on MySQL (emulate with `LEFT JOIN` + `UNION ALL` of the unmatched right rows); `RIGHT JOIN` on SQLite before 3.39.0 (2022-06-25); `LATERAL` is standard-optional and spelled differently or absent on some engines; `MERGE` support varies by vendor and version; `ILIKE` is PostgreSQL-specific (use `LOWER()` or a case-insensitive collation elsewhere).
Fix: rewrite portably or isolate the dialect behind the engine skill.

**Identifier case.**
Symptom: "relation does not exist" for a table that clearly exists.
Cause: unquoted names folded to lower case in PostgreSQL, or a quoted mixed-case name.
Fix: use consistent, lower-case unquoted identifiers, or quote everywhere with the exact case.

## Unsafe writes

**Unbounded UPDATE/DELETE.**
Symptom: every row changed.
Cause: missing or always-true `WHERE`.
Fix: run the `WHERE` as a `SELECT` first; wrap in a transaction; set a timeout; consider a `RETURNING` clause to count affected rows.

**Implicit commit.**
Symptom: cannot roll back a schema change.
Cause: MySQL DDL commits implicitly.
Fix: plan DDL separately; test on a copy; have a rollback (reverse migration) script.

**Non-idempotent retry.**
Symptom: a duplicated insert or charge after a timeout.
Cause: retrying an unknown outcome.
Fix: idempotency key or unique constraint; verify commit status before retrying.

## Reporting blocked work

When a version, engine or dataset is unavailable:

- state what was assumed and what could not be verified;
- give the exact command that would settle it;
- do not present an unverified behavior as fact;
- offer a portable alternative that does not depend on the missing detail.
