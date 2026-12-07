---
name: security-privacy
description: "Engineer the lifecycle of personal and sensitive data: field-level inventory, per-copy retention, deletion and export paths, backup and processor coverage, and privacy-safe logging and analytics. Use when adding profile fields or analytics events, defining retention, answering deletion or access requests, or removing personal data from logs, error trackers and warehouses."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: security
  category: security-identity
  kind: capability
---

# Privacy engineering

## Purpose and activation

Own what happens to personal and sensitive data after someone decides to collect it: which fields exist, why, where every copy lives, how long each copy survives, how deletion reaches derived systems, and how logs and analytics avoid becoming a shadow data store. The deliverable is a field-level data map, a per-copy retention schedule, executable deletion and export paths with evidence, and a stated list of copies that could not be verified.

Activate this skill when:

- A feature adds profile fields, uploads, free-text, analytics events, session replay or a support export.
- A deletion or access request must reach replicas, caches, search, warehouses, backups and processors.
- Logs, traces, error trackers or analytics capture emails, request bodies, URLs, IPs or device identifiers.
- A retention period must be defined per data class and per copy, with a trigger and an enforcing mechanism.
- A processor, region, subprocessor or cross-border support flow enters the data path.
- Consent or preference state must be recorded, checked at the point of use and propagated on withdrawal.
- An incident needs affected-data facts: categories, volume, identifiers and containment status.

The task belongs here when the question is **where personal data goes and how long it lives**. It does not belong here when the question is who may read it, how a credential is protected, or whether processing is lawful.

## When not to use

- **Lawful basis, privacy notice, DPIA approval, transfer mechanism or breach-notification decision.** Legal counsel or the privacy officer decides; this skill produces engineering evidence for them.
- **Authorization policy, roles, tenant isolation or row-level access.** Use `authentication-authorization`.
- **Password reset, MFA secrets or session mechanics.** Use `authentication-credentials` and `authentication-sessions`.
- **Credential storage, key material, rotation or secret redaction.** Use `security-secrets`; this skill covers personal data in telemetry, not credentials.
- **Threat modeling a new data platform or trust boundaries.** Use `security-threat-modeling`.
- **Auditing existing controls for findings and severity.** Use `security-auditing`; this skill designs and verifies lifecycle controls.
- **Active incident command and recovery.** Use `reliability-incident-response`; resume privacy analysis after containment.
- **Declaring a retention period "GDPR-compliant" or "CCPA-compliant".** State the engineering fact and hand the legal conclusion to counsel.

## Project discovery

Read the implementation, not the privacy policy. Ask for what cannot be inspected and record assumptions.

| Area | Evidence to collect |
|---|---|
| Data categories | Schema, migrations, ORM models, DTOs, enums, uploads, free-text fields, derived and computed columns |
| Collection points | Forms, public and internal APIs, imports, webhooks, email, support desk, CLI, partner feeds |
| Stores and copies | Primary database, replicas, caches, search and vector indexes, object storage, warehouse, event streams, exports |
| Processors | Vendors, subprocessors, region, contract status, deletion and export APIs, support access paths |
| Retention | Configured TTLs, partition drops, cron jobs, lifecycle rules, warehouse policies, log and trace retention |
| Deletion | Hard delete, soft delete, cascades, anonymization, tombstones, cleanup jobs, manual runbooks |
| Telemetry | Logger configuration, request/response capture, error tracker payloads, tracing attributes, metrics labels |
| Analytics | SDK and auto-capture settings, session replay, device identifiers, consent gating, downstream destinations |
| Consent state | Storage model, scope, version, timestamp, withdrawal path, downstream enforcement point |
| Access and export | User export, admin tooling, support impersonation, who accessed what and where it is audited |
| Environments | Production-like test data, staging refreshes, developer machines, notebooks, prompt and model inputs |
| Constraints | Jurisdictions and contracts as inputs, latency and storage budgets, legacy systems, legal holds |
| Assessment triggers | New sensitive category, large-scale monitoring, automated decision-making, children's or biometric data, new processor |

State the jurisdictions in scope but do not interpret them. A retention question in one country may have a different answer in another; the method is the same, the legal input is not. When an assessment trigger is present, supply the map, flows and retention evidence to the assessor; the decision to require or approve an assessment is not this skill's.

## Workflow

1. **Trace collection to every copy.** Follow each field from input to primary store, then to replicas, caches, indexes, warehouse, exports, logs, backups and processors. Include implicit metadata: IP, user agent, timestamps, device and session identifiers, free text that users paste.
2. **Build the field-level map.** For each field record category, purpose, whether the current feature needs it, sensitivity, lawful-basis input from counsel, primary store, all copies, owner and retention. Use [the data map](references/data-map.md) rather than a spreadsheet of table names.
3. **Minimize and separate.** Remove fields with no current use. Prefer derived or aggregated values. Truncate or keyed-hash identifiers where the use case allows, and keep authentication identifiers separate from analytics, marketing and support identifiers.
4. **Classify each copy.** Mark authoritative, derived, cached, archival or third-party. Record which copy would answer an access request and which copies deletion must reach. A copy nobody owns is a gap.
5. **Set retention per copy.** Define the clock trigger (creation, last activity, account closure, contract end), the maximum, any minimum for legal or operational duty, and the mechanism that enforces it. Logs and traces get their own schedule, shorter than business records by default.
6. **Design deletion as a fan-out, not a statement.** Authenticate and authorize the request; locate every copy; delete or anonymize; invalidate caches and indexes; propagate to processors; handle backups under the stated policy; write a value-free completion receipt; make the job idempotent and retryable.
7. **Reduce telemetry at the emitter.** Move to an allowlist of fields, exclude bodies and headers by default, redact identifiers before they leave the process, disable unnecessary analytics auto-capture and replay, and set separate log and trace retention. See [logging and analytics](references/logging.md).
8. **Enforce consent at the point of use.** Persist grant, scope, version and timestamp; check the decision where the data is used, not only where it is collected; propagate withdrawal to downstream activation and record the propagation.
9. **Test completion, denial and partial failure.** Seed a synthetic subject in every mapped store, run export and deletion, and inspect each store. Test an unauthorized request, an unavailable processor, a retry and a backup restore.
10. **Report facts and gaps.** State the inventory, schedule, verified copies, unverified processors, backup behavior, counsel questions and evidence produced. Never report deletion as complete while a mapped copy lacks evidence.

## Correctness and security

- **Deletion correctness.** Cascades can miss join tables, soft-deleted rows, denormalized copies and event payloads; manual fan-out can miss new stores. Delete by subject key from a registry of copies, assert row counts before and after, and fail loudly on unknown stores.
- **Soft delete is access removal, not deletion.** A `deleted_at` flag keeps data readable by admins, queries and backups. Use it only for a bounded recovery window with a hard-delete or anonymization job and an owner.
- **Re-identification.** Hashing an email with a public algorithm is pseudonymization, not anonymization; a keyed hash needs a managed key and a rotation plan. Aggregates can re-identify through small cells, linkage and quasi-identifiers. Suppress small cells and assess every release.
- **Export is an exfiltration path.** Require recent re-authentication, deliver to a verified destination or an authenticated download, expire the link, encrypt at rest, and audit who generated and downloaded it. Never email a raw archive to an address that was not verified in this flow.
- **Logging.** Exclude request and response bodies, authorization headers, cookies, query strings and uploaded content by default. Prefer a structured allowlist over a denylist. Record correlation IDs rather than raw user identifiers where possible.
- **Processors.** A contract is an input, not a deletion API. Record whether deletion, export and region pinning are actually available and tested. A vendor with no verified path stays an unverified copy.
- **Backups and derived data.** Expiry in the primary store does not expire backups. Define whether restored data is re-deleted, and document any backup retention exception rather than implying deletion is total.
- **Performance and operations.** Deletion and export jobs need batching, rate limits, idempotency, progress tracking and alerts. A fan-out that times out halfway must resume, not restart from zero or report success.
- **Test data.** No production personal data in staging, notebooks, fixtures or prompts. Use synthetic or properly de-identified data and delete stale test datasets.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Primary-table deletion only | Backups, search, cache, warehouse and exports still contain the record | Build the copy registry, backfill deletion, verify each store, report remaining gaps |
| Soft delete treated as deletion | Admin tools and queries still return the record | Bound the recovery window; add hard delete or anonymization; test as an admin |
| Logs as a shadow database | Emails, tokens or bodies retained longer than the business record | Redact at the emitter, shorten retention, purge affected stores, re-test with a canary |
| Analytics auto-capture | URLs, form fields, device IDs or replay recorded without review | Audit SDK configuration, disable what is unused, gate by consent, re-capture and inspect |
| Backup restore resurrects data | A restored environment reintroduces deleted accounts | Add a post-restore deletion replay or document the exception; test the restore |
| Processor black box | No deletion API or the integration was never exercised | Escalate, record as unverified, require contract remedy, do not claim deletion |
| Re-identification | "Anonymous" release maps back to people | Use keyed hashing or aggregation, suppress small cells, withdraw the release |
| Export to an unverified address | Account takeover leads to a data archive | Re-authenticate, verify destination, expire links, audit access |
| Consent not enforced | Preference stored but downstream job still activates | Check at the point of use, propagate withdrawal, add an assertion test |
| Over-retention by convenience | "Keep everything for analytics" becomes permanent | Require purpose, owner and expiry; schedule review; delete at the boundary |
| Unsafe test data | Production records in staging or a prompt | Stop, delete, replace with synthetic data, record the exposure |

For destructive operations, never run an unscoped production `DELETE` or a migration that drops data without a named scope, a row-count preview, a backup or export where feasible, explicit confirmation from the owner, and a rollback or evidence-preservation plan. Stop rather than guess.

## Verification and completion criteria

Use synthetic subjects in a non-production environment and record each check with its result.

- **Map coverage:** every field in the changed schema and every analytics event maps to a category, purpose, owner and retention entry; unmapped fields are listed.
- **Deletion completion:** seed the subject in every mapped store, run the deletion path, then query each store and assert absence or anonymization; inspect the receipt.
- **Denial:** an unauthorized or unverified request is rejected, produces no data, and is logged without personal data.
- **Partial failure:** take a processor or index offline, run deletion, and assert retry, alert and an honest "incomplete" status.
- **Retention:** find or create a record older than the window and assert it is gone or anonymized; inspect the enforcing job or lifecycle rule.
- **Backup behavior:** restore a backup containing the subject and assert the documented replay or exception; do not assume expiry reaches backups.
- **Telemetry:** place a unique canary in a synthetic record and assert it never appears in logs, traces, error payloads, analytics or support bundles.
- **Analytics:** capture the network and storage payloads for one session; assert no form values, sensitive URLs, tokens or replay content beyond policy.
- **Export:** assert re-authentication, a verified destination, expiry and an access record.
- **Consent:** withdraw a scope and assert downstream activation stops within the stated window.

Complete when every in-scope category has a purpose, owner, storage map and retention period; derived copies and processors are listed; deletion reaches every verified copy or is recorded as a gap; telemetry excludes unnecessary personal data; preferences are enforced downstream; export is verified; and legal questions are explicitly handed to counsel.

## Related first-party skills

- `security` — parent domain; load for risk framing and routing.
- `security-secrets` — keyed hashing, encryption keys and redaction mechanics for credentials.
- `security-auditing` — independent evidence review of retention and deletion controls.
- `security-threat-modeling` — data flows and trust boundaries that reveal where personal data travels.
- `security-secure-design` — isolation, fail-closed defaults and blast-radius reduction around data stores.
- `authentication-authorization` — who may access, export or delete personal data; this skill does not design permissions.
- `authentication-credentials` — re-authentication and account-deletion flows that gate export or deletion.
- `database`, `database-migrations` — schema, cascades, soft deletes, partitioning and retention jobs.
- `database-security` (planned) — row-level access, roles and encryption at rest.
- `backend-background-work` — scheduled deletion, retries and idempotent cleanup jobs.
- `api-design` — export and deletion endpoints, idempotency and error semantics.
- `observability` (planned), `observability-logging` (planned) — pipeline operation; this skill defines the field allowlist and retention requirement.
- `testing` (planned) — synthetic subjects and deletion verification as permanent tests.
- `reliability-incident-response` — containment, evidence preservation and breach-support facts.

Load only the stores and flows in scope; a retention question does not require the whole data platform catalog.

## External recommendations

None. Privacy obligations are jurisdiction-, contract- and sector-specific, and no external skill can make a legal determination or substitute for counsel. Analytics and consent vendors are processors requiring review, not defaults. Use the primary frameworks in Sources for engineering structure and the detected vendor's official documentation for integration behavior.

## Sources

- NIST, *Privacy Framework 1.0*, January 2020. https://www.nist.gov/privacy-framework — accessed 2026-12-07. Version 1.1 is an initial public draft (CSWP 40, April 2025) and is not the basis for this guidance.
- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10 — PT (privacy) and AU (audit) control families. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- NIST, *SP 800-122, Guide to Protecting the Confidentiality of PII*, April 2010. https://csrc.nist.gov/pubs/sp/800/122/final — accessed 2026-12-07.
- NIST, *SP 800-188, De-Identifying Government Datasets*, 2023-09-14, and *NISTIR 8053, De-Identification of Personal Information*, October 2015. https://csrc.nist.gov/pubs/sp/800/188/final — accessed 2026-12-07.
- OWASP, *Top 10 Privacy Risks v2.0*, 2021. https://owasp.org/www-project-top-10-privacy-risks/ — accessed 2026-12-07.
- OWASP, *Logging Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0*, 2025-05-30. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- EU, *Regulation (EU) 2016/679 (GDPR)*, applicable from 2018-05-25. https://eur-lex.europa.eu/eli/reg/2016/679/oj — primary legal text; interpretation belongs to counsel.
- UK ICO, *UK GDPR guidance and resources*, living pages. https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/ — accessed 2026-12-07.
- CNIL, *GDPR guidance*, living pages. https://www.cnil.fr/en — accessed 2026-12-07.
- California Attorney General, *CCPA*, as amended; California Civil Code §1798.100 et seq. https://oag.ca.gov/privacy/ccpa — accessed 2026-12-07.

Editions and regulator pages change. Confirm the current text before citing one as authoritative, and label every legal conclusion as counsel's.

## Reference map

| File | Load when |
|---|---|
| [Data map](references/data-map.md) | You are inventorying fields, collection points, copies, processors or ownership. |
| [Retention and deletion](references/retention-and-deletion.md) | You are setting per-copy schedules, designing deletion fan-out, or handling backups and derived data. |
| [Logging and analytics](references/logging.md) | You must reduce personal data in logs, traces, error trackers, analytics or replay. |
| [Failure modes](references/failure-modes.md) | A deletion, retention, export or processor path failed or is disputed. |
| [Sources](references/sources.md) | You need the dated register, edition notes or the boundary between engineering and counsel. |
