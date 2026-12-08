# Failure modes

Load when a storage, database, key, backup or consistency problem is in front of you.

## Data loss and deletion

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| Object overwritten or deleted | Data gone | Versioning off | Restore from backup or replication; enable versioning |
| Boot volume deleted on termination | OS and data gone | Preserve policy not set | Restore backup; set policy next time |
| Volume in wrong AD | Cannot attach | AD-specific resource | Restore backup to the target AD |
| Retention rule too long | Cannot delete for years | Object lock / retention | Wait or use a documented legal path; design duration carefully |
| Lifecycle rule misfire | Objects archived or deleted | Rule matched too broadly | Disable rule; recover from version or backup |
| Key deleted or disabled | Data unreadable | Vault key lifecycle | Re-enable or recover the key version; otherwise unrecoverable |

## Backup and restore

| Failure | Symptom | Recovery |
|---|---|---|
| No backup policy | No restore point | Enable now; accept the current exposure |
| Untested backup | Restore fails | Restore to scratch and fix the policy or permissions |
| Backup in one region only | Region outage loses both | Copy to a second region |
| Backup permission gap | Cannot restore | Confirm IAM for restore and for the target compartment |
| Retention too short | Needed point expired | Extend retention before the next incident |

## Consistency and replication

| Failure | Symptom | Recovery |
|---|---|---|
| Assuming strong consistency everywhere | Stale read in a replica | Read the service guarantee; read from primary if required |
| Replication lag | Failover loses recent writes | Measure lag; state RPO; consider synchronous option |
| Split brain on shared volume | Corruption | Never attach a volume read/write to multiple instances without a cluster-aware filesystem |

## Security

| Failure | Symptom | Recovery |
|---|---|---|
| Public bucket | Data exposed | Make private; audit access logs; rotate leaked credentials |
| Key over-permissioned | Anyone can decrypt | Least-privilege policy on the key and vault |
| Secrets in object storage | Credential leak | Move to Secret Management; rotate; scan history |
| Unencrypted export | Data leaves protected boundary | Encrypt exports and limit their lifetime |

## Honesty checks

- State the RPO you actually have, not the one you intended.
- Report a restore as verified only after it completed and the content was checked.
- If a key is gone, say the data is unrecoverable rather than implying a workaround.
