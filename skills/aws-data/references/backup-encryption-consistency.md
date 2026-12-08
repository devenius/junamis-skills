# Backup, encryption and consistency

## Backup design

Define first:

- **RPO**: how much data you can lose.
- **RTO**: how fast you must be back.
- **Scope**: which stores, regions and accounts.
- **Retention**: operational, compliance, legal hold.

Then choose mechanisms:

| Mechanism | Use |
|---|---|
| Automated backups / PITR | Continuous recovery within a window |
| Manual snapshots | Known-good milestones, cross-region copies |
| Versioning (S3) | Overwrite/delete recovery, not a full backup |
| AWS Backup plans | Central policy, lifecycle to cold storage, cross-region and cross-account copies, vault lock |
| DynamoDB on-demand backups | Long-term table copies |
| Replication / global tables | Availability and locality, not point-in-time |

AWS Backup centralizes backup plans across services, supports tag-based selection, lifecycle to cold storage, cross-region and cross-account copies, Audit Manager controls, and Vault Lock for WORM retention. It coexists with native service backups; understand the overlap to avoid duplicate cost.

**Test the restore.** A backup that has never been restored is a hypothesis. Restore to a scratch target and verify data and application access.

## Encryption

- **In transit**: TLS to endpoints, enforced where the service allows.
- **At rest**: default encryption exists for many services, often with AWS owned keys. Decide whether you need AWS managed or customer managed keys for audit, rotation or cross-account control.
- **Key ownership**: a customer managed KMS key has a key policy; losing access to it loses the data. Restrict `kms:Decrypt`, enable rotation where appropriate, and use deletion protection and a waiting period.
- **Backups**: backups may use a separate key. Confirm the restore principal can decrypt the backup, not just the source.

## Consistency boundaries

| Store | Default | Strong option | Caveat |
|---|---|---|---|
| S3 objects | Strong read-after-write | Same | Bucket config is eventually consistent |
| DynamoDB | Eventually consistent reads | Strongly consistent reads, transactions | Global tables replicate asynchronously |
| RDS/Aurora | Primary is consistent | Read from primary | Replicas lag |
| ElastiCache | Whatever you cache | N/A | Invalidation is your responsibility |

## Restore checklist

1. Identify the restore point and target (new instance, new table, new bucket prefix).
2. Confirm the key and permissions for the backup.
3. Restore to a non-production target.
4. Verify row/object counts, checksums and application connectivity.
5. Record the measured restore time against RTO.
6. Only then plan a production cutover, with rollback.
