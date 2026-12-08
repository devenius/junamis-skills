# Object and block storage

Load when designing buckets, versions, lifecycle, replication, volumes or backups.

## Object Storage design checklist

| Concern | Decision |
|---|---|
| Bucket per purpose | Separate by data classification and lifecycle, not one bucket for everything |
| Visibility | Private by default; a public bucket is a finding |
| Encryption | Provider-managed baseline; customer-managed vault key when required |
| Versioning | On for data that must survive overwrite or delete |
| Lifecycle | Move to archive or delete old versions; abort incomplete multipart uploads |
| Replication | Cross-region for disaster recovery; asynchronous, so define RPO |
| Retention / object lock | Immutability for compliance or ransomware; hard to undo |
| Access | IAM policy, pre-authenticated requests (time-limited), network-source conditions |
| Namespace | One per tenancy per region; the name is the same across regions |

```bash
oci os ns get
oci os bucket get --bucket-name <b> --namespace <ns>
oci os object list --bucket-name <b> --namespace <ns>
oci os object-version list --bucket-name <b> --namespace <ns>
```

Notes from the Object Storage page (2026-12-08): strong consistency, AES-256 encryption, regional service, service-gateway private access, and default request-rate capacity that differs between three-AD regions and others. Treat the rate numbers as an SLO, not a guarantee, and request an increase for heavy workloads.

## Block Volume design checklist

| Concern | Decision |
|---|---|
| AD | Volume and instance must be in the same availability domain |
| Type | Block volume for data, boot volume for OS |
| Attachment | iSCSI for max IOPS and bare metal; paravirtualized for simplicity on supported VMs |
| Access | Read/write, read/write shareable (needs cluster-aware FS), or read-only |
| Performance | Balanced, Higher, Ultra High, Lower Cost; changeable |
| Encryption | Default AES-256; customer-managed key for control |
| Backup | Backup policy, retention, cross-region copy |
| Replication | Async cross-region or cross-AD |
| Termination | Preserve or delete the boot volume deliberately |

```bash
oci bv volume list --compartment-id <c>
oci bv backup list --compartment-id <c>
oci bv volume-backup-policy list --compartment-id <c>
```

## Backup and restore discipline

1. Define RPO and RTO before choosing a policy.
2. Enable the backup policy on every volume and bucket that holds source data.
3. Copy critical backups to a second region.
4. Restore to a scratch location and verify content.
5. Record the restore date, source, size and result.
6. Revisit retention so backups do not outlive their usefulness or exceed cost targets.

An untested backup is a hope, not a recovery plan.
