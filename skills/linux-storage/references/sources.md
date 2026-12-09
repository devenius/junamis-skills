# Source selection for Linux storage

## When to load this reference

Load when you need to decide which storage documentation is authoritative for the installed system, check whether a resize or repair claim is version-safe, or write a report that cites device, filesystem or backup behaviour. It is a selection guide, not a duplicate of the skill's source list.

## Selection order

1. The installed tool's manual page (`man 8 lvs`, `man 8 mdadm`, `man 8 cryptsetup`, `man 8 xfs_growfs`, `man 8 resize2fs`) — it matches the version on the host.
2. Upstream project documentation for the detected release (LVM, mdadm, cryptsetup, xfsprogs, e2fsprogs, btrfs-progs, OpenZFS, restic, Borg or rclone).
3. The distribution's storage administration guide for that release — packaging, default layout, service names and support status.
4. Kernel documentation for the running line — filesystem behaviour, PSI, device-mapper.
5. Provider documentation only for the provider layer (volume attach, snapshot, encryption); never for guest filesystem mechanics.

## Which source answers which question

| Question | Primary source | Do not rely on |
|---|---|---|
| LVM create/extend/thin behaviour | `lvm(8)` and LVM reports for the installed version | A copied `lvextend` line without the LV path |
| RAID state and assembly | `mdadm(8)`, `/proc/mdstat`, `--detail` | Assuming "clean" means backed up |
| LUKS header, keyslots, unlock | `cryptsetup(8)` and project wiki | A tutorial that skips header backup |
| ext4 features and resize | `tune2fs(8)`, `resize2fs(8)`, `e2fsck(8)` | Assuming online shrink |
| XFS growth and repair | `xfs_info(8)`, `xfs_growfs(8)`, `xfs_repair(8)` | Assuming XFS can shrink |
| Btrfs or ZFS capability | Project documentation for the installed version | Treating snapshots as backups |
| `fstab` semantics and boot | `fstab(5)`, `systemd-fstab-generator` | Editing without `findmnt --verify` |
| Mount inspection | `findmnt(8)` | `mount` output alone |
| Space and inode accounting | `df(1)`, `du(1)`, `lsof` | One number without the other |
| I/O pressure | `iostat(1)`, PSI kernel docs | A single latency sample |
| Backup and restore | Detected tool's documentation plus a restore drill | The job's green status |

## Version boundaries to record

| Component | Record | Why it changes the advice |
|---|---|---|
| Distribution and release | `/etc/os-release` | Default filesystem, installer layout, support |
| Kernel | `uname -r` | Filesystem features, device-mapper, PSI |
| util-linux | `findmnt --version` | `lsblk` columns, `findmnt` options |
| LVM2 | `lvm version` | Thin, cache, writecache, report fields |
| mdadm | `mdadm --version` | Metadata versions and assembly behaviour |
| e2fsprogs | `e2fsck -V` | ext4 features and resize support |
| xfsprogs | `xfs_db -V` | Growth, repair and geometry output |
| cryptsetup | `cryptsetup --version` | LUKS2 features, tokens, header handling |
| Backup tool | `restic version`, `borg --version`, `rclone version` | Repository format and restore flags |

## Claim discipline

- **Verified:** the command ran on the named host, on the named device, with output recorded.
- **Documented:** the manual or upstream page for the detected version states the behaviour; cite page and retrieval date.
- **Inferred:** expected from architecture but not observed; say what would confirm it.
- **Unknown:** not inspected; do not substitute a default.

Storage claims are hazardous because a wrong default can destroy data. When in doubt, run the read-only inspection command rather than stating a capability.

## Retrieval register

Pages below were opened on 2026-12-08 during authoring, except the backup-tool pages opened 2026-12-09. The register records what each page supports.

| Source | Supports | Note |
|---|---|---|
| `lvm(8)` at man7.org | PV/VG/LV model, thin volumes, reporting | Verify installed LVM2 version |
| `mdadm(8)` at man7.org | Modes, detail, examine, monitoring | Verify metadata version |
| `cryptsetup(8)` at man7.org | LUKS actions, header backup/restore | Verify LUKS2 support |
| cryptsetup project wiki | Header backup and format guidance | Living wiki |
| `fstab(5)` at man7.org | Fields, `nofail`, pass number | Rendering 2026-09-09 |
| `findmnt(8)` at man7.org | Inspection and `--verify` | Verify util-linux version |
| `systemd-fstab-generator` manual | Boot translation of `fstab` | Page reports systemd 262 |
| `xfs_info(8)`, `xfs_growfs(8)`, `xfs_repair(8)` | XFS geometry, growth, repair | Verify xfsprogs |
| `e2fsck(8)`, `tune2fs(8)`, `resize2fs(8)` | ext check, features, resize | Verify e2fsprogs |
| `df(1)`, `iostat(1)`, `swapon(8)` | Capacity, I/O and swap reporting | Verify coreutils/sysstat/util-linux |
| PSI kernel docs | I/O pressure stalls | Tree reported 7.4.0-rc6 |
| ext4 kernel docs | ext4 design and features | Tree reported 7.4.0-rc6 |
| restic documentation 0.20.0 | Repository, backup, restore, check | Only if restic is the detected tool |
| BorgBackup 1.4.5 documentation | Repository, encryption modes, key export, check, compact | Only if Borg is the detected tool |
| Rclone 1.76.0 documentation | Backends, config encryption, check, copy versus sync | Only if rclone is the detected tool |

The kernel documentation tree reported 7.4.0-rc6 at retrieval while the reference anchor is stable 7.3.8. Confirm filesystem features and sysctl names on the installed kernel.

## What was not verified

- No disk was formatted, partitioned, mounted, resized, repaired or encrypted for this skill.
- No RAID array was created or rebuilt; no LVM pool was extended.
- No backup was taken and no restore was executed.
- Distribution-specific installer layouts, default filesystems and snapshot integrations were not tested on a live host.

## Sources

Opened 2026-12-08; backup-tool pages opened 2026-12-09.

- `lvm(8)`: https://man7.org/linux/man-pages/man8/lvm.8.html
- `mdadm(8)`: https://man7.org/linux/man-pages/man8/mdadm.8.html
- `cryptsetup(8)`: https://man7.org/linux/man-pages/man8/cryptsetup.8.html
- cryptsetup wiki: https://gitlab.com/cryptsetup/cryptsetup/-/wikis/home
- `fstab(5)`: https://man7.org/linux/man-pages/man5/fstab.5.html
- `findmnt(8)`: https://man7.org/linux/man-pages/man8/findmnt.8.html
- `systemd-fstab-generator` (systemd 262): https://www.freedesktop.org/software/systemd/man/latest/systemd-fstab-generator.html
- `xfs_growfs(8)`: https://man7.org/linux/man-pages/man8/xfs_growfs.8.html
- `resize2fs(8)`: https://man7.org/linux/man-pages/man8/resize2fs.8.html
- `tune2fs(8)`: https://man7.org/linux/man-pages/man8/tune2fs.8.html
- `df(1)`: https://man7.org/linux/man-pages/man1/df.1.html
- `iostat(1)`: https://man7.org/linux/man-pages/man1/iostat.1.html
- `swapon(8)`: https://man7.org/linux/man-pages/man8/swapon.8.html
- PSI: https://docs.kernel.org/accounting/psi.html
- ext4: https://docs.kernel.org/filesystems/ext4/overview.html
- restic 0.20.0: https://restic.readthedocs.io/en/stable/
- BorgBackup 1.4.5: https://borgbackup.readthedocs.io/en/stable/
- Rclone 1.76.0: https://rclone.org/docs/
- Rclone crypt: https://rclone.org/crypt/
