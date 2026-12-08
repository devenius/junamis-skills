# Pooling, buffer pool and measurement

## When to load this reference

Load when `max_connections` is exhausted, a pool is being sized, buffer-pool behavior is in question, or you need a defensible measurement setup with the slow query log, `performance_schema` or `sys`.

## Connections and pooling

```sql
SELECT @@max_connections, @@thread_cache_size, @@wait_timeout, @@interactive_timeout;
SHOW GLOBAL STATUS LIKE 'Threads_connected';
SHOW GLOBAL STATUS LIKE 'Max_used_connections';
SHOW GLOBAL STATUS LIKE 'Threads_created';
SHOW GLOBAL STATUS LIKE 'Aborted_connects';
```

- `max_connections` is a ceiling, not a target. Each connection consumes memory and server threads.
- `Threads_created` growing means `thread_cache_size` is too small for the connection churn.
- `wait_timeout` / `interactive_timeout`: idle connections are closed after these; pool idle settings must be shorter than them to avoid using dead connections.
- Total connections = sum over application instances of pool size, plus admin, migrations, replicas and proxies. Keep headroom.
- Too-large pools increase contention and memory; they do not add CPU. Size from concurrency needs, not from a round number.
- Transaction pooling via a proxy changes session semantics: prepared statements, user variables, temporary tables and `SET` may not persist. Check the proxy documentation and test through the proxy.
- Long-lived connections can hold open transactions. Set `autocommit` deliberately and scope the unit of work.

## Buffer pool

```sql
SELECT @@innodb_buffer_pool_size, @@innodb_buffer_pool_instances, @@innodb_buffer_pool_chunk_size;
SHOW GLOBAL STATUS LIKE 'Innodb_buffer_pool_read%';
SHOW GLOBAL STATUS LIKE 'Innodb_buffer_pool_pages%';
SHOW GLOBAL STATUS LIKE 'Innodb_buffer_pool_wait_free';
```

- `innodb_buffer_pool_size` should hold the hot working set; leave memory for the OS, connections and temporary tables.
- Multiple instances (`innodb_buffer_pool_instances`) reduce mutex contention on large pools; each instance has a minimum size.
- A high logical read ratio with low physical reads suggests the working set fits. That is a symptom, not the objective.
- `Innodb_buffer_pool_wait_free` above zero means the pool is under pressure and pages must be flushed to make room.
- Warm versus cold pool changes plans and latency; state the cache state in any measurement.
- Redo capacity on 8.0.30+ is `innodb_redo_log_capacity`; on older servers it is `innodb_log_file_size` × `innodb_log_files_in_group`. Too small forces frequent checkpoints.

## Temporary tables and sorts

```sql
SHOW GLOBAL STATUS LIKE 'Created_tmp_tables';
SHOW GLOBAL STATUS LIKE 'Created_tmp_disk_tables';
SHOW GLOBAL STATUS LIKE 'Sort_merge_passes';
```

A high disk-temp ratio suggests large intermediate results, missing indexes or oversized `SELECT` lists. Fix the query before raising `tmp_table_size`.

## Slow query log

```sql
SELECT @@slow_query_log, @@long_query_time, @@log_output, @@log_slow_extra;
SET GLOBAL slow_query_log = ON;          -- requires privilege
SET GLOBAL long_query_time = 0.5;
```

- `log_output` selects `FILE`, `TABLE` (`mysql.slow_log`) or both.
- `log_slow_extra` (8.0.14+) adds rows examined, rows sent, temp tables, and more.
- Set `long_query_time` from the workload's latency target, not from a default.
- The slow log captures completed statements; it does not show lock waits in progress.

## performance_schema and sys

```sql
SELECT digest_text, count_star, avg_timer_wait/1e12 AS avg_s, sum_rows_examined
FROM performance_schema.events_statements_summary_by_digest
ORDER BY sum_timer_wait DESC LIMIT 20;
SELECT * FROM sys.statement_analysis LIMIT 20;
SELECT * FROM sys.innodb_lock_waits;
SELECT * FROM sys.schema_unused_indexes;
```

`performance_schema` instruments server internals with some overhead; confirm what is enabled rather than assuming full coverage. The `sys` schema is a set of views over it and information_schema.

## SHOW GLOBAL STATUS counters

Useful baselines:

```sql
SHOW GLOBAL STATUS LIKE 'Questions';
SHOW GLOBAL STATUS LIKE 'Com_select';
SHOW GLOBAL STATUS LIKE 'Com_insert';
SHOW GLOBAL STATUS LIKE 'Innodb_rows_read';
SHOW GLOBAL STATUS LIKE 'Innodb_rows_inserted';
SHOW GLOBAL STATUS LIKE 'Innodb_row_lock_waits';
SHOW GLOBAL STATUS LIKE 'Innodb_row_lock_time';
```

They are cumulative since startup; take two samples and compute deltas. A single snapshot proves nothing.

## Measurement discipline

1. Capture the exact statement with parameters.
2. Record server version, buffer-pool state, dataset size and concurrency.
3. Take a baseline before the change.
4. Change one thing.
5. Re-measure with the same method.
6. Report rows examined and latency; state what was not measured.
7. Never fabricate a timing or a speedup.
