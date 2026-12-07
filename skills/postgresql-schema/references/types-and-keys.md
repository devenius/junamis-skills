# Types and keys

## When to load this reference

Load when choosing identifiers, temporal or money types, text or JSON representation, enum versus lookup tables, or when designing primary keys, foreign keys and tenant scoping. Load before a new table or a key migration, and when an existing column type is ambiguous. The target PostgreSQL version decides which types and key features exist.

## Identifier strategy

| Strategy | Use when | Cost |
|---|---|---|
| `bigint GENERATED ALWAYS AS IDENTITY` | Internal surrogate key; insert-heavy tables; compact indexes. | 8 bytes; sequence gaps on rollback/crash; exposes ordering and approximate volume. |
| `bigint` sequence with `BY DEFAULT` | Application occasionally supplies an explicit id (imports, sharding). | Same as identity; `GENERATED ALWAYS` is safer against accidental overrides. |
| `uuid` v4, application or `gen_random_uuid()` (core 13+) | Distributed generation, opaque external ids, merge across systems. | 16 bytes; random insert order bloats the primary-key B-tree and scatters heap writes. |
| `uuidv7()` | PostgreSQL 18+; want time-ordered UUIDs with index locality. | 16 bytes; embeds a timestamp; still larger than `bigint`. |
| Natural key (`text`, composite) | The value is genuinely stable, unique and externally meaningful. | Wider indexes; changes cascade; never reuse after delete. |

`serial` is legacy syntax for an integer sequence. It is not wrong, but it hides ownership and caps growing tables at 32 bits. Prefer identity columns on PostgreSQL 10+.

```sql
CREATE TABLE app.orders (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  public_id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  tenant_id bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

Do not use a random UUID as the primary key of a high-volume append table unless measured insert and index behaviour is acceptable. A time-ordered UUID (v7 on 18+, or an application ULID) is the compromise when an opaque id is required.

## Type decisions

| Need | Prefer | Avoid or qualify |
|---|---|---|
| Timestamp | `timestamptz` (an instant, stored in UTC) | `timestamp` unless the value is genuinely local wall time; `timestamptz` does not store the source zone. |
| Date only | `date` | A timestamp at midnight, which invites zone bugs. |
| Duration | `interval` | Ambiguous integers whose unit lives only in code. |
| Money | `numeric(p,s)` for exact decimals; `bigint` minor units for fixed-scale currencies | `real`/`double precision`; locale-dependent `money`. |
| Text | `text` plus a `CHECK` when a limit is a real rule | `varchar(n)` as a performance myth; `char(n)` blank-pads and compares oddly. |
| Structured payload | `jsonb` for genuinely variable data, with GIN indexes and constraints on hot fields | `jsonb` as a substitute for columns and foreign keys; `json` unless text fidelity matters. |
| Small closed set | Lookup table with a foreign key | Enum when values are frequently added, removed or reordered. |
| Arrays | `type[]` for small sets read as a unit, with GIN where needed | Arrays as a replacement for a join table; no foreign key inside an array. |
| Reusable rule | `DOMAIN` for a constraint shared by many columns | A domain whose constraint is later changed without validating existing columns. |
| Derived value | Stored generated column (12+) when it must be indexed or read often | Volatile expressions; generated columns cannot reference other generated columns or be partition keys. |
| Binary | `bytea` with an application size limit or `CHECK` | Large objects unless streaming is required. |

`timestamptz` stores an instant; the session `TimeZone` controls display and parsing. Set the application and database zone policy explicitly, store UTC, and test around DST boundaries. `timestamp without time zone` is appropriate only for a wall-clock concept such as a store's local opening time.

`text` and `varchar(n)` have the same storage and performance characteristics in PostgreSQL. A length limit is a business rule, so express it as a `CHECK (length(col) <= n)` unless the fixed-width blank-padding of `char(n)` is specifically wanted.

## Keys and relationships

- A primary key creates a unique B-tree index. PostgreSQL secondary indexes store their own key plus the heap TID, not the primary key, so a wide key inflates the primary-key index and any index that repeats those columns.
- A foreign key does **not** create an index on the referencing columns. Index them when the parent is deleted/updated or the child is joined by that key.
- A composite foreign key can carry tenancy: `FOREIGN KEY (tenant_id, customer_id) REFERENCES app.customers (tenant_id, id)` prevents a row from pointing at another tenant's customer.
- `UNIQUE` creates a unique index. `NULLS NOT DISTINCT` (15+) makes nulls compare equal; primary keys reject it from 16.
- `MATCH FULL` requires all referencing columns to be null or all non-null; the default `MATCH SIMPLE` allows a partially null composite key to escape the check.
- `ON DELETE`/`ON UPDATE` actions are part of the invariant. `CASCADE` can erase more than intended; `RESTRICT` is stricter than `NO ACTION` and cannot be deferred.
- Prefer a stable surrogate key for identity and a separate unique natural key for business identity; do not recycle deleted keys.

```sql
CREATE TABLE app.customers (
  tenant_id bigint NOT NULL REFERENCES app.tenants (id),
  id bigint GENERATED ALWAYS AS IDENTITY,
  email text NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, email)
);

CREATE TABLE app.orders (
  tenant_id bigint NOT NULL,
  id bigint GENERATED ALWAYS AS IDENTITY,
  customer_id bigint NOT NULL,
  total_minor bigint NOT NULL CHECK (total_minor >= 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, customer_id)
    REFERENCES app.customers (tenant_id, id) ON DELETE RESTRICT
);
CREATE INDEX ON app.orders (tenant_id, customer_id, created_at DESC);
```

The trailing index supports the tenant-scoped customer history query and the parent-side delete check. Without it, deleting a customer scans the child table.

## Enums, domains and generated columns

- Enums are compact and ordered, but a value added by `ALTER TYPE ... ADD VALUE` cannot be used until the transaction commits, and removing or reordering values requires a new type and a column rewrite. A lookup table is easier to evolve and can carry metadata.
- A domain centralises a check, but `ALTER DOMAIN ... ADD CONSTRAINT` validates existing values and can lock dependent tables. Treat a domain change as a schema migration.
- Stored generated columns are computed on write, occupy storage and can be indexed. Virtual generated columns (18+, the default there) are computed on read and cannot be used in a partition key. Both require immutable expressions.
- An identity column on a partitioned table is available from 17; earlier designs need a sequence shared by partitions or application-generated ids.

## Migration notes

- Changing `integer` to `bigint` rewrites the table and every index; plan it as a maintenance change.
- Changing `timestamp` to `timestamptz` is not a binary-coercible no-op; the `USING` expression must define the source zone.
- Adding a `NOT NULL` column with a volatile default rewrites the table; add nullable, backfill, then validate.
- A primary-key change rebuilds the key index and every foreign key that references it; changing the key column type also rewrites every index containing it. Prefer a new unique index plus `ADD CONSTRAINT ... USING INDEX` where the version allows.

## Sources

- PostgreSQL 19 data types, accessed 2026-12-07: https://www.postgresql.org/docs/19/datatype.html
- PostgreSQL 19 identity columns and sequences, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-identity-columns.html
- PostgreSQL 19 constraints and foreign keys, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-constraints.html
- PostgreSQL 19 generated columns, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-generated-columns.html
- PostgreSQL 18 release notes (`uuidv7()`, virtual generated columns, `WITHOUT OVERLAPS`), accessed 2026-12-07: https://www.postgresql.org/docs/18/release-18.html
- PostgreSQL 19 `CREATE TABLE` and `ALTER TABLE`, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createtable.html
