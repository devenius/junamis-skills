# Compatibility boundaries: where "Redis-compatible" ends

## When to load this reference

Load when an application uses anything beyond core key/value commands, when persistence must survive a move, or when a vendor claims drop-in compatibility. It turns the claim into a checklist of observable tests.

## The core principle

Compatibility is a property of a specific (engine, version, module, command) tuple, not of an engine brand. RESP protocol compatibility means a client can connect and exchange core commands. It says nothing about module commands, query semantics, reply shapes, persistence formats or replication internals.

Verify in this order: module is loaded, command exists, command behaves the same, data survives a restart and a restore.

## Modules and extended data types

Redis 8 ships Search, JSON, time series, probabilistic structures and vector sets in the server. Forks generally do not. Treat every non-core type as a separate migration.

| Capability | What the project documents | What to verify yourself |
|---|---|---|
| Search | Valkey Search is a separate module; its compatibility document maps Valkey Search 1.3 to Redis 8 and 1.2 to RediSearch 2. Dragonfly implements part of the `FT.*` surface and continues to add options per release. | `MODULE LIST`, `FT._LIST`, `FT.INFO <index>`, then diff `FT.SEARCH`/`FT.AGGREGATE` results for sorted, aggregated, vector and paged queries. |
| JSON | Valkey JSON is a separate official module for Valkey 8.0+. Dragonfly implements native JSON commands. | `MODULE LIST`, `JSON.SET`/`JSON.GET` round-trip, `JSON.DEBUG MEMORY`, path-edge cases, and whether the encoding version can read the source documents. |
| Time series | No Valkey time-series module was published as of the 2026-12 research; Dragonfly's compatibility docs list `TS.*`. | `TS.INFO` on an existing series, then create, add, range-query and downsample on the candidate. |
| Probabilistic | Valkey Bloom is a module; Dragonfly supports Bloom, CMS and TopK. | `BF.INFO`, `CMS.INFO`, `TOPK.INFO`, then compare false-positive behaviour on a known dataset. |
| Vector | Valkey Search provides vector support; Redis has Query Engine KNN plus the Vector Set type; Dragonfly documents native KNN/hybrid search. | Create the index, run the same KNN query with the same parameters, compare returned keys and distances. |

A module being present is necessary, not sufficient. Version skew inside a module changes accepted options and reply shapes.

## Search semantics

Even when an index rebuilds, results can differ. Compare:

- document sets for the same query, not just the first page;
- ordering when `SORTBY` is absent (ordering is undefined, so require the same set, not the same sequence);
- scoring and ranking for text queries;
- aggregation reducers and expression edge cases;
- vector recall at the same `ef_runtime`/parameters;
- error conditions: a stricter engine may reject syntax the source tolerated.

Valkey Search's own compatibility document states that index persistence formats are not interchangeable with RediSearch and that indexes must be rebuilt from the underlying hashes or JSON documents. Plan a rebuild, not a file copy.

## Persistence and RDB/AOF portability

Do not assume a snapshot is portable because both engines speak RESP.

- **RDB format is versioned and engine-specific.** Reports from cross-engine analyses say Redis 7.4+ writes RDB files that Valkey refuses, and Valkey 9 writes a `VALKEY080`-style file that Redis refuses. Treat this as reported, not guaranteed, and test with the exact versions.
- **Module data may not survive.** An RDB can load while a module's payload is dropped or rejected. Compare key counts per type before and after.
- **Dragonfly and Garnet use their own snapshot formats**, not Redis RDB. Dragonfly added an experimental AOF mode in v2.1; do not treat it as proven.
- **AOF is also engine-specific.** Replay into the candidate and compare the resulting dataset.

Safe test procedure:

1. Take a snapshot from a non-production, production-shaped source.
2. Validate the file with the matching checker (`redis-check-rdb` or `valkey-check-rdb`) where one exists.
3. Restore into a scratch candidate instance with all modules loaded.
4. Compare `DBSIZE`, key counts by type, a value sample per type, and TTL distribution.
5. Restart the candidate and repeat the comparison.

## Command surface verification

```text
MODULE LIST
COMMAND COUNT
COMMAND INFO <command>
COMMAND DOCS <command>
INFO server
```

`COMMAND INFO` reports arity, flags and key positions. It does not prove identical semantics. For each command the application uses:

1. Confirm it is listed.
2. Run it with the application's real arguments, including empty values, large values, binary data and expiry.
3. Compare replies and errors.
4. Check blocking, transaction and pipeline behaviour.

Watch for commands that exist but omit options, and for reply fields that clients parse positionally.

## Cluster and replication

Protocol compatibility does not imply cluster compatibility. Check slot assignment, cross-slot error rules, replica read behaviour, `WAIT` support, failover and client discovery. Mixed-version clusters are risky even within one project; across engines they are unsupported unless documented.

## INFO, CONFIG and notifications

Dashboards and automation often depend on these more than on data commands.

- `INFO` section and field names differ between engines and versions.
- `CONFIG GET`/`SET` parameter names differ; some managed services disable them.
- Keyspace notification classes may be missing or named differently.
- `SLOWLOG`, `LATENCY` and `MEMORY` outputs are not identical.

Re-point monitoring before cutover, or you will migrate the data and lose visibility.

## Client and driver assumptions

Many drivers feature-probe at connect time or branch on `INFO server`. Test the exact driver version against the candidate, including cluster mode, reconnect, pipelining and prepared or cached command paths. A driver that silently degrades is worse than one that errors.

## Completion checklist

- [ ] Every module and command in the inventory is present and exercised.
- [ ] Representative queries return the same document sets; order differences are explained.
- [ ] A production-shaped snapshot restores with matching key counts by type.
- [ ] Restart and failover preserve data and clients reconnect.
- [ ] Monitoring, alerts and dashboards read fields the candidate actually emits.
- [ ] Every residual gap is written down with an owner and accepted risk.

## Sources

See [sources](sources.md). Module and RDB statements that come from secondary analyses are marked as such there and must be re-tested against the installed versions.
