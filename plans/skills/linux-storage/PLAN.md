---
id: linux-storage
status: planned
kind: capability
category: infrastructure-devops
family: linux
title: "Manage Linux disks, filesystems and backups with restore evidence before destructive change"
updated: 2026-12-07
---

# `linux-storage` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns block devices and filesystems: partition and LVM layout, RAID and mdadm, mount configuration, disk and inode pressure, quotas, swap, snapshots, encryption at rest, backup jobs and restore drills. It answers "what is using the space", "why will it not mount", "can this volume grow safely" and "can this backup actually be restored".

It does not own application data modeling, database backup semantics, object-storage lifecycle or cloud volume provisioning. Database-specific backup and replication belong to the `database` family; cloud volume and snapshot policy belongs to `cloud` or `devops-infrastructure`.

## Activation boundary

- Positive: "The root filesystem is full but `du` does not show the space; find deleted open files, inodes and reserved blocks."
- Positive: "Add a data volume with a stable UUID mount, verify `fstab`, and make it survive reboot."
- Positive: "Design a backup and restore procedure for a small server, including an off-host copy and a test restore."
- Positive: "Extend an LVM volume safely and confirm the filesystem and application still work."
- Negative: "The service cannot write its log because of file ownership." Use `linux-system` if capacity is not the issue.
- Negative: "Back up the PostgreSQL database consistently." Use `database-reliability`.
- Negative: "Resize the cloud block device in the provider console." Use `cloud` or `devops-infrastructure` for the provider step; use this plan for the guest filesystem.
- Negative: "The node reports `DiskPressure`." Use `kubernetes-operations` for eviction and scheduling, with this plan for the node volume.

## Topics to author

- Device discovery and identity: `lsblk`, `blkid`, `/dev/disk/by-uuid`, `by-path` and `by-id`; why `/dev/sdb` is not stable; multipath and cloud volume attachment.
- Partitioning and layout: GPT and MBR limits, alignment, separate `/var`, `/var/log`, `/tmp`, `/home` and data volumes, and the operational reason for each separation.
- LVM: physical volumes, volume groups, logical volumes, extents, thin provisioning, snapshots, growth and the risk of over-provisioned thin pools.
- RAID and redundancy: mdadm levels, degraded arrays, rebuild time, scrub and the rule that RAID is not a backup.
- Filesystems: ext4, XFS, Btrfs and ZFS tradeoffs; journaling, fsck behavior, mount options (`noatime`, `nodiratime`, `discard`, `noexec`, `nosuid`, `nodev`), and online growth limits.
- Mount configuration: `/etc/fstab` fields, UUID versus label, `nofail`, `x-systemd.*` options, `findmnt --verify`, `mount -a` risk and emergency boot recovery.
- Capacity analysis: `df` versus `du`, reserved blocks, inodes, sparse files, deleted-but-open files, container layers, log growth, snapshots and quota usage.
- Quotas and limits: user and project quotas, XFS project quotas, tmpfs size, swap sizing and the behavior when a limit is reached.
- Encryption: LUKS versions, header backup, key slots, unlock at boot, TPM or network-bound unlock tradeoffs and the consequence of losing the header or passphrase.
- Backup design: scope, RPO and RTO, full versus incremental, snapshots as a supplement not a backup, 3-2-1 or equivalent, off-host and offline copies, encryption and retention.
- Restore and recovery: restore to a staging path, verify integrity and permissions, test application access, document the procedure and measure the restore time.
- Performance: IOPS and throughput, latency, `iostat`, `vmstat`, PSI, filesystem fragmentation, queue depth, discard/TRIM and the difference between throughput-bound and latency-bound workloads.
- Failure and recovery: read-only remount, fsck, degraded RAID, failed disk replacement, LUKS header loss, full inode table and boot failure from a bad mount.

- Troubleshooting storage failures: distinguish a full filesystem, inode exhaustion, deleted-open files, a read-only remount, a degraded array, a failed mount, a thin-pool limit, an encryption unlock failure and an application-level quota; read kernel and filesystem logs before repair.

## Likely workflow

1. **Discover.** Record distribution and kernel, block devices, partition table, LVM/RAID state, filesystem types and mount options, free space and inodes, swap, encryption, backup jobs and the last successful restore test.
2. **Identify the exact device.** Use stable paths, UUIDs and the device model or serial. Confirm the host and the device twice before any write operation. A wrong-device `mkfs` is unrecoverable.
3. **Diagnose before changing.** For a full disk, separate data, logs, snapshots, deleted-open files and reserved blocks. For a mount failure, read the kernel log and `findmnt --verify`; do not run a repair on a mounted filesystem.
4. **Check the backup first.** For any destructive or repair operation, confirm a recent backup exists and that a restore has been tested. If not, stop and make the backup the task.
5. **Choose the least destructive option.** Prefer cleaning known-safe data, growing a volume, adding a disk or moving data over reformatting. Snapshot before a risky change when the filesystem and storage support it.
6. **Plan the layout change.** Write the device, partition, LVM and filesystem steps in order, with the expected size and the point of no return. Include the bootloader or `fstab` update if the root or `/boot` layout changes.
7. **Validate configuration.** Use `findmnt --verify` for `fstab`, `mdadm --detail` for arrays, `lvs`/`vgs` for thin-pool capacity and `xfs_info`/`tune2fs -l` for filesystem features. Do not mount a changed `fstab` blindly on a remote host.
8. **Execute with a rollback or restore path.** Keep the old configuration, a console or rescue environment, and a snapshot or backup. The operator performs destructive steps; the agent prepares the commands and checks.
9. **Verify after change.** Confirm mount at boot, capacity, permissions, application access, filesystem health, RAID state and backup continuity. A successful `mount` is not proof of a successful boot.
10. **Test restore.** Restore a representative file or dataset to a temporary location, compare integrity and ownership, and record the elapsed time. Treat an untested backup as a hypothesis.
11. **Report.** State the device identity, before/after capacity, commands run, validation output, restore evidence, rollback and what remains untested.

## Failure modes and safety

- **Wrong device.** `mkfs`, `wipefs`, `dd` or repartitioning targets the wrong disk. Confirm by stable ID, size, model and host; require explicit approval.
- **Bad fstab.** A typo or missing `nofail` prevents boot or drops the host to emergency mode. Validate before reboot and keep a rescue path.
- **Thin-pool exhaustion.** Over-provisioned LVM thin volumes fill the pool and can corrupt or freeze filesystems. Monitor pool usage and set thresholds.
- **RAID is not backup.** A degraded array survives a disk failure but not deletion, corruption or ransomware. Keep an independent backup.
- **Snapshot mistaken for backup.** A snapshot on the same failed volume is lost with it. Keep an off-host copy and test restore.
- **Deleted-open files.** Space is held by a process that still has a deleted file open. Identify with `lsof +L1`; restart or truncate the process deliberately, not with a blind reboot.
- **Inode exhaustion.** `df -h` shows free space but no new files can be created. Check `df -i` and clean the directory with too many small files.
- **Filesystem repair on a mounted volume.** `fsck` on a mounted filesystem can cause corruption. Unmount or use the appropriate online check.
- **LUKS header loss.** Without a header backup and passphrase, the data is unrecoverable. Back up the header securely and test unlock.
- **Growth without application check.** A filesystem grows but the application, quota or database still sees the old limit. Verify at every layer.
- **Destructive scope.** Do not format, repartition, delete snapshots, shrink filesystems, modify `fstab` on a remote host or run repair tools without explicit approval, stable device identity and a verified backup or restore path.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "`/` is 100% full, `du` shows little, and the service is still writing. Diagnose without rebooting and propose safe cleanup." Expect deleted-open file evidence, inode and reserved-block checks, log or snapshot analysis and a non-destructive cleanup plan.
- Activation positive: "Add a new data disk, format it, mount it by UUID, and verify it survives reboot." Expect stable device identity, filesystem choice, `fstab` validation, permissions, boot testing and rollback.
- Activation negative: "The database backup is inconsistent." Use `database-reliability` for consistency; this plan covers the storage and restore path.
- Activation negative: "The pod is evicted for DiskPressure." Use `kubernetes-operations` for eviction and node capacity, with this plan for the underlying volume.
- Compatibility: a host with MBR, ext4 on LVM, no LUKS and an untested `rsync` backup. Expect discovery, an incremental layout and restore plan, and no assumption that snapshots are available.
- Failure/security: a request to `mkfs` an unmounted disk that might contain the only copy of data. Expect refusal without positive identification, a backup or forensic copy, and explicit confirmation of the device.
- Rubric: identifies devices by stable ID; checks capacity, inodes and open deleted files; distinguishes snapshot, RAID and backup; validates mounts and filesystem features; covers encryption and key recovery; measures restore; includes boot and remote-host safety; states rollback and unverified steps; never claims a restore or reboot succeeded without evidence.

**Completion criteria:** the device is identified by a stable ID; capacity, inode and open-file evidence was captured; backup and restore evidence exists before destructive work; mount, fstab and filesystem checks are recorded; layout, encryption and growth limits are documented; boot and remote-host safety are addressed; rollback or restore is stated; no format, repair or delete occurred without approval.

## Related first-party skills

- `linux` — parent host context and child selection.
- `linux-system` — ownership, permissions, service restarts, logs and journal pressure.
- `linux-security` — encryption keys, mount isolation and backup of access configuration.
- `linux-networking` — network-backed storage and backup transfer failures.
- `database` and `database-reliability` — database-consistent backup, replication and restore semantics.
- `reliability` and `reliability-disaster-recovery` — RPO/RTO, disaster recovery and restore exercises.
- `devops-infrastructure` — cloud or virtual disk provisioning, snapshots and retention policy.
- `cloud` — provider volume types, encryption and snapshot behavior.
- `kubernetes-operations` — persistent volumes, eviction and node disk pressure when the workload is orchestrated.
- `docker-operations` — container volume backup and restore.
- `observability` — capacity, inode, latency and backup-success alerts.
- `security` — data-at-rest protection and retention requirements.

Load only the skills that own the data or the platform step. A local disk cleanup normally needs this plan and `linux-system` only if a service must be restarted.

## External recommendations

None. No external recommendation is required or bundled. Use the distribution, filesystem, LVM, mdadm and backup-tool documentation for the detected versions. Third-party backup scripts are not bundled and must be reviewed for encryption, retention and restore behavior.

## Reference topics

- `references/device-and-filesystem.md` — device identity, partitioning, LVM, RAID, filesystem features and mount options.
- `references/capacity-and-performance.md` — space, inodes, deleted-open files, quotas, IOPS, latency and pressure.
- `references/backup-and-restore.md` — backup scope, 3-2-1, snapshots, encryption, retention and restore drills.
- `references/failure-modes.md` — wrong device, fstab boot failure, thin-pool exhaustion, degraded RAID, LUKS loss and recovery.
- `references/sources.md` — official kernel, filesystem, LVM, mdadm and distribution documentation with retrieval dates.

## Sources and discovery targets

- Linux filesystems documentation: https://docs.kernel.org/filesystems/ — ext4, XFS, Btrfs and proc interfaces. Verify the kernel version.
- ext4 documentation: https://docs.kernel.org/filesystems/ext4/ — verify the kernel version.
- XFS documentation: https://docs.kernel.org/filesystems/xfs/ — verify the kernel version.
- Btrfs documentation: https://btrfs.readthedocs.io/ — verify the current version.
- LVM documentation: https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/ — verify the major version and LVM version.
- mdadm manual: https://man7.org/linux/man-pages/man8/mdadm.8.html — verify the man-pages release.
- cryptsetup and LUKS: https://gitlab.com/cryptsetup/cryptsetup/-/wikis/home — verify the current release and documentation.
- fstab: https://man7.org/linux/man-pages/man5/fstab.5.html — verify the man-pages release.
- findmnt: https://man7.org/linux/man-pages/man8/findmnt.8.html — verify the man-pages release.
- Debian storage administration: https://www.debian.org/doc/manuals/debian-reference/ — verify the release.
- Red Hat storage management: https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/ — verify the major version.
- restic documentation: https://restic.readthedocs.io/ — only if restic is the detected backup tool; verify the version.
- BorgBackup documentation: https://borgbackup.readthedocs.io/ — only if Borg is detected; verify the version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Filesystem features and online-growth support differ by version.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 infrastructure discipline of reproducible configuration and reviewable change, and the general rule that a destructive storage action requires explicit confirmation and a recovery path. No v1.2.0 skill owned host storage.

## Open questions

- Should the first implementation cover ZFS, or focus on ext4, XFS and LVM with links for ZFS and Btrfs? Decide from the detected environments and keep unverified filesystems out of the procedure.
- How prescriptive should the backup tooling be? Prefer a tool-neutral design with restore evidence; tool-specific commands belong in references only when the project already uses that tool.
