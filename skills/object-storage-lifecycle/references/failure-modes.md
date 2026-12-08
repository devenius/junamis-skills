# Failure modes

Load this when cost persists after deletion, a lifecycle rule misfires, or
retention blocks cleanup.

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| Delete markers only | Objects gone from listing but bill unchanged | Expiration on a versioned bucket adds markers | Add noncurrent expiration after a retention decision |
| Wrong prefix | Live data expired | Filter typo or overly broad rule | Disable the rule now; restore versions; audit |
| No abort rule | Multipart parts bill forever | Failed uploads never aborted | Abort API plus `AbortIncompleteMultipartUpload` |
| Early deletion fee | Bill after archiving then deleting | Minimum storage duration | Delay the next step; account for it in the model |
| Transition of small objects | Cost rises after "optimization" | Per-object transition request cost | Size filter; aggregate small objects |
| Rule never fires | Enabled but nothing changes | Object lock, size, version or minimum filter | Inspect scope; test on a disposable object |
| Object lock surprise | Cannot delete or shorten | Compliance mode | Wait; no bypass exists |
| Governance surprise | Console deletes despite lock | Bypass permission is held | Audit who has `BypassGovernanceRetention` |
| Locked bucket policy | Cannot reduce retention or delete bucket | Irreversible GCS/Azure lock | Escalate; wait for retention |
| Archive unreadable | Restore takes hours | Cold tier | Plan restore before an incident |
| Replica reappears | Deleted object returns | Replication re-creates it | Fix replication before deleting again |
| Rule applies retroactively | Old data vanishes on save | Lifecycle applies to existing objects | Preview with a narrow prefix |
| Cost grows with versions | Storage > object count suggests | Every overwrite is a full version | Noncurrent expiration with retained count |
| Soft delete bill | Deleted data still charged | Provider soft-delete window | Wait for the window or adjust policy |

## Escalation

If data was deleted or retention was locked by mistake:

1. Stop further changes.
2. Record the exact command, time, principal, bucket and prefix.
3. Check versions, replicas, backups and soft delete.
4. Report before attempting recovery.
5. Open an incident with `reliability-incident-response` when data is at risk.
