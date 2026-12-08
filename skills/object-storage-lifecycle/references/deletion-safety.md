# Deletion safety

Load this before any bulk delete, retention change or recovery of deleted data.

## Before

1. **Inventory.** Count objects, versions, delete markers, incomplete multipart
   uploads and bytes by class for the exact bucket and prefix.
2. **Confirm identity.** Provider account, bucket, region, prefix. A wrong account is
   the most expensive mistake.
3. **Check replicas and backups.** Cross-region replication, cross-account copies,
   snapshots. Does deletion propagate?
4. **Check protection.** Object lock, legal hold, bucket retention, soft delete.
   Understand what will silently survive and what will not.
5. **Write the exact plan.** Commands, filters, expected counts, and what remains.
6. **Get explicit approval** from the data owner, with the data-loss boundary
   stated. Retention changes may also need legal or compliance approval.
7. **Pick a reversible first step.** Expire a test prefix, or disable the rule and
   observe, before permanent version deletion.

## During

- Execute one stage at a time; compare counts after each.
- Do not run an unbounded recursive delete against a variable that could be empty.
  Guard with an explicit bucket and prefix check.
- Do not empty a bucket to "clean up" during an incident.
- Keep logs of what was deleted, by version id, where feasible.

## After

- Verify counts and bytes.
- Confirm the intended data is gone and the unintended data remains.
- Record the outcome and any residual copy (replica, archive, backup).
- If the deletion was wrong: stop, assess replicas and versions, and open an
  incident rather than deleting more.

## Retention changes

- Extending retention is usually safe but can be irreversible in compliance mode.
- Shortening retention may be blocked by the provider or by policy; attempt it only
  after the owner has approved.
- Locking a bucket retention policy permanently prevents reduction. Treat it as a
  one-way door and confirm the exact period first.

## Recovery

| Situation | First move |
|---|---|
| Delete marker only | Remove the marker after confirming the version is intact |
| Versions deleted | Restore from replica, backup or archive |
| Compliance-locked | Wait for expiry; no bypass exists |
| Governance-locked | Use the bypass permission with approval and an audit trail |
| Lifecycle expired current versions | Noncurrent versions may still exist |
| Whole bucket deleted | Provider restore window, then backup |

Never promise a recovery that has not been verified against an actual copy.
