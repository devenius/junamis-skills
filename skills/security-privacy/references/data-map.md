# Personal data map

## When to load this reference

Load when you are building or reviewing the inventory: which personal data exists, where it is collected, every copy it reaches, which processor touches it and who owns it. Load it before setting retention or writing a deletion path, because both depend on a copy list that is complete enough to test.

## Inventory columns

Use one row per field or tightly coupled field group. A table name alone hides free-text, JSON blobs and uploads.

| Column | What to record | Failure if omitted |
|---|---|---|
| Field or event | Column, JSON path, event name or file field | The map looks complete while a blob holds the real data |
| Category | Identifier, contact, financial, health, biometric, location, content, metadata, inferred | Sensitivity and retention are guessed |
| Purpose | The current feature or obligation that needs it | "Just in case" fields survive |
| Necessity | Required, optional, derived, unused | Minimization never happens |
| Sensitivity | Low, personal, sensitive, regulated input | Controls are proportionate to the wrong data |
| Basis input | What counsel or the privacy record states; mark unknown | Engineering silently becomes legal decision-maker |
| Primary store | Database, table, bucket, index or vendor | Ownership is ambiguous |
| Copies | Replica, cache, search, warehouse, logs, backup, export | Deletion misses a store |
| Processor | Vendor and subprocessor, region, contract reference | Cross-border and deletion duties are missed |
| Retention | Schedule identifier and enforcing mechanism | Data lives forever by default |
| Owner | Team or role accountable for the field and its copies | Nobody fixes drift |

Keep the map versioned and reviewed. A map in a wiki that nobody updates after a migration is worse than no map, because it creates false confidence.

## Collection-point sweep

Walk each source and record what it actually captures, including automatic metadata.

- **Forms and UI.** Hidden fields, free-text, file uploads, autosave drafts, client-side validation caches, browser autofill.
- **APIs and webhooks.** Request bodies, query parameters, path identifiers, headers, partner payloads, retries and dead-letter queues.
- **Imports and admin tools.** CSV imports, bulk updates, support edits, internal notes, impersonation sessions.
- **Email and support.** Ticket bodies, attachments, forwarding, vendor-side retention, agent notes, satisfaction surveys.
- **Logs and errors.** Access logs, application logs, proxy logs, trace attributes, exception payloads, breadcrumbs, screenshots.
- **Analytics and replay.** Page URLs, referrers, form-field capture, device and advertising identifiers, session replay, heatmaps, experiment assignment.
- **Derived systems.** Search indexes, vector embeddings, recommendations, fraud scores, aggregates, machine-learning features and training sets.
- **Backups and archives.** Database snapshots, object-storage versions, cold storage, legal holds, exports taken for migrations.
- **Developer and test systems.** Staging refreshes, notebooks, prompt and model inputs, local fixtures, CI artifacts.

If a field is collected by a third-party SDK, the vendor's default matters. Read the effective configuration and capture one real payload rather than trusting a dashboard label.

## Copy classes

Classify every copy so deletion and retention decisions are explicit.

| Class | Examples | Authority | Deletion question |
|---|---|---|---|
| Authoritative | Primary relational store, system of record | Answers access and correction requests | Hard delete, anonymize or legal hold? |
| Derived | Search index, cache, warehouse mart, feature store | Rebuildable, but may outlive source | Can it be rebuilt without the subject, and how fast? |
| Event | Queue, stream, audit log, webhook delivery log | Immutable by design | Is payload personal data, and what is the retention? |
| Artifact | Backup, export, snapshot, support bundle | Point-in-time copy | Is there a restore replay or a documented exception? |
| Processor | Vendor CRM, email, analytics, support desk | Contract-dependent | Is there a tested deletion and export API? |
| Ephemeral | CDN logs, traces, temporary files, crash dumps | Short-lived but often forgotten | Does the TTL actually run, and who verifies it? |

Mark the copy that answers an access request. If more than one could, state which is canonical and how the others are reconciled.

## Processor register

| Field | Why |
|---|---|
| Legal and product name | Contract and notice must match the real entity |
| Service and data categories | Determines sensitivity and deletion scope |
| Data direction | Inbound, outbound or bidirectional |
| Region and subprocessors | Transfer and support-access questions |
| Retention and deletion API | Whether deletion can be executed and verified |
| Export and access API | Whether subject requests can be fulfilled |
| Security contact and escalation | Who responds during an incident |
| Contract and review date | Input for counsel, not a legal conclusion |

A processor with no deletion mechanism is still a copy. Record it as unverified and escalate; do not assume the vendor deletes on a schedule.

## Ownership and review

- Name one accountable owner per category and per copy. Shared ownership means no ownership.
- Review on schema change, new analytics event, new vendor or region, product launch, acquisition and major migration.
- Diff the map against migrations and analytics calls at each review; new fields appear without a privacy ticket.
- Keep the evidence: the reviewed map version, the reviewer, the date and the open gaps.

## Quality checks

1. Every column, JSON key, upload and event in the changed scope has a row or an explicit exclusion reason.
2. Every row names at least one copy and one owner.
3. Every processor appears with a region and a deletion mechanism status.
4. Every retention entry names a trigger, a maximum and an enforcing mechanism.
5. Every "anonymous" or "aggregated" dataset states its re-identification assumptions.
6. Every backup and export path is either covered by deletion or listed as an exception.
7. Test and development copies are mapped separately from production.
8. The map is dated and versioned, and the current code matches it.

## Sources

- NIST, *Privacy Framework 1.0*, January 2020 — data inventory and data-processing ecosystem outcomes. https://www.nist.gov/privacy-framework — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10 — PT and AU control families. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- NIST, *SP 800-122*, April 2010 — PII confidentiality and identification. https://csrc.nist.gov/pubs/sp/800/122/final — accessed 2026-12-07.
- OWASP, *Top 10 Privacy Risks v2.0*, 2021 — operator-sided leakage and non-transparent collection. https://owasp.org/www-project-top-10-privacy-risks/ — accessed 2026-12-07.
- UK ICO, *UK GDPR guidance and resources*, living pages — controller, processor and records concepts. https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/ — accessed 2026-12-07.
