# Types, charset and collation

## When to load this reference

Load when choosing or reviewing column types, deciding time semantics, fixing charset/collation problems, or storing money, identifiers, JSON or generated values.

## Numeric types

| Need | Type | Notes |
|---|---|---|
| Exact money | `DECIMAL(p, s)` | Exact; size `p` and scale `s` deliberately. `NUMERIC` is the same type. |
| Small counters/flags | `TINYINT`, `SMALLINT`, `INT` | Choose by range, not habit. |
| Large identifiers | `BIGINT UNSIGNED` | 8 bytes; supports 64-bit IDs. |
| Approximate measurements | `DOUBLE`/`FLOAT` | Never for money or accumulated totals. |
| Bitset/boolean | `TINYINT(1)` or `BIT` | MySQL has no true boolean; `BOOLEAN` is `TINYINT(1)`. |

`UNSIGNED` doubles the positive range but removes negative values and can surprise application code. Do not use `INT(11)` display width as if it limited the value; display width is deprecated in newer versions.

## Temporal types

| Type | Range | Time zone | Use |
|---|---|---|---|
| `DATE` | 1000-01-01 to 9999-12-31 | None | Calendar dates. |
| `DATETIME(fsp)` | 1000-01-01 to 9999-12-31 | No conversion | Wall-clock values with an explicit zone policy. |
| `TIMESTAMP(fsp)` | 1970-01-01 UTC to 2038-01-19 | Converted to/from session zone | Audit instants, but plan for the 2038 limit. |
| `TIME` | -838:59:59 to 838:59:59 | None | Durations, not clock times. |
| `YEAR` | 1901–2155 | None | Rarely worth it; `SMALLINT` is clearer. |

Guidance: store instants as UTC. If you use `TIMESTAMP`, set the session time zone explicitly and accept the 2038 ceiling; if you use `DATETIME`, convert in the application and state the policy. `fsp` (0–6) controls fractional seconds.

## String types

| Type | Use | Notes |
|---|---|---|
| `CHAR(n)` | Fixed-length, often hashed or country codes | Padded; read strips trailing spaces. |
| `VARCHAR(n)` | Most text | Size to the real maximum; index prefixes for long values. |
| `TEXT`/`MEDIUMTEXT`/`LONGTEXT` | Large documents | Off-page storage in `DYNAMIC` row format; cannot have a full default in older versions. |
| `BLOB` family | Binary payloads | Consider object storage for large files. |
| `ENUM` | Small fixed set | Compact but evolution and ordinal coupling are fragile. |
| `SET` | Multiple flags | Even more coupled to order. |
| `JSON` | Semi-structured data | Binary in MySQL 8.0; no direct index. |

Avoid storing structured data as JSON when it has real invariants; a normalized schema enforces them. When JSON is right, validate with `JSON_SCHEMA_VALID()` where supported or application checks, and index generated columns.

## Identifiers

- `BIGINT AUTO_INCREMENT` for local, ordered IDs.
- `BINARY(16)` for UUIDs; time-ordered if used as the clustered key.
- `CHAR(36)` is easy to read but wide; it inflates every secondary index when used as the primary key.
- Separate the public identifier (opaque) from the internal primary key when exposure matters.

## Character set and collation

```sql
SELECT @@character_set_server, @@collation_server, @@character_set_database, @@collation_database;
SELECT @@character_set_connection, @@collation_connection;
SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, CHARACTER_SET_NAME, COLLATION_NAME
FROM information_schema.COLUMNS
WHERE CHARACTER_SET_NAME IS NOT NULL AND CHARACTER_SET_NAME <> 'utf8mb4';
```

- Use `utf8mb4`. The `utf8` alias is `utf8mb3` and cannot store 4-byte characters.
- Collation decides comparison and uniqueness:
  - MySQL 8.0: `utf8mb4_0900_ai_ci` (accent- and case-insensitive), `utf8mb4_0900_as_cs` (accent- and case-sensitive), `utf8mb4_bin` (byte comparison).
  - Earlier MySQL and MariaDB use other names (`utf8mb4_general_ci`, UCA variants). Never copy a collation name across products without checking.
- Mixed collations across joined columns prevent index use and can raise "Illegal mix of collations". Keep them consistent.
- Set the connection charset too; a correct column with a `latin1` connection can still corrupt data.

## Generated columns

```sql
ALTER TABLE users
  ADD COLUMN email_domain VARCHAR(255)
    GENERATED ALWAYS AS (SUBSTRING_INDEX(email, '@', -1)) VIRTUAL,
  ADD INDEX idx_email_domain (email_domain);
```

- `VIRTUAL`: computed on read, no storage, can be indexed in InnoDB.
- `STORED`: computed on write, stored, can be indexed and read like a normal column.
- The expression must be deterministic. Use generated columns to index JSON fields and to centralize derived values instead of application-maintained copies.
- Adding a `STORED` generated column rebuilds the table; a `VIRTUAL` one can be in-place. Check the version's online-DDL table.

## Common type mistakes

- Money in `FLOAT`/`DOUBLE`.
- `TIMESTAMP` without a time-zone policy, or assuming it survives 2038.
- `VARCHAR(255)` everywhere, including long text and short codes.
- `utf8` instead of `utf8mb4`.
- Case-insensitive collation for case-sensitive identifiers.
- `ENUM` values coupled to ordinals in application code.
- `NULL` used to mean both "unknown" and "not applicable".
