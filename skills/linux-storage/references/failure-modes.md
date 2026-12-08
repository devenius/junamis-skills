# Storage failure modes and recovery

## When to load this reference

Load when a storage operation failed or is about to become destructive: wrong device, bad `fstab`, thin-pool exhaustion, degraded RAID, filesystem repair, LUKS loss, read-only remount or an untested restore. Each entry gives the signature, the confirming evidence and the recovery order.

## Recovery principles

1. Stop writing to a suspect device. Every write reduces recovery options.
2. Preserve the current state before attempting repair: configuration, logs, a snapshot where safe.
3. Identify the device by stable ID before any command.
4. Prefer restore from backup over in-place repair when data integrity is unknown.
5. Never run a repair tool on a mounted filesystem unless the tool documents online operation.
6. Report unverified recovery as unverified.

## Failure table

| Failure | Signature | Confirm with | Recovery |
|---|---|---|---|
| Wrong device | `mkfs`, `wipefs`, `dd` or repartition hit the wrong disk | Device path, size, serial, `blkid`, shell history | Stop writes; restore from backup or involve specialist recovery; add a confirmation gate |
| Bad `fstab` | Boot stops at emergency mode, or a mount hangs | Console output, `findmnt --verify`, journal from rescue | Boot rescue, correct the entry, re-validate, then reboot deliberately |
| Missing `nofail` | An optional volume blocks boot | Boot logs show a dependency wait | Add `nofail` only for genuinely optional mounts; keep required volumes strict |
| Deleted-open file | `df` full, `du` small | `lsof +L1` | Truncate through the descriptor or restart the owner with approval |
| Inode exhaustion | Writes fail, `df -h` has space | `df -i`; directory file counts | Remove or relocate the many-small-files directory; plan inode density |
| Read-only remount | Writes fail with `EROFS` | `findmnt -no OPTIONS`; kernel log | Back up readable data, check the device, repair offline, remount; do not force `rw` on a failed filesystem |
| Thin-pool exhaustion | I/O errors or freeze; pool near full | `lvs` data and metadata percent | Free or extend the pool, restore snapshots if invalidated, add monitoring |
| Degraded RAID | `mdadm --detail` shows failed/missing | `/proc/mdstat`, `--examine` | Replace the failed member, confirm rebuild, keep the independent backup |
| Rebuild failure | Second member fails during rebuild | Array state and kernel log | Stop, restore from backup, involve storage owner; do not force assembly over data |
| Filesystem repair on mounted volume | Corruption after `fsck`/`xfs_repair` | Mount state at repair time, logs | Unmount or use documented online check; restore from backup |
| LUKS header loss | Passphrase rejected or header unreadable | `cryptsetup luksDump`, `luksHeaderRestore` availability | Restore the header backup; without it, data is unrecoverable |
| Key slot misuse | Old or unknown key still unlocks | `luksDump` key slots | Remove unused slots deliberately after confirming access |
| Growth without layer check | Filesystem larger, application still limited | `df`, `lvs`, quota, tablespace | Grow each layer in order; verify at the application |
| Snapshot mistaken for backup | Source lost, snapshot gone | Snapshot location and pool | Restore from the off-host copy; redesign retention |
| Restore overwrote live data | Production files replaced | Mount/restore target, timestamps | Stop, preserve evidence, restore from a known-good copy, record the incident |
| Untested backup | Job green, restore fails | Restore attempt and error | Treat as no backup; fix and run a drill |

## Wrong-device drill

Before a destructive command, read the planned command back with the device identity:

```text
Operation: mkfs.ext4 on /dev/disk/by-id/<id>
Host: db-02
Size/model/serial: ...
Currently mounted: no
Array/VG membership: none
Backup: <repository> last verified <date>
Rollback: none (format is irreversible); restore path is backup
Approval: <owner>, <time>
```

If the operation is irreversible, the only rollback is the backup. Confirm it before proceeding.

## fstab and boot recovery

Symptoms: boot drops to emergency mode, a mount job times out, or the root filesystem is remounted read-only.

Order:

1. Use console or rescue media; do not reboot repeatedly.
2. Read the journal and the failing unit; identify the exact entry.
3. Mount the root filesystem read-write only if needed and safe.
4. Correct the entry with a stable UUID and the intended options.
5. Run `findmnt --verify --verbose`.
6. Mount the single entry and confirm data; then reboot deliberately.
7. Record the old and new entry.

Do not "fix" boot by adding `nofail` to a required volume, and do not disable `fsck` to hide corruption.

## Thin pool and snapshot detail

- Monitor both data and metadata usage. Metadata exhaustion is less forgiving than data exhaustion.
- Set thresholds that leave time to act; an over-provisioned pool can reach 100% under normal writes.
- A thin snapshot's space grows with divergence from the origin. A long-lived snapshot can consume the pool.
- If the pool is full, free space or extend it before invalidating snapshots; do not delete the origin.
- After recovery, right-size the pool and add alerting.

## RAID detail

| Event | Safe action |
|---|---|
| One member failed | Identify by serial, replace, add to array, monitor rebuild |
| Rebuild in progress | Avoid heavy I/O and further changes |
| Second failure | Stop writes, restore from backup, escalate |
| Controller or port change | Reassemble by UUID and member ID; verify before starting |
| Array not assembling | `--examine` members, check `mdadm.conf`, do not recreate over data |

RAID does not replace backup. A clean array can still contain corrupted or deleted data.

## Filesystem repair detail

- ext4: `e2fsck` offline; `-n` for a read-only check when unsure; do not use `-y` blindly on a damaged device.
- XFS: `xfs_repair` offline; `-n` for a no-modify check; a dirty log may need a mount or a documented log replay.
- Repair tools can make a damaged filesystem worse. Image the device first when the data matters.
- After repair, mount read-only, inspect, then restore missing data from backup.

## LUKS detail

- The header contains key slots and metadata. Losing it loses the volume even with the passphrase.
- Back up the header immediately after creation and after key-slot changes; store it as key material.
- Test the header backup by restoring to a scratch device, not to production.
- Document the boot unlock method and the fallback if TPM or network unlock fails.
- Deleting a key slot is irreversible for that key; confirm another slot works first.

## Reporting

State:

- The device by stable ID and the host.
- The exact operation attempted and whether it ran.
- The evidence of damage or failure.
- What was restored, from where, and how it was verified.
- What data or service remains lost, degraded or unverified.
- The prevention step and its owner.

Never report a reboot, mount, repair or restore as successful without the command output and a post-condition check.

## Sources

Opened 2026-12-08.

- `mdadm(8)`, man-pages: array states, detail, examine and assembly. https://man7.org/linux/man-pages/man8/mdadm.8.html
- `e2fsck(8)`, `xfs_repair(8)`, man-pages: offline check and repair behaviour. https://man7.org/linux/man-pages/man8/e2fsck.8.html
- `cryptsetup(8)`, man-pages: LUKS header backup, restore and key slots. https://man7.org/linux/man-pages/man8/cryptsetup.8.html
- `fstab(5)`, man-pages: boot-time mount fields and failure behaviour. https://man7.org/linux/man-pages/man5/fstab.5.html
- `findmnt(8)`, util-linux man-pages: mount verification. https://man7.org/linux/man-pages/man8/findmnt.8.html
- `lvm(8)`, LVM man-pages: thin pool and snapshot reporting. https://man7.org/linux/man-pages/man8/lvm.8.html
