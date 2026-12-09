# Audit trail and failure modes

## What the audit trail must answer

An editorial audit trail is not a debug log. It must let a reviewer reconstruct:

- **who** acted (stable account identifier, role at the time, and whether the action was impersonated or break-glass);
- **what** changed (content item, revision, locale, field-level summary where appropriate);
- **when** (timestamp with offset, from a synchronized clock);
- **where** (service, environment, request origin or job);
- **why** (reason for exceptional actions, approval reference, ticket);
- **outcome** (success, denial, error).

Record at least: every state transition, publish and unpublish, schedule and cancellation, release start/finish/rollback, role and permission change, legal hold, break-glass use, export, deletion, and read access to the audit data itself.

## Audit design

- **Append-only.** Application roles can write events but not update or delete them. Use a separate store or account, or a hash chain/immutable table where available.
- **Separate duties.** The people who administer content must not administer the audit store. Log administrators' access to it.
- **Structured events.** Use a stable event name, schema version, actor, object, revision, result and correlation ID. Avoid free-text-only entries.
- **Minimize sensitive data.** Do not log full content bodies, secrets, session tokens or unnecessary personal data. Log identifiers and a safe summary; redact where required.
- **Fail safely.** Decide whether an audit write failure blocks the action. For high-risk actions it should; for low-risk reads it may degrade with an alert. Never fail open silently.
- **Retention and legal hold.** Define the retention period from legal, contractual and operational needs, and support a hold that prevents disposal. Protect personal data and honor deletion requests where the law requires, without destroying the accountability record.
- **Integrity and monitoring.** Alert on gaps, write failures, clock skew and unusual volume. Review denials and break-glass events.
- **Export.** An auditor must be able to export a bounded time range with integrity evidence.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Author self-approves | Approval event has the same actor as the last content author | Enforce approver ≠ author in the transition; re-review affected items |
| Approval survives an edit | Approved revision is not the current one | Bind approval to revision; invalidate on edit |
| Published pointer changes without a publish event | Live content differs from the last audited publish | Publish only through the transition function; reconcile from snapshots |
| Stale edit overwrites | Two revisions share a parent | Optimistic concurrency; show a merge/conflict UI |
| Scheduled item publishes early/late | Time mismatch against the stored instant | Store the instant; test DST; re-check in the worker |
| Duplicate publication | Two publish events for one item/revision | Idempotency key and unique constraint; make notifications idempotent |
| Cancelled schedule runs | Worker publishes an item in `approved` or `cancelled` | Re-read state and revision in the worker; add a regression test |
| Preview indexed or public | Search engine or anonymous user reaches a draft | Authenticate, authorize per item, `noindex`, purge caches, revoke tokens |
| Embargo leak | Content appears in a feed, API, sitemap or email before the date | Filter every output path by publish state and embargo; rotate leaked links |
| Partial release | Some items live, others not, with no record | Record per-item outcome; resume or roll back; communicate |
| Rollback incomplete | Old content mixed with new caches or indexes | Restore pointers, purge CDN/search, verify public URLs |
| Audit gap | Missing events around a sensitive change | Restore from a trusted store; investigate access; do not fabricate history |
| Tamperable audit | A content admin can edit the log | Move to append-only storage with separate access; verify integrity |
| Stale role | A removed editor still publishes | Invalidate sessions/cache on role change or state the maximum staleness |
| Blocked takedown | Legal removal waits for editorial approval | Emergency retract path with reason, audit and later review |
| Broken dependency | A page references an unpublished asset | Validate references at publish; publish dependencies together |

## Reporting blocked work

When a role, time zone, legal requirement, audit source or platform behavior cannot be verified, say so explicitly:

- what was inspected and what was assumed;
- which transitions or guarantees are unverified;
- what evidence or access would be needed;
- what safer fallback was used in the meantime.

Never claim that a workflow was tested, a release was rolled back or an audit was reviewed unless the evidence exists.
