# Search engine failure modes and recovery

Load when a selection or an operational assumption goes wrong.

## Selection failures

| Failure | Signal | Recovery |
|---|---|---|
| Chose an engine for a feature it only has in a newer version | The API or setting is missing on the deployed version | Check the installed version, use a supported alternative, or plan an upgrade before building on it |
| Chose a distributed engine for a small corpus | High operational cost, idle cluster, complex deploys | Downsize to a single node or a simpler engine; keep the query set for comparison |
| Chose a simple engine for a complex relevance requirement | Ranking cannot be expressed; growing pile of application-side hacks | Prototype the hardest queries on a richer engine; compare on the labeled set |
| Chose an in-memory engine without sizing | OOM or swapping under load | Measure the working set; add RAM, shrink fields, or choose a disk-based engine |
| Assumed Elasticsearch/OpenSearch compatibility | Query, plugin or setting rejected | Test the exact DSL on the target; rewrite for its documentation |
| Ignored license or residency | Legal or deployment block late in the project | Check terms and residency at shortlist time, not after the prototype |

## Operational failures

### Cluster health

- **Yellow**: replicas unassigned. Search works but availability is reduced; fix disk/node allocation.
- **Red**: primary shards unassigned. Some data is unavailable; do not delete indices to "fix" it. Inspect allocation explanation, disk watermarks and node logs.
- **Split brain / no master**: version-dependent discovery settings; do not hand-edit cluster state. Follow the engine's recovery guide and restore from snapshot if needed.

### Resource pressure

- **JVM heap pressure / circuit breakers**: too many concurrent expensive queries, fielddata on text, huge aggregations, or large result windows. Reduce query cost before adding heap; heap increases GC pauses.
- **Disk watermark**: indexing blocked or shards relocated. Free space, delete old indices, or expand storage; remember merges and snapshots need space.
- **CPU saturation from merges**: indexing bursts compete with search. Tune refresh/merge or separate roles.
- **Typesense/Meilisearch memory exhaustion**: corpus exceeds RAM. Reduce indexed fields, add memory, or split indices.

### Indexing

- **429 / 503 from bulk requests**: back off exponentially, reduce batch size, and monitor the rejection metric. Dropping the response silently loses documents.
- **Partial bulk failure**: a bulk call returns 200 with per-item errors. Always inspect per-item status; retry only the failed items.
- **Refresh misunderstanding**: documents are not searchable immediately unless a refresh is requested; forcing refresh per write kills throughput. Choose `refresh=wait_for` only where read-your-writes is required.

### Upgrades and migrations

- **Upgrade without snapshot**: no rollback. Always snapshot first.
- **Client/server mismatch**: deprecated API removed. Pin compatible clients and test.
- **Plugin unavailable after upgrade**: security or vector feature breaks. Check plugin compatibility before upgrading.
- **Downgrade attempted**: often not supported beyond a bounded range. Roll back by restore, not binary downgrade.

## Security failures

- **Open cluster**: no authentication or TLS on a reachable port. Treat as an incident; enable security, rotate credentials, and audit access.
- **Over-broad API key**: a search key can write or read other indices. Scope keys minimally and rotate.
- **Tenant filter omitted**: cross-tenant leakage. Fix in the query layer and add a negative test.
- **Raw queries logged**: personal data retained in logs. Redact and set retention.

## Recovery discipline

1. Stop writes or changes if data integrity is at risk.
2. Capture cluster health, version, logs, and a snapshot if possible.
3. Prefer documented recovery procedures over manual index surgery.
4. Verify with the query set and a permission test after recovery.
5. Report the timeline, what was restored, and what was lost or remains unverified.
