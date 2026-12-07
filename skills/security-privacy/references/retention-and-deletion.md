# Retention and deletion

## When to load this reference

Load when defining a per-copy retention schedule, designing a deletion or anonymization path, or handling backups, derived data and processor deletion. It assumes a data map exists; if not, build [the data map](data-map.md) first.

## Schedule format

Retention is per data class **and** per copy. One global "we keep data for X years" statement is not a schedule.

| Column | Content |
|---|---|
| Data class | Profile, upload, payment record, support ticket, audit event, log, trace, analytics event, backup |
| Copy | Authoritative store, replica, cache, index, warehouse, event stream, backup, processor |
| Clock trigger | Creation, last activity, account closure, contract end, request completion, backup rotation |
| Maximum | The longest the copy may exist |
| Minimum or hold | Legal, tax, fraud, security or litigation duty that prevents earlier deletion; labeled as counsel input |
| Enforcing mechanism | Partition drop, TTL, scheduled job, lifecycle rule, vendor setting, manual runbook |
| Owner | Team accountable for enforcement and exceptions |
| Evidence | Job name, metric, report or test that proves enforcement |

Separate **product retention** (the feature needs it) from **operational retention** (debugging, fraud, security). Both need a purpose, an owner and an expiry. "Analytics might want it later" is not a purpose.

## Clock triggers

| Trigger | Common mistake |
|---|---|
| Account creation | Measuring from the wrong timezone or import date |
| Last activity | A background sync counts as activity and resets the clock forever |
| Account closure | The clock starts only after a long grace period that nobody documented |
| Request completion | Retaining the request payload in logs and support tools |
| Contract or subscription end | Deleting before a legal or billing hold expires |
| Backup rotation | Assuming the primary-store schedule applies to snapshots |
| Incident closure | Preserving everything indefinitely because evidence might be useful |

Write down the trigger and the grace period. If two teams disagree, the shorter lawful period wins until counsel resolves it.

## Delete, soft-delete or anonymize

| Option | Use when | Conditions |
|---|---|---|
| Hard delete | No recovery obligation and no legal hold | Cascades and copies verified; receipt written |
| Soft delete | A bounded recovery or moderation window is required | Hidden from normal access, excluded from analytics, hard-deleted by an owner-owned job |
| Anonymize | The record must remain for history, fraud or aggregate reporting | Irreversible for the subject; quasi-identifiers removed; re-identification assessed |
| Pseudonymize | Linkage is still needed under controlled keys | Key held separately, access limited, rotation and re-link risk documented |
| Retain under hold | Legal or investigation duty | Scope, approver, review date and release procedure recorded |

A `deleted_at` flag alone is not deletion. If an admin screen, query, export or backup can still read the row, state that plainly.

## Deletion sequence

1. **Authenticate and authorize.** Verify the requester through the account-recovery path, not an email reply. Confirm they may act for the account or tenant.
2. **Resolve scope.** Translate the subject into every key used by every copy: user ID, tenant, email hash, object prefix, vendor external ID. Unknown identifiers are a gap.
3. **Check holds and exceptions.** Apply legal, fraud or security holds from the recorded register; do not let an operator invent one.
4. **Delete or anonymize the authoritative store.** Use scoped predicates, transaction boundaries and foreign-key handling. Record counts, not values.
5. **Fan out to derived stores.** Caches, search and vector indexes, warehouse rows, feature stores, recommendations, aggregates and exported files.
6. **Propagate to processors.** Call the documented deletion API, record the vendor reference, and set a follow-up for asynchronous completion.
7. **Handle backups under policy.** Either re-delete after restore or document the bounded exception. Expiry in the primary store does not delete snapshots.
8. **Invalidate sessions, links and exports.** A deletion that leaves a valid download link or session has not removed access.
9. **Write a value-free receipt.** Subject reference (not personal data), scope, copies attempted, copies confirmed, failures, timestamp and operator or job.
10. **Notify and close.** Tell the requester through the verified channel; keep the receipt for the audit period.

## Copy fan-out matrix

| Copy | Typical mechanism | Verification |
|---|---|---|
| Primary database | Scoped delete or anonymizing update | Query by subject key returns no row or a non-identifying row |
| Read replica | Replication of primary delete | Query the replica after replication lag |
| Cache | Key delete and namespace invalidation | Read the key; confirm miss and no stale serialized object |
| Search index | Document delete by subject filter | Search by name, email and identifier |
| Vector store | Delete embeddings and metadata | Similarity query does not return the subject's content |
| Object storage | Delete object and versions; remove thumbnails and derivatives | List prefix and versions; check CDN cache |
| Warehouse | Partition or predicate delete; rebuild aggregates | Query the table and downstream marts |
| Event stream | Retention expiry; tombstone or compaction where supported | Consume or query within retention; do not claim immediate removal |
| Logs and traces | Short retention; emitter redaction; targeted purge | Search the canary and identifiers across the retention window |
| Backups | Rotation, restore replay or documented exception | Restore to an isolated environment and test |
| Processor | Vendor API plus contract | Vendor confirmation or console evidence; follow up on async jobs |
| Exports and reports | Expire links; delete generated files | Attempt the old link; list the output bucket |

## Backups and restore semantics

- Know the backup cadence, retention and restore procedure before promising deletion.
- A restore reintroduces deleted subjects. Define whether the application replays deletions after restore, or whether the backup is an accepted exception with a time bound.
- Test the restore into an isolated environment with a synthetic subject and confirm the documented behavior.
- Do not restore production personal data into a lower environment to "check". Use synthetic or de-identified data.
- Document the exception in the retention schedule and in the deletion receipt, not only in a chat.

## Derived data and aggregates

- Recompute aggregates after deletion where the subject contributed; deleting a source row does not change a stored count, model feature or recommendation.
- Machine-learning features and training sets are copies. Record whether retraining, feature deletion or model withdrawal is required, and who decides.
- Small-cell suppression and aggregation thresholds are release controls, not deletion substitutes.
- Deleting a parent row can orphan child rows through `ON DELETE SET NULL`; inspect the schema rather than assuming cascades.

## Verification and evidence

| Check | Pass condition |
|---|---|
| Seed and delete | Synthetic subject exists in every mapped store, then no longer exists or is non-identifying |
| Denied request | Unauthorized request rejected, no data returned, attempt logged without personal data |
| Partial failure | Processor unavailable produces retry, alert and incomplete status, not success |
| Idempotency | Running deletion twice is safe and the second run reports already-complete |
| Retention job | A record past its window is gone or anonymized by the documented mechanism |
| Restore | Documented replay or exception is observed, not assumed |
| Receipt | Contains scope, results and gaps but no personal data |

## Sources

- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10 — PT-2, PT-4, SI-12 and AU-11 controls. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- NIST, *SP 800-188*, 2023-09-14 — de-identification and release governance. https://csrc.nist.gov/pubs/sp/800/188/final — accessed 2026-12-07.
- NIST, *NISTIR 8053*, October 2015 — de-identification limits and re-identification risk. https://csrc.nist.gov/pubs/ir/8053/final — accessed 2026-12-07.
- OWASP, *Top 10 Privacy Risks v2.0*, 2021 — insufficient deletion of user data. https://owasp.org/www-project-top-10-privacy-risks/ — accessed 2026-12-07.
- UK ICO, *Right to erasure guidance*, living page. https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-erasure/ — accessed 2026-12-07.
- EU, *Regulation (EU) 2016/679*, applicable from 2018-05-25 — erasure and storage-limitation provisions. https://eur-lex.europa.eu/eli/reg/2016/679/oj — interpretation belongs to counsel.
