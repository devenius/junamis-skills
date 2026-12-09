# Topology and durability

## Failure domains

Order them from smallest to largest: disk, node, rack, datacenter, site. A scheme that tolerates two disk failures may still lose data if both disks are in one node. Write down which domains the design survives.

## SeaweedFS

Components:

- **Master** tracks volumes and hands out file IDs; run a Raft group (commonly three) for failover.
- **Volume servers** store blobs in append-only volume files and hold a small in-memory index.
- **Filer** adds directories and metadata on top of a configurable store.
- **S3 gateway** exposes the object API; it is stateless and scales horizontally.

Durability:

- Replication is set per volume via a placement string `xyz`: `x` copies in other data centers, `y` in other racks of the same data center, `z` on other volume servers in the same rack. So `001` is a same-rack copy, while `010` and `100` add rack and data-center spread. Confirm in the docs for your version.
- Erasure coding can be applied to warm data in the background; customize the scheme in the Enterprise edition.
- The filer's metadata store is a dependency: back it up and replicate it.

## Garage

- Nodes are assigned to zones (and capacity) in a cluster layout; the replication factor is part of that layout. Apply the layout deliberately and watch rebalancing.
- It is designed for geo-distributed clusters of small/medium size, with multi-HDD nodes supported.
- Replication tolerates node and zone loss according to the layout; a single-zone cluster has no site redundancy.
- Garage has its own permission system (per access key, per bucket) instead of S3 ACLs or policies.

## MinIO community

- Erasure sets span drives; choose server/drive counts that divide cleanly for the version you run.
- The repository is archived, so plan for no further fixes. Treat existing clusters as migration sources.

## Replication versus erasure coding

| Dimension | Replication | Erasure coding |
|---|---|---|
| Usable capacity | Lower (full copies) | Higher |
| Write cost | Simple, fast | CPU and shard work |
| Rebuild | Copy whole objects | Reconstruct shards; can be slow |
| Failure tolerance | Copies minus one | Depends on data/parity shards |
| Best for | Hot, small, latency-sensitive | Warm, large, capacity-sensitive |

Neither is a backup. Both replicate deletions and overwrites.

## Capacity planning

Raw disk is not usable capacity. Subtract:

- replication copies or erasure parity;
- reserved space and filesystem overhead;
- metadata (especially with many small objects);
- headroom for rebuild (aim to keep a node's worth of free space);
- growth for the retention period.

Write the arithmetic down so the next operator can check it.

## Durability statement

Produce one sentence per cluster, for example: "Survives one disk failure per node and one node failure; a rebuild after one node loss is expected to take N hours at current load; a site loss is not tolerated." Replace N with a measured or documented estimate, never a guess presented as fact.
