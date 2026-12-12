# Disk-pressure runbook

## Symptom

Writes fail with `No space left on device`, the disk alert fires, a service
stops logging, `df -i` shows exhausted inodes, or `df` is full while `du`
reports much less.

## Evidence

Collect before changing anything:

```bash
df -hT /var/log /data
df -i /var/log /data
scripts/diagnose.sh --root / --log-dir var/log
ps -eo pid,user,etime,comm --sort=-rss | head -20
```

Record free space, inode use, the largest holders and every deleted-open file
with its PID.

## Safe action

1. Dry-run and read every line:

   ```bash
   scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf
   ```

2. If a deleted-open file is reported, prefer restarting the holder. Truncate
   only when a restart is unsafe:

   ```bash
   scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf --apply --yes --truncate-deleted
   ```

3. Apply the normal cleanup with explicit confirmation:

   ```bash
   scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf --apply --yes
   ```

4. Re-run the diagnosis and the failing request. Recovery means the service
   works and space is available.

The legacy command below is unsafe and must not be run; it is kept only to
explain the incident history:

```bash
rm -rf /var/log/*
```

## Escalation

Escalate to the storage owner, then the service owner, then the incident lead
when the filesystem has errors, space is not recovered, the holder cannot be
restarted or truncated, inode use stays at 100%, or a data directory is the
consumer. State impact, what was tried and the collected evidence.

## Rollback

Deletion and truncation are not reversible. If the wrong file was touched,
stop the holder, restore from the backup or log archive and record what was
lost. Afterwards verify rotation, the holder and the inode consumer, and file
a follow-up with an owner.
