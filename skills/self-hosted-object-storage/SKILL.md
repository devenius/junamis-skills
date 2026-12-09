---
name: self-hosted-object-storage
description: "Choose and operate self-hosted S3-compatible object storage across SeaweedFS, Garage and the archived MinIO community edition. Covers topology, replication versus erasure coding, S3 API compatibility gaps, capacity and failure domains, upgrades, backup and restore, AGPL obligations and the maintenance trade-offs. Use when replacing MinIO, planning an on-premises or homelab bucket, sizing durability, or deciding which project to run."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: object-storage
  category: data-persistence
  kind: capability
---

# Self-hosted object storage

Running your own S3 endpoint moves cost and control to you, and also moves durability, upgrade and backup responsibility to you. The three projects in scope differ less in "does it speak S3" than in licence, topology, durability model and what they deliberately do not implement. Decide from requirements, then verify each S3 operation you actually use against the chosen project's documentation.

## Purpose and activation

Outcome: a defensible choice of self-hosted object store plus a topology, durability, upgrade and backup plan that matches the data's value.

Activate when:

- MinIO's archived community edition is in use, or is being considered.
- A team wants an on-premises, homelab or edge S3 endpoint.
- Storage must stay in a region, datacenter or network you control.
- A bucket needs geo-distribution, erasure coding or a capacity plan.
- An existing self-hosted cluster needs an upgrade, backup or failure-domain review.
- Someone proposes "just run MinIO" or "it's S3-compatible, so it's a drop-in".

## When not to use

- **Choosing a managed provider (S3, R2, GCS, Azure).** Use `object-storage-providers`.
- **The broad object model and family selection.** Use `object-storage`.
- **Upload mechanics, presigning and multipart.** Use `object-storage-uploads`.
- **Retention, versioning policy, lifecycle rules.** Use `object-storage-lifecycle`.
- **CDN, cache headers and signed downloads.** Use `object-storage-delivery`.
- **Cloudflare R2 specifics.** Use `cloudflare-storage`.
- **Container, compose or host hardening.** Use `docker`, `docker-compose`, `self-hosting` (planned) and `linux-security`.
- **Secrets and key management.** Use `security-secrets`.
- **A live data-loss incident.** Stabilize, preserve the cluster, then return here for recovery.

## Project discovery

Read-only evidence before recommending anything.

| Area | Evidence to collect |
|---|---|
| Project and version | Binary version (`weed version`, `garage --version`), image tag, commit |
| Licence | Apache-2.0, AGPL-3.0, or archived; commercial edition terms |
| Deployment | Bare metal, VM, container, Kubernetes; node and disk count |
| Topology | Zones, racks, datacenters; master/filer/gateway roles |
| Durability | Replication factor or erasure-coding scheme; failure tolerance |
| Data | Object count, total bytes, size distribution, growth rate |
| S3 surface | Every operation the app and tools use: versioning, object lock, lifecycle, tagging, ACL, policy, SSE, presigned POST, multipart, notifications |
| Clients | SDKs, CLIs, backup tools (restic, rclone), analytics engines |
| Access model | Credentials, IAM/STS, policies, per-bucket permissions |
| Network | TLS termination, private vs public endpoint, bandwidth between nodes |
| Backup | What is backed up, where, how restore is tested, RPO/RTO |
| Upgrade policy | Release cadence, changelog, rollback plan, mixed-version rules |
| Acceptance | Measurable: operations pass, durability target met, restore proven |

## Workflow

1. **Inventory the workload and the API surface.** A migration is an API migration. List every storage call and tool before comparing projects.
2. **Decide self-hosted versus managed.** Self-hosting wins on residency, cost at scale, offline/edge and control; it loses on operational burden and on capabilities you would otherwise rent. State the reason.
3. **Shortlist by hard requirements.** Remove any project that lacks a required S3 operation, a licence your policy accepts, or an active maintenance line.
4. **Design the topology.** Separate failure domains (disk, node, rack, site), size the metadata layer, and place gateways and load balancing deliberately.
5. **Choose durability.** Replication is simple and fast; erasure coding trades CPU and rebuild complexity for usable capacity. Match the scheme to the data's replaceability.
6. **Verify S3 compatibility per operation.** Test the exact edge cases you depend on: presigned POST, multipart ETags, conditional writes, versioning, object lock, lifecycle, tagging, SSE and error shapes.
7. **Design security.** TLS everywhere, private buckets by default, least-privilege credentials, audited admin access, encryption at rest and in transit.
8. **Design backup and disaster recovery.** Replication is not backup. Plan an independent copy and a tested restore.
9. **Plan the upgrade.** Read release notes, back up configuration and metadata, rehearse on a copy, and respect mixed-version rules.
10. **Validate and report.** Run the app's read/write paths, a restore, and an access review. Report decision, rejected alternatives, gaps and residual risk.

### Choosing a project

| Requirement | SeaweedFS | Garage | MinIO (community) |
|---|---|---|---|
| Licence | Apache-2.0 (Enterprise edition is commercial) | AGPL-3.0 | AGPL-3.0 |
| Maintenance | Active, near-weekly releases | Active; v1.x EOL, v3 in beta | Archived 2026-04-25; successor AIStor |
| Best fit | Large file/object counts, mixed S3 + POSIX + table/vector, scale-out | Small/medium geo-distributed clusters, low-ops self-hosting | Existing deployments only; do not start new |
| Topology | Master group, volume servers, filer, S3 gateway | Zone-aware layout, replication factor, multi-HDD nodes | Erasure sets across drives/nodes |
| Durability | Replication on hot data, optional erasure coding on warm data | Replication by layout | Erasure coding / replication |
| S3 completeness | Broad: versioning, object lock, lifecycle, tagging, policies, IAM/STS, SSE | Core + multipart + presigned; no versioning, ACL/policy, SSE, object lock | Good S3 core with policy access; no per-object ACL |
| Geo-distribution | Cross-cluster active-active replication | Native multi-zone design | Site replication in supported setups |
| Operational weight | Higher: several components and a metadata store | Lower: single binary per node | Moderate, but unmaintained |

Treat the table as a map, not a contract. Verify the current compatibility page and licence for the version you will run.

## Correctness, security and operations

**Correctness and durability**

- Replication tolerates failures by copying whole objects; erasure coding splits each object into shards. Neither protects against accidental deletion, ransomware or a bad application write.
- Size rebuild time, not just failure count. A large erasure-coded rebuild can take days and is a window of elevated risk.
- A single metadata backend can be a single point of failure. Back it up and replicate it.
- Checksums and integrity scans catch silent corruption; enable them where the project supports them.
- Do not run mixed minor versions without checking the project's guidance.

**Security**

- Terminate TLS at the endpoint or the gateway; never expose an unauthenticated admin UI.
- Keep buckets private. Grant per-key, per-bucket least privilege rather than a shared admin key.
- Rotate keys and store them in a secret manager, not in compose files.
- Understand the licence: for AGPL projects (Garage, MinIO), offering a modified version as a network service carries source-availability obligations. Legal review belongs with the owner.

**Operations**

- Monitor disk usage, volume health, rebuild progress, request errors and latency.
- Capacity is not just raw disk: replication and erasure parity consume it, and small objects amplify metadata.
- Keep configuration in version control; the data directory is not configuration.
- Upgrades: read the changelog, back up, test on a copy, upgrade one node or one tier at a time as documented.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Chose MinIO for a new cluster | No upstream fixes, security patches or release line | Migrate to SeaweedFS or Garage; keep the old cluster read-only until copied |
| Replication mistaken for backup | Objects deleted or overwritten everywhere | Restore from an independent backup; add versioning where available |
| Erasure-coded rebuild too slow | Elevated risk for days after one disk loss | Add capacity/rebuild bandwidth; reduce shard size; plan for failure during rebuild |
| Metadata store lost | Filer cannot resolve objects | Restore the metadata backend from a tested backup |
| Undocumented S3 gap | App fails on presign, ACL, versioning or lifecycle | Check the compatibility page; adapt the client or change the design |
| Mixed-version cluster | Inconsistent behavior or refused startup | Follow the documented upgrade order; roll back before serving writes |
| AGPL surprise | Compliance question after a service is offered | Review obligations before deployment; publish source if required |
| Single disk, single node | "Cluster" actually has no redundancy | State the real durability; add nodes/disks or accept the risk explicitly |
| Unauthenticated exposure | Public bucket or admin UI on the internet | Bind to a private network, enable auth, rotate keys |
| Fabricated evidence | Claimed restore or rebuild that never ran | Mark `blocked`; name the missing test and the environment it needs |

Recovery order: stop writes, preserve data and logs, restore metadata if needed, restore objects from the newest verified backup, reconcile, then re-open. When a recommendation depends on an unverified fact, label it an assumption and give the check that would confirm it.

## Verification and completion criteria

- Every required S3 operation was tested against the chosen project and version, including the risky edge cases.
- A written durability statement exists: how many disk, node, rack or site failures are tolerated, and how long rebuild takes.
- A backup was restored into a clean environment and the restored data passed an integrity check.
- TLS, authentication and per-bucket authorization were reviewed; no bucket or admin UI is public.
- Licence obligations were reviewed for the deployment model.
- The upgrade path and rollback were documented and rehearsed on a copy.
- Sensitivity: unrun checks are marked unverified, never claimed as passed.

Complete when the decision, topology, durability statement, compatibility evidence, restore proof, access review and upgrade plan are recorded.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `object-storage` | The self-hosted choice is part of a broader file feature | Object model |
| `object-storage-providers` | Comparing against managed S3, R2, GCS or Azure | Provider decision |
| `cloudflare-storage` | R2 is the alternative or target | R2 specifics |
| `object-storage-uploads` | Upload paths must work across the gateway | Write path |
| `object-storage-lifecycle` | Retention or versioning policy is required | Lifetime |
| `object-storage-delivery` | Signed downloads or CDN in front of the cluster | Read path |
| `docker`, `docker-compose` | Deploying as containers | Packaging |
| `self-hosting` (planned) | Host hardening, updates and observability | Platform |
| `linux-security`, `security-secrets` | Keys, TLS and host access | Security |

## External recommendations

None. `catalog/external-skills.yaml` has no verified external skill for self-hosted object storage; the project documentation and first-party object-storage skills cover this. Do not bundle external skill content.

## Sources

Checked 2026-12-09. Versions move; confirm against the running binary.

- SeaweedFS repository and releases, 4.57 released 2026-12-07, Apache-2.0 core: https://github.com/seaweedfs/seaweedfs and https://github.com/seaweedfs/seaweedfs/releases
- SeaweedFS Enterprise deployment and licence notes (commercial edition): https://seaweedfs.com/docs/deploy/
- Garage releases, v2.6.0 released 2026-11-24, AGPL-3.0: https://garagehq.deuxfleurs.fr/_releases.html
- Garage S3 compatibility status: https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/
- MinIO community repository, archived 2026-04-25, AGPL-3.0: https://github.com/minio/minio
- MinIO AIStor software lifecycle: https://docs.min.io/aistor/operations/software-lifecycle/

## Reference map

| File | Load when |
|---|---|
| [Decision matrix](references/decision-matrix.md) | Comparing the three projects against concrete requirements. |
| [Topology and durability](references/topology-and-durability.md) | Designing failure domains, replication or erasure coding, and capacity. |
| [S3 compatibility](references/s3-compatibility.md) | Porting a client or verifying an operation before relying on it. |
| [Operations and recovery](references/operations-and-recovery.md) | Upgrading, backing up, restoring or handling a licence question. |
| [Sources](references/sources.md) | Checking a version, licence or compatibility claim. |
