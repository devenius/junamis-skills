# Consistency and replication

Decide what each read must see before choosing replication.

## Vocabulary

- **Strong consistency:** a read sees the latest committed write.
- **External consistency:** the order of transactions matches real time across the whole system.
- **Eventual consistency:** replicas converge; a read may be stale.
- **RPO/RTO:** acceptable data loss and restore time after a failure.

## Per-service behavior

| Service | Default consistency | Replication | What it survives |
|---|---|---|---|
| Cloud SQL | Strong on the primary; replicas can lag | HA standby in another zone; read replicas | Zone failure with HA; not automatic multi-region |
| Spanner | Strong, externally consistent (TrueTime) | Synchronous Paxos across replicas | Depends on regional/dual-region/multi-region config |
| BigQuery | ACID in storage | Automatic across multiple locations | Location-level failure |
| Cloud Storage | Strong read-after-write for objects | Regional vs dual/multi-region | Zone or region depending on location |
| Firestore | Strong consistency | Automatic multi-region | Region failure depending on location |
| Pub/Sub | At-least-once delivery assumed | Service-managed | Redelivery, not exactly-once |

The table is orientation. Confirm the current guarantee for the edition and configuration in scope.

## Decision questions

1. Must a read after a write see that write? If yes, route it to the primary or a strongly consistent service.
2. What is the acceptable RPO? Zero usually means synchronous replication and higher write latency.
3. What failure must be survived: a zone, a region, or a data-center incident?
4. Is the workload read-heavy? Then replicas help; if write-heavy, they do not.
5. Can the application tolerate stale reads for analytics, dashboards or caches? Usually yes; for balances or inventory, usually no.

## Replication pitfalls

- Treating a read replica as a backup. It is not; corruption replicates.
- Assuming HA means multi-region. Cloud SQL HA is zonal failover.
- Forgetting that multi-region increases write latency and cost.
- Not testing failover or restore, then claiming an RTO.
- A Pub/Sub consumer that assumes exactly-once and double-charges on redelivery.

## Verification

- Read the instance/database configuration for location, replicas and HA.
- Run a failover or restore drill in a non-production copy.
- Record the measured RTO and the observed RPO, or mark them unverified.
