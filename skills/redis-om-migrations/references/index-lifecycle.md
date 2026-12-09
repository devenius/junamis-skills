# Index lifecycle

## When to load this reference

Load when you need to inspect, create, rebuild, alias or drop an index, or when the OM's index tooling disagrees with the deployed server.

## Inspecting

```bash
redis-cli FT._LIST                 # all index names
redis-cli FT.INFO product-idx      # definition, fields, stats, failures
redis-cli FT.INFO product-idx | grep -A2 indexing
```

Read from `FT.INFO`:

- **index_name**, **index_options**, **prefixes** and any filters;
- **attributes**: field identifier, alias, type (TEXT/TAG/NUMERIC/GEO/VECTOR), and flags such as SORTABLE, NOINDEX;
- **num_docs**: documents indexed; compare with the expected key count;
- **hash_indexing_failures**: documents rejected because a field could not be indexed;
- **indexing**: whether indexing is in progress;
- **gc_stats** / memory: index memory.

`hash_indexing_failures > 0` means some documents are invisible to queries. Inspect those documents instead of rebuilding blindly.

## Creating

The OM normally creates from the model. Manual creation is for the raw path:

```bash
FT.CREATE product-idx ON JSON PREFIX 1 catalog:product: SCHEMA
  $.name AS name TEXT
  $.category AS category TAG
  $.price AS price NUMERIC SORTABLE
```

Rules:

- One `ON HASH` or `ON JSON` choice per index; the document type must match.
- `PREFIX n prefix...` scopes the index. A broad prefix indexes unrelated keys.
- Field aliases (`AS`) decouple the query name from the JSONPath.
- `SORTABLE` only where sorted.
- `STOPWORDS`, `SEPARATOR`, `CASESENSITIVE` and vector params are index-level; changing them is a rebuild.

## Rebuilding

| Situation | Approach |
|---|---|
| Downtime acceptable | Drop and recreate, then wait for indexing to finish. |
| Zero downtime | Build `-v2` index, verify, `FT.ALIASUPDATE`, keep old until proven. |
| Small change, tool supports it | Let `om migrate` / `createIndex()` diff and recreate. |
| Stale index, data intact | Recreate from the same prefix; documents are re-indexed. |

```bash
FT.CREATE idx-v2 ...              # live physical index is idx-v1; alias is product-idx
FT.INFO idx-v2                   # wait until num_docs matches and indexing is done
# fixture queries: old vs new ids must match for unchanged fields
FT.ALIASUPDATE product-idx idx-v2
FT.DROPINDEX idx-v1              # drop the OLD index; omit DD so documents stay
```

## Aliases

- `FT.ALIASADD alias index`, `FT.ALIASUPDATE alias index`, `FT.ALIASDEL alias`.
- An alias lets readers keep one name while the physical index changes.
- Verify the implementation and client use the alias, not a cached index name.
- Do not alias an alias; check the target.

## Dropping

- `FT.DROPINDEX name` removes the index only; documents remain.
- `FT.DROPINDEX name DD` removes the index **and deletes the documents**. Treat it as data deletion with the same approval, backup and scope as any destructive command.

## Per-implementation notes

- **Python:** `Migrator().run()` diffs the model against the stored index. `om migrate` is the CLI. Read `--help`; flags change. `om migrate-data` is for documents, not the index.
- **.NET:** `IsIndexCurrent` returns whether the stored schema matches the model. If false, recreate (`CreateIndex`). There is no data-transform migration.
- **Node:** `repository.createIndex()` compares the schema and rebuilds on change. It runs on the pinned old node-redis, so confirm behavior.
- **Spring:** index creation at bootstrap means a deploy can trigger a rebuild. Guard it or pre-create in production.

## Safety checklist

- [ ] I know the current index name, prefix and field list.
- [ ] I have a backup or a rebuildable data set.
- [ ] I am not using `DD` unless deleting data is intended.
- [ ] I have a second index and an alias, or a maintenance window.
- [ ] I have fixture queries to compare old and new.
- [ ] I know how long indexing takes at real volume.
- [ ] I have a rollback (alias back) and know its limit.
