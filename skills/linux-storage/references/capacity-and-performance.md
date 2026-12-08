# Capacity, pressure and performance

## When to load this reference

Load when a filesystem reports full, `du` disagrees with `df`, writes fail with free space showing, swap or memory pressure is suspected, quotas are involved, or a storage workload is slow. It covers space accounting, inodes, deleted-open files, snapshots, quotas, swap and I/O performance.

## First split: space, inodes, or neither

```bash
df -hT
df -i
du -xhd1 / 2>/dev/null | sort -h
```

| Observation | Likely cause | Next check |
|---|---|---|
| `df` full, `du` small | Deleted-open files, snapshots, another namespace | `lsof +L1`; snapshot/pool usage; `findmnt` |
| Space free, write fails `ENOSPC` | Inode exhaustion, ext4 reserved blocks (non-root), or quota | `df -i`; `tune2fs -l`; `quota`/project quota reports |
| Space free, write fails `EDQUOT` | Quota | `quota`, project quota reports |
| Space free, write fails `EROFS` | Read-only remount | kernel log, filesystem errors |
| Space free, write fails `EACCES` | Permission or LSM | `linux-system`; not capacity |
| Space free but thin volume error | Thin pool full | `lvs` data/metadata percent |

`df` and `du` can legitimately disagree. Establish which one is answering the question before deleting anything.

## Deleted-open files

A process holding a deleted file keeps the blocks allocated until it closes or truncates them.

```bash
lsof +L1
lsof +L1 /var
```

| Finding | Action |
|---|---|
| Application log file deleted but held | Signal the process to reopen logs, or truncate via the file descriptor with the owner's approval |
| Database file held after deletion | Do not truncate; involve the database owner |
| Unknown process | Identify owner and impact first; a blind restart may lose data |

Space returns only when the last descriptor closes. A reboot "fixes" it by ending every process, but it is not a diagnosis and may cause an outage.

## Reserved blocks and snapshots

- ext4 reserves a percentage of blocks for root by default. `df` excludes those blocks from non-root `Avail`; they are not part of `Used`, and `Used + Avail` can be less than `Size`. `Use%` can read 100% while root can still write. Confirm the reservation with `tune2fs -l` before changing it, and do not "reclaim" it as if it were ordinary used space.
- LVM snapshots and thin volumes consume pool space. `lvs -a -o name,pool_lv,data_percent,metadata_percent`.
- Btrfs and ZFS snapshots retain referenced blocks; deleting files does not free space while a snapshot holds them.
- Check the snapshot and pool layer before concluding that a filesystem is lying.

## Inodes

```bash
df -i
find <dir> -xdev -type f | wc -l
```

- Inode count is fixed at format time for ext4; XFS allocates dynamically but can still exhaust.
- A directory or mail queue with millions of tiny files is the usual cause.
- Cleanup must target the directory, not just the largest files.
- Long-term, increase inode density at format time or split the workload; do not reformat casually.

## Quotas

| Type | Scope | Check |
|---|---|---|
| User/group quota | Per UID/GID on a filesystem | `quota -u <user>`, `repquota` |
| Project quota | Per project ID; XFS supports it | `xfs_quota -x -c 'report -p'` |
| Container/runtime quota | Per container or volume | Runtime inspect output |
| Application quota | Mailbox, tenant, database | Application tooling |

Rules:

- Identify which layer returns `EDQUOT`; fixing the filesystem view will not help if the application quota is hit.
- Quotas are a capacity control, not a security boundary by themselves.
- Report usage against the limit and the grace period, not just "quota exceeded".

## Swap and memory pressure

```bash
free -h
swapon --show
cat /proc/sys/vm/swappiness
vmstat 1 5
```

| Signal | Meaning |
|---|---|
| Swap used, low free memory, high `si/so` | Active swapping; latency risk |
| Swap file/partition absent | No overflow; OOM behaviour instead |
| `swappiness` high with SSD/NVMe | More anonymous page reclaim to swap |
| OOM kills in journal | Memory exhaustion, possibly not storage |

Swap sizing is a policy decision. Hibernation needs swap at least as large as memory plus metadata; servers usually need less. Do not add swap to hide a memory leak, and do not remove it without checking the workload's behaviour under pressure.

## I/O performance

```bash
iostat -xz 1 5
cat /proc/pressure/io
cat /proc/pressure/cpu
vmstat 1 5
```

| Metric | Meaning | Caution |
|---|---|---|
| `%util` | Device busy fraction | Can be 100% on fast devices without saturation |
| `r_await`/`w_await` | Average request latency | Compare to the device's expected range |
| `aqu-sz` | Average queue depth | Deep queues raise latency |
| `rkB/s`, `wkB/s` | Throughput | Workload-dependent |
| PSI `some`/`full` | Time tasks stall on I/O | Direct contention signal |

Decision rules:

- Separate IOPS-bound (small random), throughput-bound (large sequential) and latency-bound workloads.
- A saturated device with low application throughput may be queueing, not short of raw IOPS.
- Filesystem choice and mount options affect metadata-heavy workloads.
- Measure before and after a change; do not tune from a single sample.
- A nearly full filesystem can slow writes because of fragmentation and reduced free-space locality.

## Capacity planning inputs

| Input | Why it matters |
|---|---|
| Current used and growth rate | Time to threshold |
| Daily peak and burst | Headroom requirement |
| Inode growth | Silent exhaustion |
| Snapshot and pool growth | Hidden consumption |
| Backup staging and retention | Temporary doubling |
| Log rotation and journal limits | Predictable growth |
| Restore and rebuild time | Recovery window, not just space |
| Alert thresholds | Actionable warning before failure |

Set alerts on percentage used, inode percentage, thin-pool data and metadata, array state, I/O latency and backup success. A single "disk full" alert is too late and too vague.

## Safe cleanup order

1. Identify the exact consumer with `df`, `du`, `lsof +L1`, pool and snapshot reports.
2. Prefer rotation, retention and deletion of known-safe temporary data.
3. Do not delete files owned by a database, container runtime or package manager without the owner.
4. Truncate a held log through the correct mechanism; do not remove a path a process still writes.
5. Re-measure after each step and record the delta.
6. If cleanup cannot recover enough, grow the volume or move data; reformatting is a last resort requiring backup and approval.

## Reporting

Record: command, mount, filesystem, before/after values, device identity, time, and what was deleted or moved. State clearly when space was recovered by a process restart or a snapshot deletion, and what data was affected.

## Sources

Opened 2026-12-08.

- `df(1)`, coreutils man-pages: space and inode reporting. https://man7.org/linux/man-pages/man1/df.1.html
- `iostat(1)`, sysstat man-pages: utilisation, queue, await. https://man7.org/linux/man-pages/man1/iostat.1.html
- PSI, Linux kernel documentation (tree reported 7.4.0-rc6): pressure stall information. https://docs.kernel.org/accounting/psi.html
- `swapon(8)`, util-linux man-pages: swap activation and reporting. https://man7.org/linux/man-pages/man8/swapon.8.html
- `tune2fs(8)`, e2fsprogs man-pages: reserved blocks and filesystem features. https://man7.org/linux/man-pages/man8/tune2fs.8.html
- `lvm(8)`, LVM man-pages: thin pool and snapshot reporting. https://man7.org/linux/man-pages/man8/lvm.8.html
