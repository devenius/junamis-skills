# MergeTree modelling

Load this reference when choosing a table engine, designing an ordering key, deciding partitioning, or flattening a normalized schema for ClickHouse.

## How MergeTree stores data

- Each insert creates a data part. Background merges combine parts.
- A part is sorted by the table's `ORDER BY` expression.
- The primary index is sparse: one mark per granule, and a granule is `index_granularity` rows (default 8192). A lookup reads whole granules.
- `PRIMARY KEY` defaults to `ORDER BY` and must be a prefix of it. For most tables, leave it out.
- `PARTITION BY` separates parts into directories. Parts in different partitions never merge.
- Nothing enforces uniqueness. The "primary key" is an index, not a constraint.

## Choosing ORDER BY

This is the most consequential decision. Ask which predicates appear in most selective queries.

1. List the top query shapes with their filters and group-by columns.
2. Put the most frequent equality filter first.
3. Continue in an order that still prunes for the next filter, roughly ascending cardinality.
4. Put the time column where range pruning helps, often after the tenant/entity key.
5. Stop at four or five columns unless evidence says more.

A good key:

- prunes most rows for the common query;
- keeps values that are correlated adjacent, improving compression;
- is not so wide that insert cost and memory grow without benefit.

Test variants on real data and compare `read_rows`, `read_bytes` and duration in `system.query_log`.

## Partitioning

Partitioning is a data-management tool: retention, moves between disks, and fast drops. It is not a query accelerator.

- Prefer month granularity (`toYYYYMM(time)`) unless a legal or operational requirement needs finer.
- Never partition by a high-cardinality identifier such as user or device. Put it in `ORDER BY` instead.
- Too many partitions means too many parts and merge pressure. Monitor `system.parts`.

## Denormalization

ClickHouse is built for wide analytical rows, not normalized OLTP schemas.

- Flatten one-to-one and small many-to-one dimensions at insert time.
- Use dictionaries for small lookup tables that change slowly.
- Keep arrays and nested types for multi-valued attributes instead of child tables when queries aggregate over them.
- Accept duplicated attributes; storage is cheap relative to join cost, but personal data duplication is a security and retention liability.
- Keep joins few (two or three tables is a common ceiling) and put the small table on the right.

## Engine family

| Need | Engine | Caveat |
|---|---|---|
| Immutable events | `MergeTree` | Duplicates remain |
| Latest row per key | `ReplacingMergeTree(version)` | Dedup only on merge; use `FINAL` or `argMax` to read correctly |
| Pre-aggregated rollups | `SummingMergeTree`, `AggregatingMergeTree` | Group-by must align with target `ORDER BY` |
| Cancel/update by sign | `CollapsingMergeTree(sign)` | Application must maintain sign rows |
| Sparse column upserts | `CoalescingMergeTree` | Version-gated; latest non-null per column on merge |

Specialized engines only remove rows during merges. They do not provide immediate consistency.

## Types and codecs

- Use exact integer widths (`UInt32`, not `Int64`, when the range allows).
- Avoid `Nullable` unless null differs from the default.
- Use `LowCardinality(String)` for repeated strings.
- Use `Enum` when validation or natural ordering helps.
- Choose `DateTime64` precision deliberately; the extra precision costs storage.
- Add codecs after measuring compression; the default often wins.

## Schema changes

- Adding a column is common and cheap.
- Changing a type or the sorting key rewrites parts; treat it as a migration with IO and disk headroom.
- Dropping a column is metadata-first but leaves files until cleanup; verify disk.
- Do not edit data files or Keeper metadata by hand.

## Anti-patterns

- `ORDER BY tuple()` on a large table that is always filtered.
- A UUID or timestamp alone as the ordering key when tenant filters dominate.
- Partitioning by user or by day for a multi-year table.
- Normalized dimension tables joined on every dashboard query.
- `Nullable` everywhere because the source system allowed null.
- Choosing an engine for its name rather than its merge semantics.
