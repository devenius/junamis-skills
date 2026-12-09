# Operations and recovery

## Backup versus replication

Replication and erasure coding protect against hardware failure. They do not protect against:

- an accidental or malicious delete;
- an overwrite by a bad deploy;
- ransomware with valid credentials;
- corruption propagated to every copy.

A backup is an independent copy you can restore. Where the project supports versioning or object lock, use it; where it does not (Garage), an external copy is mandatory for valuable data.

## Backup plan

- **What:** object data, plus the metadata store (SeaweedFS filer), configuration, TLS material and credentials inventory.
- **How:** snapshot plus `rclone`/`restic` sync, or the project's own tooling, to a different failure domain.
- **Where:** off-cluster, ideally off-site and immutable for the retention period.
- **How often:** match the RPO. Note that a mirror is not a point-in-time backup.
- **Encryption:** backups carry the same data; encrypt them and manage the key separately.
- **Proof:** restore a sample and a full metadata set into a clean environment, run an integrity check, and record the time.

## Restore order

1. Stop writers; preserve the current state.
2. Restore the metadata store first if it is separate.
3. Restore objects; reconcile counts and checksums.
4. Verify a representative read/write path and permissions.
5. Re-open traffic and keep the old copy until the rollback window closes.

## Upgrade plan

- Read the changelog and any upgrade notes for every intermediate version.
- Back up configuration and metadata; snapshot if possible.
- Rehearse on a copy with representative data.
- Follow the documented order (for example binary first, then services). Do not mix versions unless the project says it is safe.
- Have a rollback: keep the old binaries and a compatible data snapshot.
- Watch rebuild, errors and latency after the upgrade.
- Garage v3 is a major release with breaking changes and should not be treated as a routine upgrade; v1.x is end-of-life.

## Security checklist

- TLS at the endpoint; private network for admin and internal traffic.
- No default or shared admin credentials; per-application keys.
- Buckets private by default; explicit review before any public policy.
- Audit admin actions and key changes.
- Keep the host patched; the storage software is one layer of the stack.

## Licence and maintenance review

- Apache-2.0 (SeaweedFS core) is permissive; the Enterprise edition is a separate commercial product with its own terms.
- AGPL-3.0 (Garage, MinIO): if you modify the software and offer it as a network service, you may have to offer the corresponding source. Get legal review for the deployment model; do not treat this note as legal advice.
- MinIO community is archived: no security fixes. Plan migration rather than new deployment.

## Monitoring

Track disk usage per node, volume or erasure-set health, rebuild progress, request rate, error rate and latency, and certificate expiry. Alert before capacity runs out, not after.
