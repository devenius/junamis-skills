# Relational model

The portable part of SQL is the relational model underneath it. Most "SQL bugs" are really model bugs: a key that is not unique, a relationship whose cardinality was assumed rather than checked, or a NULL that was never classified.

## Tables, rows and columns

A table is a set (more precisely, in SQL, a multiset) of rows sharing a column list. Each column has a type and a domain of allowed values. SQL tables are bags, not sets: duplicate rows are allowed unless a constraint or `DISTINCT` prevents them. That single fact explains why a join can multiply rows and why `SELECT DISTINCT` sometimes "fixes" a query that is actually wrong.

A *relation* in the formal sense has no duplicate rows and no row order. SQL adds order only through `ORDER BY`; without it the engine may return rows in any order, and that order can change between versions, plans or executions.

## Keys

| Key | Meaning | Enforced by |
|---|---|---|
| Superkey | Any set of columns that uniquely identifies a row | Nothing by itself; a property of the data |
| Candidate key | A minimal superkey | `UNIQUE` constraint/index |
| Primary key | The chosen candidate key | `PRIMARY KEY` (implies unique and not null) |
| Alternate key | A candidate key not chosen as primary | `UNIQUE` |
| Surrogate key | A generated identifier (sequence, UUID, identity) | `PRIMARY KEY` |
| Natural key | A key made of real-world attributes | `UNIQUE` |

A foreign key is a set of columns in one table whose values must appear as a candidate key in another (or be NULL, unless declared otherwise). Foreign keys express referential integrity; they do not by themselves make a join one-to-one.

Rules that hold across engines:

- A primary key is unique and not NULL.
- A `UNIQUE` constraint usually permits multiple NULLs, because two NULLs are not considered equal. Engines differ on this; PostgreSQL and SQLite allow several NULLs, and MySQL InnoDB also allows several. Verify when NULLability matters.
- A foreign key column is nullable unless declared `NOT NULL`, so "orphan" rows can hide as NULL.
- Composite keys matter: uniqueness is over the whole tuple, not each column.

## Cardinality

Before writing a join, state the cardinality of each side.

| Relationship | Join effect | Guard |
|---|---|---|
| One-to-one | Row count preserved | Unique key on the joined side |
| One-to-many | Left row repeated per match | Aggregate or `DISTINCT` if one row per left is needed |
| Many-to-many | Product through a junction table | Aggregate at the correct grain |
| Optional (0..1) | `LEFT JOIN`, possible NULLs | Handle NULL columns explicitly |

A "fan-out" is the most common aggregation bug: joining a one-to-many table and then summing a column from the parent multiplies the parent value once per child. Aggregate the child first in a CTE or subquery, then join.

## Constraints

| Constraint | Protects | Notes |
|---|---|---|
| `NOT NULL` | Missing values | Decide per column; do not default everything to nullable |
| `PRIMARY KEY` | Row identity | One per table |
| `UNIQUE` | Candidate key | NULL handling varies |
| `FOREIGN KEY` | Referential integrity | `ON DELETE` / `ON UPDATE` actions matter |
| `CHECK` | Domain rule | Evaluated per row; NULL passes unless the predicate rejects it |
| `DEFAULT` | Missing insert values | Evaluate volatility: `now()` vs a constant |
| Exclusion (some engines) | Ranges that must not overlap | PostgreSQL-specific; not portable |

A check constraint that evaluates to UNKNOWN (because of NULL) is treated as satisfied, not violated. Write `CHECK (price > 0)` carefully if `price` can be NULL: `NULL > 0` is UNKNOWN and the row is accepted. Use `CHECK (price IS NULL OR price > 0)` to make intent explicit.

## Normalization, briefly

Normalization removes redundancy that lets one fact disagree with itself.

- **1NF**: atomic values; no repeating groups hidden in a column.
- **2NF**: 1NF plus no partial dependency on part of a composite key.
- **3NF**: 2NF plus no transitive dependency of a non-key column on another non-key column.
- **BCNF**: every determinant is a candidate key.
- **Denormalization**: deliberately reintroducing redundancy for read performance or history, with a plan to keep copies consistent (triggers, materialized views, application invariants).

Normalize first for correctness, then denormalize with a measured reason. A reporting table or cache is a copy, and every copy needs a refresh and reconciliation story.

## Types matter for semantics

- `DECIMAL`/`NUMERIC` are exact; `FLOAT`/`REAL`/`DOUBLE` are approximate. Never compare money as floating point.
- `TIMESTAMP` vs `TIMESTAMP WITH TIME ZONE` (or MySQL `DATETIME` vs `TIMESTAMP`) changes what is stored and how it is interpreted. Store instants in UTC and convert at the edge.
- Character types differ in trailing-space and collation behavior; `CHAR` pads, `VARCHAR` does not.
- JSON columns are convenient but weakly typed; validate at write time and extract with the engine's JSON functions.

## Discovery checklist

```sql
-- PostgreSQL
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns WHERE table_schema = 'public' ORDER BY 1, 2;

-- MySQL
SHOW CREATE TABLE orders;

-- SQLite
PRAGMA table_info('orders');
PRAGMA foreign_key_list('orders');
```

Read the constraints, not just the columns. The keys and the nullability decide which query is correct.
