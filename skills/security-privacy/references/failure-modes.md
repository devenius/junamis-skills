# Privacy failure modes

## When to load this reference

Load when a deletion, retention, export, consent or processor path has failed, is disputed, or must be changed under time pressure. Use it to diagnose the actual copy that survived, choose a safe recovery, and decide what to report as unverified rather than claiming success.

## Diagnostic table

| Failure | Tell-tale evidence | Likely cause | Recovery |
|---|---|---|---|
| Deletion only in primary table | Replica, cache or search still returns the record | Copy list incomplete; fan-out hard-coded to one store | Freeze the claim, enumerate copies from the data map, backfill, verify each store |
| Soft delete treated as deletion | Admin query or export includes the row | `deleted_at` used as the only mechanism | Bound the window, add hard delete or anonymization, restrict admin access, test |
| Logs as a shadow database | Email, body or token in log search | Body/header capture enabled, denylist missed a field | Redact at emitter, purge affected indices, shorten retention, re-test |
| Analytics auto-capture | URLs with identifiers, form values, replay frames | SDK defaults and automatic capture never reviewed | Disable capture, gate by consent, re-capture a synthetic session, document |
| Backup restore resurrects data | Restored environment has closed accounts | No post-restore replay; backup expiry misunderstood | Add replay, restrict restore access, document the exception and its bound |
| Processor black box | Vendor has no API or the integration is untested | Contract reviewed without engineering verification | Escalate, record as unverified copy, require a tested deletion path |
| Re-identification | "Anonymous" dataset links back to people | Public hash, small cells, quasi-identifier combination | Withdraw release, use keyed hashing or aggregation, suppress small cells |
| Export to unverified address | Archive emailed after an email-only request | Export flow trusts the contact field | Re-authenticate, verify destination, expire links, audit and notify |
| Consent not enforced | Preference off but downstream job still runs | Check exists only in the UI or at collection | Enforce at point of use, propagate withdrawal, assert in tests |
| Over-retention | Years-old records with no owner | Convenience or fear of deleting | Require purpose, owner and expiry; schedule review; delete at boundary |
| Unsafe test data | Production records in staging or a prompt | Snapshot copied for realism | Stop, delete, replace with synthetic data, record the exposure |
| Legal overreach | Response declares processing lawful or retention mandated | Engineering answered a legal question | Withdraw the conclusion, present facts, refer to counsel |

## Destructive operation protocol

A deletion request is not permission to run an unscoped statement against production. Before any destructive data operation:

1. Name the exact environment, table, object prefix and predicate, and the expected row count.
2. Run a read-only count and sample identifiers (not full records) to confirm scope.
3. Confirm whether a legal, fraud or security hold applies.
4. Prefer an idempotent job with a dry-run mode and a per-store progress record.
5. Take a targeted export or snapshot only if policy permits; otherwise record why not and what evidence is preserved.
6. Obtain explicit confirmation from the owner for that exact action in this session.
7. Execute with batching, logging of counts, and the ability to stop.
8. Verify each store and write the receipt; do not report completion for stores not checked.
9. If the scope is ambiguous, stop and ask. An over-broad delete is an incident, not a cleanup.

Never run `DELETE FROM users;`, a migration that drops a column with no backup, or a "quick script" against production because a request is urgent. Urgency is a reason for a smaller, reversible step.

## Partial failure handling

- Treat deletion as a workflow with states: pending, authorized, in progress, partially complete, complete, failed.
- A processor timeout is not success. Record the vendor request ID and schedule a poll or retry with a bound.
- Retries must be idempotent; a second run must not double-delete unrelated rows or overwrite the receipt.
- Alert on jobs that remain incomplete beyond the stated window.
- Report the incomplete state to the requester and the owner, with the next action and date.
- Store failure details without personal data: store name, error class, attempt count.

## Legal and boundary handling

- State what the system does and what evidence exists. Do not state that a retention period is lawful, that a transfer mechanism is valid, or that a breach is notifiable.
- Record counsel's input as an input with a date and version; do not paraphrase it into an engineering guarantee.
- If a jurisdiction is unknown, present the engineering options and the questions that determine the choice.
- If a legal hold is asserted, stop deletion for the scoped data, record who asserted it and the review date, and continue with unaffected data.

## Incident support

Privacy contributes facts, not the incident decision:

- Data categories and approximate volume, derived from the map and queries rather than guesses.
- Identifiers involved and whether they are direct, linkable or pseudonymous.
- Copies and processors that received the data, with regions.
- Containment already applied and whether evidence was preserved.
- Retention and deletion status for the affected data during the investigation.
- Open questions for counsel and the incident owner.

Do not delete logs, receipts or exports that are needed to determine scope or misuse. Preserve non-secret evidence and restrict access to it.

## Sources

- OWASP, *Top 10 Privacy Risks v2.0*, 2021 — insufficient deletion, breach response and operator leakage. https://owasp.org/www-project-top-10-privacy-risks/ — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10 — AU, PT and IR control families. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- NIST, *SP 800-122*, April 2010 — PII confidentiality and incident considerations. https://csrc.nist.gov/pubs/sp/800/122/final — accessed 2026-12-07.
- NIST, *NISTIR 8053*, October 2015 — re-identification risk. https://csrc.nist.gov/pubs/ir/8053/final — accessed 2026-12-07.
- UK ICO, *Personal data breaches guidance*, living page. https://ico.org.uk/for-organisations/report-a-breach/personal-data-breach/ — accessed 2026-12-07.
- EU, *Regulation (EU) 2016/679*, applicable from 2018-05-25 — erasure and breach provisions; interpretation belongs to counsel. https://eur-lex.europa.eu/eli/reg/2016/679/oj
