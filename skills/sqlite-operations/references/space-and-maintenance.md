# Space and maintenance

## When to load this reference

Load when the database file is much larger than its data, when planning `VACUUM` or auto-vacuum, when tuning page size, or when deciding whether `PRAGMA optimize` is worth running.

## Measuring first

```sql
PRAGMA page_size;
PRAGMA page_count;
PRAGMA freelist_count;
PRAGMA auto_vacuum;
PRAGMA journal_mode;
-- bytes used by free pages:
SELECT freelist_count * page_size AS free_bytes FROM pragma_page_count, pragma_page_size, pragma_freelist_count;
```

`page_count * page_size` is the main file size (approximately). `freelist_count` is the number of free pages. If free pages are a small fraction, vacuum will not reclaim much; the size may be legitimate data or fragmentation.

## VACUUM

- Rewrites the whole file into a temporary copy and replaces the original. It needs free space up to roughly twice the database size.
- Takes an exclusive lock (a write lock; in WAL mode it can run with readers but blocks writers), so schedule it.
- May change rowids in tables that do not have an explicit `INTEGER PRIMARY KEY`.
- Can change `page_size` and `auto_vacuum` when **not** in WAL mode; in WAL mode only `auto_vacuum` can be changed via vacuum.
- Fails if the connection has an open transaction or unfinalized statements.
- Removes traces of deleted content (an alternative to `secure_delete`).
- Never run it on a corrupt file.

```sql
PRAGMA journal_mode = DELETE;  -- if you need to change page_size
PRAGMA page_size = 8192;
VACUUM;
PRAGMA journal_mode = WAL;
```

## Auto-vacuum

| Mode | Behavior |
|---|---|
| `NONE` (default) | Freed pages stay in the file; reclaim with `VACUUM` |
| `FULL` | File shrinks automatically on commit; can add fragmentation and overhead |
| `INCREMENTAL` | Reclaim on demand with `PRAGMA incremental_vacuum(N)` |

Set before the first table, or change it with a `VACUUM`. For embedded apps that delete a lot, `INCREMENTAL` plus a periodic bounded reclaim is often a good compromise. For append-mostly data, `NONE` is fine.

## PRAGMA optimize and ANALYZE

```sql
PRAGMA optimize;          -- run at connection close or after schema/data changes
ANALYZE;                  -- full statistics refresh
```

`PRAGMA optimize` runs `ANALYZE` on tables where statistics would help, and is cheap to run often. `ANALYZE` refreshes `sqlite_stat1`; after a large bulk load, stale statistics can cause a sudden table scan. Confirm the feature exists on the installed version.

## Page size

- Default is typically 4096 bytes; confirm.
- Larger pages can help large sequential reads and blobs; smaller pages can help OLTP-style random access and reduce write amplification.
- Must be set before the first table, or changed via `VACUUM` outside WAL mode.
- Changing it rewrites the file; back up first.

## application_id and user_version

```sql
PRAGMA application_id = 0x41505031;  -- identify the file format
PRAGMA user_version = 7;              -- schema version
```

Use `application_id` so a tool cannot mistake one database for another, and `user_version` for migrations. Both live in the header and survive vacuum.

## Routine maintenance plan

1. Measure size, free pages and slow queries.
2. Run `PRAGMA optimize` at close; `ANALYZE` after big changes.
3. Vacuum only with evidence of reclaimable space, free disk, and an approved window.
4. Check integrity on a schedule.
5. Back up before any vacuum or page-size change.

## Checklist

- Measured before changing anything.
- Free space checked before `VACUUM`.
- Backup taken.
- `auto_vacuum` and `page_size` choices justified and recorded.
- Statistics refreshed after bulk changes.
