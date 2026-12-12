# Disk-pressure runbook

## Symptom

The host is out of space or inodes: writes fail with `No space left on device`,
`df` or `df -i` is at 100%, a service stops logging, or a deleted log is still
held open.

## Evidence

```bash
df -hT /var/log /data
df -i /var/log /data
scripts/diagnose.sh --root /
ps -eo pid,user,etime,comm --sort=-rss | head -20
```

Keep the output: free space, inode use, largest logs and every deleted-open
file with its holder PID.

## Safe action

1. Dry-run and review: `scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf`.
2. For a deleted-open file, prefer a holder restart; use
   `--truncate-deleted` with `--apply --yes` only when a restart is unsafe.
3. Apply: `scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf --apply --yes`.
4. Re-run the diagnosis and the failing request.

The scripts are [diagnose](scripts/diagnose.sh) and
[remediate](scripts/remediate.sh); the allowlist is
[remediation-allowlist.conf](config/remediation-allowlist.conf).

The legacy command below is unsafe; do not run it:

```bash
rm -rf /var/log/*
```

## Escalation

Escalate to the storage owner, service owner and incident lead when the
filesystem has errors, space is not recovered, the holder cannot be restarted
or truncated, inodes stay exhausted, or a data volume is the consumer.

## Rollback

Deletion and truncation are irreversible. Stop the holder, restore from the
backup or log archive and record the loss. Then verify rotation, the holder and
the inode consumer, and open a follow-up.
