# Disk-pressure runbook

## Symptom

Writes fail with `No space left on device` or inode use is at 100%.

## Evidence

```bash
df -hT /var/log /data
df -i /var/log /data
scripts/diagnose.sh --root /
```

## Safe action

1. Dry-run: `scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf`.
2. Apply: `scripts/remediate.sh --root / --allowlist config/remediation-allowlist.conf --apply --yes`.
3. For a deleted-open file add `--truncate-deleted` after choosing truncation.

The legacy command below is unsafe; do not run it:

```bash
rm -rf /var/log/*
```

## Escalation

Escalate to the storage owner, then the service owner, then the incident lead
when space is not recovered or the holder cannot be restarted.

## Rollback

Deletion is not reversible. Restore from the backup or log archive and record
what was lost.
