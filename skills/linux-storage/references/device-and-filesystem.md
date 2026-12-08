# Devices, filesystems, LVM and RAID

## When to load this reference

Load when you must identify a device safely, plan a partition/LVM/RAID layout, choose or inspect a filesystem, review mount options, validate `fstab`, grow a volume, or evaluate encryption at rest. For capacity symptoms use [Capacity and performance](capacity-and-performance.md); for restore design use [Backup and restore](backup-and-restore.md).

## Device identity

Never address a block device by a kernel enumeration name alone.

```bash
lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINTS,MODEL,SERIAL,UUID   # older util-linux: MOUNTPOINT
blkid
ls -l /dev/disk/by-id/ /dev/disk/by-uuid/ /dev/disk/by-path/
```

| Identifier | Stable across | Use for |
|---|---|---|
| `/dev/sdX`, `/dev/vdX`, `/dev/nvmeXnY` | Probe order only | Never in `fstab` or instructions |
| `/dev/disk/by-uuid/<uuid>` | Reboot, re-plug, most hosts | `fstab` mount source |
| `/dev/disk/by-id/<id>` | Reboot; usually hardware path | Device confirmation, array assembly |
| `/dev/disk/by-path/<path>` | Port and controller path | Multipath and SAN troubleshooting |
| LVM `/dev/<vg>/<lv>` | Reboot | Logical volume references |
| `LABEL=` | Reboot; changes on relabel | Only when labels are managed |

Confirmation checklist before any write:

```text
[ ] Host name and environment match the intended target
[ ] Device path, size, model and serial match
[ ] Stable ID recorded
[ ] Filesystem or signature shown by blkid
[ ] Mounted? findmnt <device>
[ ] Part of an array, VG or multipath set?
[ ] Backup or snapshot exists and a restore was tested
[ ] Explicit approval with the exact device and operation
```

If any answer is unknown, stop. `mkfs`, `wipefs`, `dd` and repartitioning have no undo.

## Partition tables

| Table | Practical limits | Notes |
|---|---|---|
| MBR (msdos) | 4 primary partitions; 2 TiB disk addressing | Logical partitions extend count; legacy boot assumptions |
| GPT | 128 entries typical; large disks | Backup header at disk end; preferred on modern systems |
| No table | Whole-disk filesystem or LVM PV | Valid choice; document it |

Alignment matters for performance and for some array layouts. Use the distribution's parted/`sgdisk` defaults unless the platform requires otherwise, and verify the resulting start sector.

Operational layout reasons:

| Separate mount | Protects against |
|---|---|
| `/var` | Log or application data growth filling root |
| `/var/log` | Runaway logs and journal |
| `/tmp` | Temporary files, some mount hardening |
| `/home` | User data growth and backup scope |
| `/boot` | Kernel/initramfs updates isolated from data |
| Data volume | Independent growth, snapshot, encryption and restore |

Separation is not free: each volume needs capacity planning, monitoring and a mount dependency.

## LVM

| Object | Meaning | Check |
|---|---|---|
| PV | Physical volume, a disk or partition | `pvs`, `pvdisplay` |
| VG | Volume group, pool of extents | `vgs`, `vgdisplay` |
| LV | Logical volume | `lvs`, `lvdisplay` |
| Thin pool | Shared pool backing thin LVs | `lvs -a -o name,pool_lv,data_percent,metadata_percent` |
| Snapshot | Point-in-time LV, often thin | `lvs -a -o name,pool_lv,data_percent` |

```bash
pvs
vgs
lvs -a -o name,vg_name,lv_size,pool_lv,data_percent,metadata_percent
lvs -a -o name,vg_name,lv_size,lv_attr
```

Decision rules:

- Grow the LV before growing the filesystem, unless the filesystem spans the whole device and the tool grows both.
- Thin pools can be over-provisioned. Track both data and metadata percentages; a full metadata pool can freeze or corrupt thin volumes.
- A thin snapshot consumes pool space as the origin changes. A full pool invalidates snapshots and can stall writes.
- Do not use a snapshot as the only backup: it lives on the same storage and disappears with the pool.
- Record the exact LV path; a name reused after deletion is not the same volume.

## RAID and mdadm

```bash
cat /proc/mdstat
mdadm --detail /dev/md0
mdadm --examine /dev/<member>
mdadm --detail --scan
```

| State | Meaning | Action |
|---|---|---|
| `clean` | Fully synchronised | Monitor |
| `active` with all devices | Healthy | Monitor |
| `degraded` | Missing or failed member | Identify the failed device, replace, confirm rebuild |
| `recovering` / `resyncing` | Rebuild in progress | Do not add load or remove another member |
| `failed` | Array not usable | Stop writes if possible, use backup, involve storage owner |

Rules:

- RAID is availability, not backup. It does not survive deletion, corruption, ransomware or a lost controller.
- Rebuild time grows with capacity and load; a second failure during rebuild can lose the array.
- `--examine` reads a member device; do not run it against a mounted filesystem's LV.
- Record the array UUID and member IDs so reassembly after a reboot or controller change is unambiguous.
- Never "force" assembly or recreate an array over existing data without expert review and a backup.

## Filesystems

| Filesystem | Strengths | Limits and cautions |
|---|---|---|
| ext4 | Mature, online growth, broad tooling | Shrink offline and limited; reserved blocks; fsck at boot |
| XFS | Large filesystems, parallel I/O, online growth | No shrink; repair offline; `xfs_info` for geometry |
| Btrfs | Snapshots, checksums, subvolumes, send/receive | Feature-dependent; RAID56 caveats; verify kernel and tools |
| ZFS | Checksums, snapshots, replication, pools | Out-of-tree on many distributions; ARC memory; licensing |
| tmpfs | Fast, memory-backed | Data lost on unmount or reboot; size limit and swap interaction |

```bash
findmnt -no SOURCE,FSTYPE,OPTIONS /
findmnt --verify --verbose
xfs_info /mount
tune2fs -l /dev/<dev>
```

Checklist before promising a resize:

- [ ] Filesystem type and feature set confirmed.
- [ ] Online growth supported for the mounted state.
- [ ] Underlying LV/partition/array already enlarged.
- [ ] Free space in the pool or volume group.
- [ ] Application-level limit (quota, tablespace) considered.
- [ ] Backup or snapshot taken.
- [ ] Rollback stated; shrink is not assumed reversible.

## Mount options and fstab

`/etc/fstab` fields: source, mount point, type, options, dump, fsck pass.

```text
UUID=<uuid>  /data  ext4  defaults,noatime,nosuid,nodev  0  2
```

| Option | Effect | Caution |
|---|---|---|
| `defaults` | `rw,suid,dev,exec,auto,nouser,async` | Baseline, not a hardening option |
| `noatime` | Do not update access time | May affect tools relying on atime |
| `nodiratime` | Directory access time only | Narrower than `noatime` |
| `nosuid` | Ignore SUID/SGID bits | Breaks legitimate SUID tools |
| `nodev` | Ignore device nodes | Breaks containers or tools needing devices |
| `noexec` | Do not execute binaries | Breaks scripts and some runtimes |
| `nofail` | Boot continues if absent | Hides a required-volume failure |
| `x-systemd.*` | Unit dependencies and timeouts | Version-dependent; verify with systemd manual |
| `discard` | Online TRIM | Device-dependent; may add latency |

Validate:

```bash
findmnt --verify --verbose
systemd-analyze verify <mount-unit>   # if a native unit exists
```

Do not run `mount -a` on a remote host as a test; a bad entry can hang or drop the host into emergency mode. Prefer `findmnt --verify`, then mount the single new entry.

## Growth decision path

```text
Need more space on an existing mount?
  |
  +-- Is the block device/LV already large enough? -- yes --> grow filesystem only
  |
  +-- no --> free space in VG? -- yes --> lvextend, then grow filesystem
  |                         |
  |                         +-- no --> add PV/disk or move data
  |
  +-- Is it thin? --> check data and metadata percent before extending
  |
  +-- Is it RAID? --> add capacity to members or migrate; rebuild risk
```

Every step is a separate verification point: device size, LV size, filesystem size, application view.

## Encryption at rest

```bash
cryptsetup luksDump /dev/<dev>
cryptsetup status <name>
cryptsetup luksHeaderBackup /dev/<dev> --header-backup-file <protected-path>
```

| Concern | Requirement |
|---|---|
| Header loss | Back up the header to protected, tested storage |
| Key slots | Know which slot unlocks which path; remove unused slots deliberately |
| Boot unlock | Key file, TPM, network-bound or passphrase; document the fallback |
| Passphrase change | Test unlock in a second session before relying on it |
| Header backup security | Treat as key material; encrypt and restrict |
| Recovery | Without header and a valid key/passphrase, data is unrecoverable |

Do not enable discard, trim or network unlock without understanding the metadata leak and availability trade-offs on the detected platform.

## Hand-off rules

- Filesystem and LVM/mdadm mechanics are this skill's scope.
- Database-consistent backup and replication belong to the database skills.
- Provider volume resize, snapshot retention and encryption keys at the cloud layer belong to `cloud` (planned) or `devops-infrastructure`.
- Container volume semantics belong to `docker-operations`; the host volume is here.
- Permission or service failures on a healthy filesystem belong to `linux-system`.

## Sources

Opened 2026-12-08.

- `lvm(8)`, LVM man-pages: PV/VG/LV, thin provisioning, reporting. https://man7.org/linux/man-pages/man8/lvm.8.html
- `mdadm(8)`, man-pages: modes, `--detail`, `--examine`, monitoring. https://man7.org/linux/man-pages/man8/mdadm.8.html
- `cryptsetup(8)`, man-pages: LUKS actions, header backup and restore. https://man7.org/linux/man-pages/man8/cryptsetup.8.html
- cryptsetup project wiki: LUKS guidance and header backup. https://gitlab.com/cryptsetup/cryptsetup/-/wikis/home
- `fstab(5)`, man-pages: fields, options, `nofail`, pass number. https://man7.org/linux/man-pages/man5/fstab.5.html
- `findmnt(8)`, util-linux man-pages: inspection and `--verify`. https://man7.org/linux/man-pages/man8/findmnt.8.html
- `systemd-fstab-generator`, systemd 262: boot-time translation of `fstab`. https://www.freedesktop.org/software/systemd/man/latest/systemd-fstab-generator.html
- `xfs_info(8)`, `xfs_growfs(8)`, `xfs_repair(8)`: https://man7.org/linux/man-pages/man8/xfs_growfs.8.html
- `e2fsck(8)`, `tune2fs(8)`, `resize2fs(8)`: https://man7.org/linux/man-pages/man8/resize2fs.8.html
- ext4 high-level design, Linux kernel documentation: https://docs.kernel.org/filesystems/ext4/overview.html
