---
name: linux-storage
description: "Diagnose and plan Linux storage safely: block devices and partitions, LVM and mdadm RAID, filesystems and mount options, space/inode/quota/swap pressure, snapshots, LUKS encryption at rest, and backup with restore evidence. Use when a disk is full, a mount fails, a volume must grow, an array is degraded, or a destructive storage change needs a verified rollback."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: linux
  category: infrastructure-devops
  kind: capability
---

# Linux storage

## Purpose and activation

Find what is consuming a volume or why it will not mount, and prepare the least destructive layout, growth, encryption or restore plan with evidence at every layer. The deliverable is a device identified by stable ID, before/after capacity and inode evidence, a validated mount and filesystem configuration, a backup plus tested restore path, and a named point of no return.

Activate this skill when:

- `df` says full while `du` shows little, or free space exists but new files cannot be created.
- A new disk, partition, LVM volume or RAID array must be added and survive reboot.
- A filesystem must grow, a thin pool is near its limit, or an array is degraded.
- `/etc/fstab` was changed, a mount fails at boot, or a host dropped to emergency mode.
- A backup needs design, verification or an actual restore drill.
- Encryption at rest, LUKS unlock or key recovery must be reviewed.
- A destructive operation (format, repartition, repair, shrink, delete snapshot) is proposed.

## When not to use

- **The file is unwritable because of ownership, ACLs, SELinux labels or a service account.** Use `linux-system`; capacity is not the issue.
- **A database backup must be transactionally consistent.** Use `database` or the database reliability guidance; this skill owns the storage path and restore mechanics, not database semantics.
- **The data model, schema or retention policy is the question.** That belongs to application and database ownership.
- **A cloud volume, snapshot policy or provider-side resize is requested.** Use `cloud` or `devops-infrastructure` for the provider step; only the guest side is here.
- **A Kubernetes PersistentVolume, eviction or `DiskPressure` condition is the task.** Use the Kubernetes operations guidance; this skill handles the underlying node volume.
- **Container layer or volume cleanup is the task.** Use `docker-operations`; host disk evidence supports it.
- **A backup product must be selected or licensed.** Out of scope; evaluate the detected tool and require restore evidence.
- **Forensic recovery of overwritten data is requested.** Stop; preserve the device read-only and involve a specialist.

## Project discovery

Record before proposing or running any storage change.

| Area | Collect |
|---|---|
| Host and versions | Distribution and release, kernel, `lvm version`, `mdadm --version`, `xfs_db -V`, `e2fsck -V`, `cryptsetup --version`, `findmnt --version`. |
| Devices | `lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINTS,MODEL,SERIAL,UUID` (older util-linux uses `MOUNTPOINT`), `blkid`, `/dev/disk/by-id`, `by-uuid`, `by-path`. |
| Layout | Partition table type and limits, LVM PV/VG/LV, thin pools, RAID level and state, multipath, cloud attachment. |
| Filesystems | Type, features, block size, mount options, online growth support, last check, error state. |
| Mounts | `findmnt`, `/etc/fstab`, systemd mount units, `nofail`, `x-systemd.*` options, boot dependencies. |
| Capacity | `df -hT`, `df -i`, `du -xhd1`, reserved blocks, sparse files, deleted-open files, snapshot usage, quotas. |
| Memory pressure | `free -h`, `swapon --show`, swap size and policy, `vmstat`, PSI. |
| Encryption | LUKS version, header location and backup, key slots, unlock method at boot, TPM/network binding. |
| Backup | Job, scope, schedule, destination, encryption, retention, last success, last **tested restore**, RPO/RTO. |
| Access | Console or rescue environment, current session, change window, and who may approve destructive steps. |
| Acceptance | The measurable condition that closes the task and the owner who accepts data-loss risk. |

If the backup or restore evidence is missing, say so before recommending any destructive step.

## Workflow

1. **Identify the device twice.** Use stable paths, UUID, size, model and serial. Confirm host and device. `/dev/sdb` is not an identity.
2. **Diagnose before changing.** For a full filesystem, separate data, logs, snapshots, deleted-open files, reserved blocks and inodes. For a mount failure, read the kernel log and `findmnt --verify`; do not repair a mounted filesystem.
3. **Check the backup first.** Confirm a recent backup exists and a restore has been tested. If not, make the backup the task and stop the destructive plan.
4. **Choose the least destructive option.** Clean known-safe data, grow a volume, add a disk or move data before reformatting. Snapshot before a risky change only when the filesystem and storage support it, and never treat it as the backup.
5. **Write the ordered plan.** Device, partition, LVM/RAID, filesystem, mount and bootloader steps, with expected sizes and the point of no return. Include the `fstab` or initramfs update when root or `/boot` changes.
6. **Validate configuration.** `findmnt --verify` for `fstab`, `mdadm --detail` for arrays, `lvs`/`vgs` for thin-pool capacity, `xfs_info`/`tune2fs -l` for filesystem features. Do not run `mount -a` blindly on a remote host.
7. **Prepare rollback or restore.** Keep the old configuration, a console or rescue path, and a snapshot or backup. The user performs formatting, repair, resize, encryption and restore steps.
8. **Execute one layer at a time.** Confirm each layer before the next: device visible, partition table read, PV/VG/LV active, filesystem grown, mount present.
9. **Verify after change.** Capacity, inodes, permissions, mount at boot, application access, filesystem health, RAID state and backup continuity. A successful `mount` is not proof of a successful boot.
10. **Test the restore.** Restore a representative file or dataset to a temporary path, compare content, ownership and permissions, and record elapsed time.
11. **Report.** Device identity, before/after capacity, commands run, validation output, restore evidence, rollback and what remains untested.

## Correctness, security, performance and operations

**Correctness**

- `df` reports the filesystem view; `du` reports reachable files. A gap means deleted-open files, snapshots or a different mount namespace.
- Writes failing with apparent free space point to inode exhaustion, ext4 reserved blocks, or a quota: check `df -i`, the filesystem reservation, and quota usage.
- ext4 reserves blocks for root by default; `df` excludes them from non-root `Avail` rather than counting them in `Used`, so `Used + Avail` can be less than `Size` and `Use%` can reach 100% while root can still write. Confirm the reservation with `tune2fs -l` before changing it.
- XFS grows online; ext4 grows online when mounted, but shrinking is offline and limited. Confirm the detected filesystem's support before promising a resize.
- Thin pools can be over-provisioned. Monitor data and metadata percentages, not only the filesystem's own usage.
- RAID protects against device failure, not deletion, corruption or ransomware. It is not a backup.
- A snapshot on the same volume is lost with the volume. It is a rollback aid, not an off-host copy.

**Security**

- Encryption at rest is only as strong as key custody. Back up the LUKS header to a protected, tested location; without header and passphrase the data is unrecoverable.
- Mount sensitive paths with `nosuid`, `nodev`, `noexec` where the workload allows, and keep `/tmp` and data volumes separate from `/` where practical.
- Backup repositories must be encrypted and access-controlled; a readable backup is a data breach.
- Do not put passphrases, key files or repository credentials in shell history, unit files or reports. Report location and type only.
- Restoring a backup can reintroduce old credentials, keys or vulnerable configuration. Review before restoring into production.
- A destructive command with the wrong device is unrecoverable. Require explicit confirmation with stable identity.

**Performance**

- Separate IOPS-bound, throughput-bound and latency-bound workloads. `iostat -xz` shows utilisation, queue and await; PSI shows contention.
- Queue depth, scheduler and striped layout matter for throughput; small random I/O is dominated by latency.
- Discard/TRIM behaviour differs by device and filesystem. Do not enable it blindly on a virtual or network volume.
- Filesystem fragmentation and free-space fragmentation affect writes on some filesystems; measure before defragmenting.
- Capacity headroom is a performance control: a nearly full filesystem can fragment and slow down.

**Operations**

- Record the device by stable ID and the host by name in every destructive instruction.
- Keep `/var`, `/var/log`, `/tmp` and data on separate volumes where growth would otherwise take down the host.
- Validate `fstab` before reboot and keep a rescue path; a bad entry can prevent boot.
- Prefer `nofail` only for genuinely optional mounts; it hides a broken required volume.
- Monitor inode usage, thin-pool usage, RAID state and backup success, not just free gigabytes.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong device | Format or wipe targeted the wrong disk | Stop immediately; do not write more. Use backup or specialist recovery; confirm stable ID next time. |
| Bad fstab | Boot drops to emergency mode or a mount hangs | Boot rescue, correct the entry, validate with `findmnt --verify`, and use `nofail` only where appropriate. |
| Deleted-open file | `df` full, `du` small, process still writing | Find with `lsof +L1`; truncate or restart the owning process deliberately, not with a blind reboot. |
| Inode exhaustion | `df -h` free, writes fail with no space | `df -i`; remove or relocate the directory with many small files; consider inode count at format time. |
| Thin-pool exhaustion | Filesystem freezes or errors; pool near 100% | Free space or extend the pool; set monitoring thresholds; never let metadata fill. |
| Degraded RAID | `mdadm --detail` shows failed or missing device | Replace the failed device, confirm rebuild, monitor; keep the independent backup. |
| Filesystem repair on a mounted volume | Corruption after `fsck` | Unmount or use the supported online check; restore from backup if damaged. |
| LUKS header loss | Correct passphrase no longer unlocks | Restore the header backup; without it, data is unrecoverable. Test the backup. |
| Growth without application check | Filesystem larger, application still sees old limit | Check quota, database tablespace and application configuration at each layer. |
| Snapshot as backup | Source volume lost; snapshot lost with it | Restore from the independent off-host backup; redesign retention. |
| Restore never tested | Backup job green, restore fails | Treat backup as a hypothesis; run a restore drill and record the result. |

When blocked, state the device, the missing evidence, the risk and the approval needed. Never claim a format, repair, mount-at-boot or restore succeeded without output.

## Verification and completion criteria

- The device is identified by stable ID, size, model/serial and host.
- Capacity, inode and deleted-open-file evidence was captured before cleanup or growth.
- A backup exists and a restore was tested, or the destructive step was refused and the gap recorded.
- `fstab`/mount units validate with `findmnt --verify`; boot and remote-host safety are addressed.
- LVM/RAID/filesystem state and features are recorded with the commands that produced them.
- Encryption key custody and header backup are documented and tested where encryption is in use.
- After a change, mount, capacity, permissions, application access and filesystem health are verified.
- Restore evidence includes the target, elapsed time, integrity and ownership comparison.
- The rollback or restore path is written, and the point of no return is named.
- No destructive command was executed by the agent; the user applied it with explicit approval.

Complete when the requester can answer from the record: which device, what changed, how it was validated, how to undo it, and which steps remain unverified.

## Related first-party skills

- `linux` — parent host context and child selection.
- `linux-system` — ownership, permissions, service restarts, journal and log growth.
- `linux-security` — encryption keys, mount isolation and backup of access configuration.
- `linux-networking` — network-backed storage and backup transfer failures.
- `database`, `database-migrations` — database-consistent backup, replication, restore semantics and schema growth.
- `devops`, `devops-deployment`, `devops-environments` — change windows, rollback expectations and environment context.
- `devops-infrastructure` — provisioning and infrastructure-as-code for disks, where in scope.
- `security`, `security-secrets`, `security-auditing` — data-at-rest protection, key custody and evidence.
- `observability` — capacity, inode, latency and backup-success alerts.
- `reliability`, `reliability-incident-response` — RPO/RTO, recovery exercises and incident handling.
- `performance` — IOPS, throughput and latency analysis beyond host counters.
- `docker-operations` — container volume backup and restore.
- `cloud` — provider volume types, encryption and snapshot behaviour.
- `kubernetes` — persistent volumes, eviction and node disk pressure; use only node-level evidence here.

Load only the skill that owns the data or the platform step. A local cleanup normally needs this skill, plus `linux-system` only if a service must be restarted.

## External recommendations

None. Storage behaviour depends on the installed kernel, filesystem, LVM, mdadm, cryptsetup and backup tool versions, and a generic external playbook can encode the wrong device names or unsupported features. Third-party backup scripts, formatting helpers and recovery recipes are not bundled. The fallback is this skill, its references and the official documentation for the detected components.

## Sources

Opened 2026-12-08; backup-tool pages opened 2026-12-09.

- `lvm(8)`, LVM man-pages — PV/VG/LV model, thin volumes, allocation and reporting. https://man7.org/linux/man-pages/man8/lvm.8.html
- `mdadm(8)`, man-pages — array modes, `--detail`, `--examine`, assembly and monitoring. https://man7.org/linux/man-pages/man8/mdadm.8.html
- `cryptsetup(8)`, man-pages — LUKS actions, header backup and restore, key slots. https://man7.org/linux/man-pages/man8/cryptsetup.8.html
- cryptsetup project wiki — LUKS format guidance and header backup practice. https://gitlab.com/cryptsetup/cryptsetup/-/wikis/home
- `fstab(5)`, man-pages — fields, `nofail`, `fs_passno` and boot ordering. https://man7.org/linux/man-pages/man5/fstab.5.html
- `findmnt(8)`, util-linux man-pages — mount inspection and `--verify`. https://man7.org/linux/man-pages/man8/findmnt.8.html
- `systemd-fstab-generator`, systemd 262 manual — how `fstab` becomes mount units at boot. https://www.freedesktop.org/software/systemd/man/latest/systemd-fstab-generator.html
- `xfs_info(8)`, `xfs_growfs(8)`, `xfs_repair(8)` — XFS geometry, online growth and repair. https://man7.org/linux/man-pages/man8/xfs_growfs.8.html
- `e2fsck(8)`, `tune2fs(8)`, `resize2fs(8)` — ext filesystem check, features and resize. https://man7.org/linux/man-pages/man8/resize2fs.8.html
- `df(1)`, coreutils man-pages — filesystem space and inode reporting. https://man7.org/linux/man-pages/man1/df.1.html
- `swapon(8)`, util-linux man-pages — swap activation and reporting. https://man7.org/linux/man-pages/man8/swapon.8.html
- `iostat(1)`, sysstat man-pages — device utilisation, queue and latency. https://man7.org/linux/man-pages/man1/iostat.1.html
- PSI, Linux kernel documentation (tree reported 7.4.0-rc6) — I/O pressure stall information. https://docs.kernel.org/accounting/psi.html
- ext4 high-level design, Linux kernel documentation — ext4 layout and features. https://docs.kernel.org/filesystems/ext4/overview.html
- restic documentation 0.20.0 — repository, backup, restore, check and encryption model. https://restic.readthedocs.io/en/stable/
- BorgBackup 1.4.5 documentation — repository, encryption modes, key export, check and compact. https://borgbackup.readthedocs.io/en/stable/
- Rclone 1.76.0 documentation and `crypt` backend — backends, configuration encryption, check, copy versus sync. https://rclone.org/docs/ · https://rclone.org/crypt/

Filesystem features, online-growth support and tool flags differ by version. Confirm the installed tools' manual pages before making a capability claim.

## Reference map

| File | Load when |
|---|---|
| [Device and filesystem](references/device-and-filesystem.md) | You are identifying devices, planning partitions, LVM/RAID, choosing a filesystem or validating mounts. |
| [Capacity and performance](references/capacity-and-performance.md) | Space, inodes, quotas, swap, deleted-open files, IOPS, latency or pressure is the question. |
| [Backup and restore](references/backup-and-restore.md) | You are designing backup, retention, encryption or an actual restore drill. |
| [Failure modes](references/failure-modes.md) | There is a wrong device, bad fstab, thin-pool exhaustion, degraded array, LUKS loss or failed restore. |
| [Sources](references/sources.md) | You need the dated source register, version boundaries or the evidence standard for a storage claim. |
