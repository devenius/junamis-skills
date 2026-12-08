# Types and affinity

## When to load this reference

Load when choosing column types, deciding whether a table should be `STRICT`, representing money, time, booleans, UUIDs or JSON, or explaining why a value stored in a column does not compare the way the application expects.

## Storage classes versus declared types

SQLite stores each value in one of five storage classes: NULL, INTEGER, REAL, TEXT, BLOB. The declared column type does not dictate the storage class of a value; it only assigns an **affinity** that suggests a conversion on insert.

Affinity is chosen from the declared type text by these rules, in order:

1. Contains `INT` → INTEGER affinity.
2. Contains `CHAR`, `CLOB` or `TEXT` → TEXT affinity.
3. Contains `BLOB` or no type → BLOB affinity (no preference).
4. Contains `REAL`, `FLOA` or `DOUB` → REAL affinity.
5. Otherwise → NUMERIC affinity.

Consequences that surprise people:

- `BOOLEAN`, `DATE`, `DATETIME` and `DECIMAL` get NUMERIC affinity. They are conventions, not types.
- `VARCHAR(255)` has TEXT affinity and ignores the length.
- `"FLOATING POINT"` gets INTEGER affinity because it ends in `INT`.
- A TEXT value that looks numeric may be stored as INTEGER in a NUMERIC column; `'000123'` in a plain `ANY` column becomes integer 123.

## Comparisons and indexes

Before a comparison, SQLite may apply affinity to operands. A TEXT-affinity column compared with a number converts the number to text; a NUMERIC-affinity column compared with text converts the text to a number when possible. Indexes store the converted value, so a mismatched type can silently prevent index use or return unexpected rows. Use explicit `CAST` or bind parameters of the right type.

Mixed affinity in a `UNION`, `USING` join or `NATURAL` join is ambiguous by design. Avoid it.

## STRICT tables

Since 3.37.0 (2021-11-27), `CREATE TABLE ... (...) STRICT;` changes the rules:

- Every column must have a type, drawn from `INT`, `INTEGER`, `REAL`, `TEXT`, `BLOB` or `ANY`.
- Inserts are coerced where lossless, otherwise rejected with `SQLITE_CONSTRAINT_DATATYPE`.
- `ANY` preserves the value exactly (unlike a non-strict `ANY` column, which still coerces numeric-looking text).
- `PRIMARY KEY` columns are implicitly `NOT NULL`; `INTEGER PRIMARY KEY` still aliases the rowid, while `INT PRIMARY KEY` does not.
- `integrity_check` and `quick_check` verify the stored types.

A file containing STRICT tables requires 3.37.0+ to open normally. Prefer STRICT for new tables when the deployment floor allows it; for existing databases, convert table by table through a rebuild.

## Rowid and primary key choices

- Every ordinary table has a hidden rowid unless it is `WITHOUT ROWID`. `INTEGER PRIMARY KEY` (exactly that spelling, including `INT`? no: `INTEGER`, not `INT`) is an alias for it.
- `AUTOINCREMENT` guarantees monotone, never-reused ids by maintaining `sqlite_sequence`. It adds write cost and is only warranted when reuse would be harmful (for example, external references to deleted ids).
- A `PRIMARY KEY` on a non-integer column is implemented as a unique index, not the rowid.
- `WITHOUT ROWID` is for small rows with a natural composite key. It saves the separate primary-key index but makes secondary indexes carry the full primary key, and large rows can overflow.

## Representation conventions

| Data | Recommended | Avoid |
|---|---|---|
| Money | INTEGER minor units, or TEXT decimal | REAL (binary rounding) |
| Timestamp | UTC ISO-8601 TEXT, or Unix INTEGER seconds/ms | Local time, mixed formats |
| Boolean | INTEGER 0/1 with `CHECK (x IN (0,1))` | Free-form text |
| UUID | TEXT canonical, or BLOB(16) for space | Integer autoincrement exposed as identity |
| JSON | TEXT with `CHECK (json_valid(x))`, generated columns for indexed fields | Querying unindexed JSON in hot paths |
| Large blob | A separate file or chunk table | Multi-megabyte values in hot rows |

## JSON and generated columns

JSON functions are available in modern builds (confirm `PRAGMA compile_options`). Store JSON as TEXT, validate with `json_valid`, and extract frequently queried fields into stored generated columns that can be indexed:

```sql
CREATE TABLE event (
  id     INTEGER PRIMARY KEY,
  body   TEXT NOT NULL CHECK (json_valid(body)),
  kind   TEXT GENERATED ALWAYS AS (json_extract(body, '$.kind')) STORED
) STRICT;
CREATE INDEX event_kind ON event(kind);
```

Generated columns are version-gated and behave differently in STRICT tables only in that the declared type must be legal. Virtual columns are computed on read; stored columns are written once and can be indexed.

## FTS

FTS5 is a compile-time option. Use it for full-text search instead of `LIKE '%term%'`, which cannot use an index. An FTS table is a virtual table; keep the content table and the FTS index synchronized with triggers or the external-content pattern, and test that deletes and updates propagate.

## Checklist

- Declared type chosen deliberately, not copied from another engine.
- STRICT or not recorded, with the version floor checked.
- Money, time, boolean, UUID and JSON representations documented.
- Comparison and index behavior tested with real values, not assumed.
- Generated columns and FTS availability confirmed on the target build.
