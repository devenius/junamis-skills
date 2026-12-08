# Security and sharding

Load this for hardening a deployment, choosing a shard key, or planning upgrades.

## Security baseline

1. **Enable authorization.** Start with `--auth` (or config `security.authorization: enabled`) and create an admin user before locking down. Localhost exception applies only when no users exist.
2. **Least privilege.** Create a per-application user on its own database with `readWrite` (or narrower custom roles). Reserve `root`/`userAdmin` on `admin` for operators. Separate backup, monitoring and migration users.
3. **TLS.** Require TLS for client and intra-cluster connections (`net.tls.mode: requireTLS`). Protect key files. Verify certificates, not just encryption.
4. **Network.** Bind to needed interfaces, firewall, no public exposure, use a private network or private endpoints. Deny by default.
5. **Encryption at rest.** KMIP or keyfile-backed storage encryption where the edition supports it. Client-side field-level encryption for the most sensitive fields; queryability limits apply.
6. **Auditing.** Enterprise feature; log privileged and CRUD events as required.
7. **Secrets.** Connection strings, keyfiles and certificates are secrets; never log them.
8. **Tenancy.** No row-level security; enforce tenant keys in schema, indexes and centralized filters.

```javascript
db.getSiblingDB("admin").createUser({ user: "app", pwd: passwordPrompt(),
  roles: [ { role: "readWrite", db: "appdb" } ] })
db.getSiblingDB("admin").createRole({ role: "appReader",
  privileges: [ { resource: { db: "appdb", collection: "" }, actions: [ "find" ] } ], roles: [] })
```

Verify with a login test using the actual application user, and a negative test (an operation it should not be able to do).

## Sharding

Use sharding only when one replica set cannot meet data size or write throughput.

### Shard key criteria

| Criterion | Good | Bad |
|---|---|---|
| Cardinality | Many distinct values | Low cardinality creates jumbo chunks. |
| Frequency | Even distribution | Monotonic keys (`ObjectId`, timestamp) create a hot shard for inserts. |
| Query locality | Most queries include the key | Scatter-gather to every shard. |
| Growth | Non-monotonic | Ever-increasing key. |

- Hashed keys distribute writes but hurt range queries.
- Ranged keys support range queries but risk hot spots.
- Zones place data by region or tenant class.
- Shard key choice is expensive to change; resharding is supported in newer versions but costly. Verify support on your version.

### Operations

- The balancer moves chunks; monitor chunk distribution and migration impact.
- `sh.status()` shows shards, chunks and databases enabled for sharding.
- Target queries should include the shard key; check `explain` for `SHARD_MERGE` versus targeted plans.
- Distributed transactions cost more than single-shard ones; design for locality.

## Upgrades

- Read the compatibility notes for the target major and the driver matrix.
- Understand FCV: during a rolling upgrade the old FCV keeps most old behavior until `setFeatureCompatibilityVersion` is raised. Downgrade after new-version writes may be unsafe.
- Rolling order: upgrade secondaries, step down the primary, upgrade it; then raise FCV after all members run the new binary.
- Test on a copy with production-like data; check removed operators, index build behavior and driver compatibility.
- Back up before upgrading; record versions before and after.

## Monitoring

```javascript
db.serverStatus().oplogSizeMB
rs.printSecondaryReplicationInfo()   // lag (where available)
db.serverStatus().connections
db.serverStatus().wiredTiger.cache
db.currentOp(); db.killOp(id)        // killOp is privileged and destructive
```

Alert on replication lag, oplog window, connections, cache pressure, disk, elections and backup/restore age. Assign owners to every alert.
