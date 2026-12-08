# Compute and storage

Compute and storage choices follow the workload contract: runtime control, scaling shape, data access pattern, durability and recovery. The product name is the last decision, not the first.

## When to load this reference

Load when choosing a runtime, instance family, container platform, function model, storage class, volume type or database engine, or when reviewing a choice that is suspected of mismatching the workload.

## Compute decision table

| Requirement | Best fit | Poor fit |
|---|---|---|
| Full OS control, agents, licensed software, custom kernel | Virtual machine | Serverless function |
| Stateless HTTP service with variable traffic | Managed containers or serverless | Single large VM with manual scaling |
| Long-running stateful process with local disk | VM or stateful container with persistent volume | Serverless function |
| Event-driven, short, bursty work | Serverless function plus queue | Always-on VM pool |
| Batch or scheduled throughput | Batch scheduler or job runner | Request-serving autoscaling group |
| GPU, FPGA or specialised hardware | Specialised instance family | General-purpose serverless |
| Strict per-tenant isolation | Separate account or dedicated host | Shared runtime with logical tenancy only |

Questions before choosing:

1. Who patches the OS, runtime and library stack?
2. What is the scaling unit and the scale-up latency?
3. What is the cold-start or boot-time budget?
4. What is the maximum execution duration and concurrency?
5. How does the workload behave during a zone or region failure?
6. What is the per-unit cost driver: vCPU-hour, request, GB-second or concurrency?

## Storage decision table

| Requirement | Best fit | Watch |
|---|---|---|
| Low-latency filesystem for one instance | Block volume | Zone-bound; resize and snapshot behaviour |
| Shared POSIX namespace across instances | Managed file system | Protocol, mount performance, multi-zone semantics |
| Durable objects, static assets, backups, data lake | Object storage | Request cost, consistency, lifecycle, egress |
| Long retention, rare retrieval | Archive tier | Retrieval time, minimum duration, early-deletion charge |
| Central backup across services | Managed backup | Coverage gaps, cross-region copy, restore testing |
| High-throughput sequential reads | Local or attached SSD | Instance replacement loses local data |

Rules:

- Separate **durability** (will the data survive) from **availability** (can it be read now) and **backup** (can it be recovered after deletion or corruption). Replication is not backup.
- Verify the consistency model before designing a read-after-write path.
- Check minimum storage duration and retrieval cost before choosing an archive tier.
- Plan the delete path: retention, legal hold, versioning and secure deletion.

## Database decision table

| Requirement | Best fit | Watch |
|---|---|---|
| Transactions, joins, constraints, mature tooling | Managed relational | Connection limits, failover, engine version, extensions |
| Known key access at high scale, flexible schema | Managed key-value or document | Query limits, consistency, index cost |
| Sub-millisecond repeated reads, ephemeral state | Managed cache | Eviction, persistence, stampede |
| Large analytical scans, columnar aggregation | Data warehouse | Load latency, concurrency, workload isolation |
| Full control of version, extension or topology | Self-hosted engine | Backup, failover, patching, capacity are yours |
| Global active-active writes | Distributed or multi-region engine | Conflict resolution, latency, cost, operational maturity |

Do not add an engine without a query pattern that the existing engine cannot serve. Each new engine adds backup, upgrade, monitoring, access control and failure behaviour.

## Sizing rules

- Size from measured or stated load, not from a product tier name. State the assumption and the observation that will validate it.
- Leave headroom for failover: a two-zone active-passive design needs the surviving zone to carry the full load.
- Check connection limits, file descriptors, ephemeral ports and burst credits, not only CPU and memory.
- Test the scale-up path, not only the steady state. A design that cannot add capacity within the traffic ramp is a capacity risk.
- Record the quota that bounds the design and the lead time to increase it.

## Failure points

- Choosing serverless for a long-running or stateful process.
- Choosing a VM for a stateless service that the team will not patch.
- Treating object-storage replication as a backup.
- Choosing an archive tier without a retrieval-time requirement.
- Sizing on average load and failing at p95 or failover.
- Adding a second database engine without the operational ownership for it.

## Sources

- AWS, Well-Architected Framework: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- AWS, Service Quotas concepts: https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html — accessed 2026-12-08.
- Microsoft, Azure Well-Architected Framework: https://learn.microsoft.com/en-us/azure/well-architected/what-is-well-architected-framework — accessed 2026-12-08.
- Google Cloud, Well-Architected Framework: https://cloud.google.com/architecture/framework — accessed 2026-12-08.
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones — accessed 2026-12-08.
