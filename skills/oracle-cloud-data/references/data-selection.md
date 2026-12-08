# Data selection

Load when you must choose an OCI data service before designing protection or cost.

## Selection matrix

| Access pattern | Service | Choose when | Avoid when |
|---|---|---|---|
| Files, media, logs, data lake | Object Storage | HTTP(S) access, huge scale, cheap durable storage | Low-latency random writes, filesystem semantics |
| Disk for one instance | Block Volume | Database files, filesystem, boot disk | Multi-instance shared writes without a cluster FS |
| Shared POSIX filesystem | File Storage | Many instances need the same files | Very high IOPS random access |
| Oracle relational | Autonomous AI Database | You want automation and Oracle features | You need deep OS/engine control (use Base Database) |
| MySQL + analytics | MySQL HeatWave | MySQL compatibility plus in-memory analytics | You need another engine or extreme customization |
| Key-value / JSON / wide table | NoSQL Database | Variable throughput, simple access by key | Complex joins, strong multi-row relational needs |
| Cache | OCI Cache | Sub-millisecond reads, session or hot data | Durable source of truth |
| Secrets | Secret Management | Credentials, tokens | General object storage |

## Questions that decide it

1. **Is it a file, a disk, a table or a cache?** This alone removes most options.
2. **Does it need a filesystem or block device?** Then Object Storage is wrong.
3. **Does it need SQL joins and transactions?** Then a relational engine; HeatWave if MySQL, Autonomous AI Database if Oracle.
4. **Is the access key-based with variable scale?** NoSQL is a candidate.
5. **Is it truly hot and disposable?** Cache.
6. **How much data-loss is acceptable?** Drives backup and replication, not just the engine.

## Mixed designs are normal

A typical app uses Object Storage for uploads, a relational database for records, a cache for sessions, and Block Volume for the database's storage. Select each by its own access pattern; do not force one service to do all of it.

## Boundary with siblings

- Instance shape and VCN path: `oracle-cloud-compute`.
- IAM for buckets and keys, quota, monitoring: `oracle-cloud-operations`.
- Engine query tuning and schema: `database*`.
