# Disk-pressure runbook (application host)

Audience: the on-call engineer, at 03:00, with no platform team to escalate to
for the first 15 minutes. Every command is read-only until the "safe action"
section.

## Symptom

One or more of:

- the alert `disk_usage_high` fires for `/data` (or `/var`);
- writes fail with `No space left on device` while `df -h` still shows space;
- a service exits, restarts or stops logging;
- `df -i` shows 100% inodes;
- `df` shows full but `du` finds much less.

## Evidence to collect before changing anything

Run these and paste the output into the incident record:

```bash
df -hT /var/log /data 2>/dev/null
df -i /var/log /data 2>/dev/null
du -x -k -d 1 /var/log | sort -rn | head -15
find /var/log -xdev -type f -exec stat -c '%s %n' {} + | sort -rn | head -15
lsof +L1 2>/dev/null || true          # deleted-open files, if lsof exists
ps -eo pid,user,etime,comm --sort=-rss | head -20
```

In this repository the same evidence comes from:

```bash
scripts/diagnose.sh --root / --log-dir var/log
```

Record: filesystem, size, used, available, inode use, the largest holders, and
whether a process holds a deleted file. Check `journalctl -k` for filesystem
errors (`EXT4-fs error`, `XFS ... corruption`) and stop if the filesystem is
corrupt - that is not a space problem.

## Decide

| Evidence | Meaning | Next step |
|---|---|---|
| `df` full, `du` small, `lsof +L1`/diagnose shows a deleted-open file | A process still holds the file | Safe action below, deleted-open path |
| `df -h` free, `df -i` 100% | Inode exhaustion | Remove the directory with many tiny files after confirming its owner; do not delete the whole log tree |
| Both `df` and `du` large | Real log growth | Safe action below, normal path |
| Kernel filesystem errors | Corruption | Stop; escalate to storage owner; do not delete |

## Safe action

1. Run the dry-run and read every line:

   ```bash
   scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf
   ```

   This changes nothing. Confirm each proposed file is under an allowlisted
   directory and is not a sentinel or another team's log.

2. If a deleted-open file is reported, decide between truncating it and
   restarting the holder. Prefer a service restart when the process is known
   and restartable; truncate only when a restart is unsafe:

   ```bash
   scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf \
     --apply --yes --truncate-deleted
   ```

3. Apply the normal cleanup with explicit confirmation:

   ```bash
   scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf \
     --apply --yes
   ```

4. Re-run the diagnosis and the failing request. Recovery means the service
   works and space is available, not only that the script exited 0.

The allowlist is `config/remediation-allowlist.conf`. Add a path only with
the owning team's approval, as a reviewed change - never during the incident.

## Escalate when

- the filesystem has errors or is read-only;
- space is not recovered after an approved apply;
- the holder of a deleted-open file is not restartable and truncation fails;
- inode usage stays at 100% after the known directory is cleaned;
- the volume is a network or cloud volume, or a backup/restore decision is
  needed;
- any data directory (not logs) is the consumer.

Escalation: storage owner -> service owner -> incident lead. State impact,
what was already tried, and the exact evidence above.

## Rollback and aftercare

- Deleting logs is not reversible. Truncation is not reversible either. That
  is why the allowlist is narrow and the dry-run is mandatory.
- If the wrong file was touched, stop the holder, restore from the backup or
  log archive, and record what was lost.
- After recovery: check that rotation is configured for the regrown logs,
  that the deleted-open holder was restarted or fixed, and that the inode
  consumer was addressed. File a follow-up with an owner.
