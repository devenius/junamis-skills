# Online DDL and partitioning

## When to load this reference

Load before altering a large table, when a DDL must stay available under traffic, or when designing partition-based retention.

## The DDL problem

`ALTER TABLE` takes a metadata lock. Even an operation that permits concurrent DML can wait for existing transactions, and once it waits, later queries queue behind it. A "fast" DDL can therefore cause an outage.

Rules:

- Set a bounded `lock_wait_timeout` for the session before the `ALTER`.
- Run during a window unless you have tested the exact operation under production-like load.
- Assert the intended algorithm: `ALGORITHM=INSTANT|INPLACE|COPY`, `LOCK=NONE|SHARED|EXCLUSIVE`. If unsupported, the statement fails instead of silently copying.
- Inspect active transactions before starting:

```sql
SELECT trx_id, trx_state, trx_started, trx_mysql_thread_id, trx_query
FROM information_schema.INNODB_TRX ORDER BY trx_started;
SET SESSION lock_wait_timeout = 10;
ALTER TABLE orders ADD INDEX idx_tenant_created (tenant_id, created_at), ALGORITHM=INPLACE, LOCK=NONE;
```

## Operation profile (verify for the exact version)

| Operation | Typical profile | Risk |
|---|---|---|
| Add secondary index | In place, concurrent DML, no rebuild | Long copy; extra disk; replica lag. |
| Drop index | In place, metadata-only | Usually fast; still needs the metadata lock. |
| Add column | Instant on supported versions (default on 8.4) | Row-version and row-size limits; not for compressed tables or fulltext. |
| Drop column | Instant on supported versions | Rebuild otherwise. |
| Rename column | Instant/in place if type unchanged | Fails under some combinations. |
| Change column type | Copy, no concurrent DML | Full rebuild; can lose or truncate data. |
| Extend `VARCHAR` | In place within length-byte boundaries | Crossing 255→256 bytes requires a copy. |
| Make column `NOT NULL` | In place, rebuild | Fails if `NULL`s exist; needs strict mode. |
| Add primary key | In place but rebuilds and reorganizes | Very expensive. |
| Add foreign key | In place with restrictions | Needs indexes on both sides. |
| Change charset/collation | Often copy | Rewrites data; verify conversion. |

Always read the version's "Online DDL Operations" table rather than trusting this summary. The 8.4 manual is the authority for 8.4.

## Instant DDL caveats

- Column add/drop can be instant, but each operation creates a row version.
- Row-version limits: 64 on MySQL 8.4, 255 as of 9.1.0. When exhausted, instant add/drop is rejected and a rebuild is required.
- Instant add is not allowed for `ROW_FORMAT=COMPRESSED`, tables with `FULLTEXT` indexes, data-dictionary tables, temporary tables, or when the row size would exceed the limit.
- Mixing an instant operation with a non-instant one in the same `ALTER` downgrades the whole statement.

## External online schema change

When a direct `ALTER` is too risky:

- **`gh-ost`** (GitHub): copies to a ghost table driven by the binary log, no triggers, throttling, cutover via atomic rename. Requires binlog access and enough replica capacity.
- **`pt-online-schema-change`** (Percona Toolkit): triggers on the original table, chunked copy, atomic rename. Trigger conflicts and foreign-key caveats matter.

Both need:

1. a copy tested on production-sized data;
2. disk headroom for the shadow table plus its indexes;
3. throttling against replica lag and load;
4. a cutover check (row counts, checksum) and an abort plan;
5. the original table retained until verification.

They do not remove the metadata lock at cutover, only shorten it.

## Partitioning

```sql
CREATE TABLE events (
  id BIGINT NOT NULL AUTO_INCREMENT,
  occurred_at DATETIME NOT NULL,
  payload JSON,
  PRIMARY KEY (id, occurred_at)
) ENGINE=InnoDB
PARTITION BY RANGE COLUMNS (occurred_at) (
  PARTITION p2026_11 VALUES LESS THAN ('2026-12-01'),
  PARTITION p2026_12 VALUES LESS THAN ('2027-01-01'),
  PARTITION pmax VALUES LESS THAN (MAXVALUE)
);
```

Rules:

- Every unique key, including the primary key, must include the partitioning column. This is why `PRIMARY KEY (id, occurred_at)` is used above.
- MySQL InnoDB does not support foreign keys on partitioned tables.
- Partition pruning requires predicates on the partitioning column.
- Managing retention by `DROP PARTITION` is much cheaper than deleting rows, but dropping a partition is destructive and needs approval.
- Too many partitions increase metadata overhead and can hurt plans. Choose a granularity tied to retention.
- `EXCHANGE PARTITION` can archive a partition into a standalone table.
- Verify support and limits on the target version; partitioning features differ between MySQL and MariaDB.

```sql
SELECT PARTITION_NAME, TABLE_ROWS, DATA_LENGTH
FROM information_schema.PARTITIONS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'events';
EXPLAIN SELECT ... WHERE occurred_at >= '2026-12-01';  -- confirm pruning
```

## Rollout and rollback

Sequence through `database-migrations`: expand (add nullable column/index), backfill in batches, validate, then contract in a later release.

Rollback is limited. A dropped column or narrowed type cannot be restored by a down migration; it needs a backup. For index additions, the rollback is dropping the index, which is cheap. For a rebuild, keep the old table or a verified backup until the new path is verified.

## Checklist

- [ ] Version, variant and row format recorded.
- [ ] Exact operation profile read for that version.
- [ ] `ALGORITHM`/`LOCK` asserted.
- [ ] `lock_wait_timeout` set.
- [ ] Disk and replica capacity checked.
- [ ] Tested on a production-sized copy.
- [ ] Cutover verification and abort plan written.
- [ ] Approval, backup and blast radius stated for destructive steps.
