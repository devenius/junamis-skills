# Suppression and bounces

## When to load this reference

Load when defining suppression precedence, classifying bounces, processing complaints, handling resubscription, or reconciling a provider's suppression list with the application's own. It assumes event authenticity is handled by `email-delivery`.

## One source of truth

Choose the authority explicitly:

| Model | Strength | Risk |
|---|---|---|
| Application database is authoritative, provider mirrors it | Full control, tenant-aware, auditable | Provider-side suppression can drift |
| Provider is authoritative, application reads it | Provider rules applied automatically | Export, tenant separation and latency may be limited |
| Both accepted, reconciled | Resilient | Conflicts need a written precedence rule |

Whichever model is chosen, every send checks it. A second list that is updated "most of the time" is a data quality incident waiting to happen.

## Suppression record

| Field | Why |
|---|---|
| Canonical address or recipient id | Stable matching |
| Tenant and stream scope | Prevent over- or under-suppression |
| Reason | Hard bounce, complaint, unsubscribe, manual, legal |
| Source | Provider event, preference center, import, support |
| Timestamp | Audit and retention |
| Evidence reference | Event id or request id, not the full message |
| Expiry, if any | Some suppressions are time-bound by policy |
| Who may remove | Named role, not "anyone with database access" |

## Precedence

When rules conflict, apply the most restrictive applicable rule until an authorized owner resolves it:

1. Legal or regulatory block.
2. Complaint.
3. Hard bounce.
4. Recipient unsubscribe or preference.
5. Provider suppression.
6. Manual block.
7. Marketing consent state.

A security or transactional message may have a different scope from marketing, but that exception must be written and reviewed, not assumed.

## Bounce classification

| Class | Typical signal | Retry | Suppress |
|---|---|---|---|
| Hard, unknown recipient | `5.1.1`, `5.1.2`, provider permanent | No | Yes, scoped |
| Hard, domain invalid | `5.1.2`, `5.4.4` | No | Yes, scoped |
| Soft, mailbox full | `4.2.2`, provider deferred | Bounded | After threshold or policy |
| Soft, greylisting | `4.7.x`, temporary | Provider retries | No |
| Block, policy | `5.7.x`, provider "blocked" | No immediate | Review scope |
| Reputation/content | Provider classification | No | Review, possibly pause stream |
| Authentication failure | DMARC/DKIM/SPF result | No | Fix authentication, not the recipient |
| Unknown | Unmapped code or event | No | Park for review |

Do not infer a hard bounce from the word "failed" in a free-text reason. Use the provider's structured classification and the SMTP/enhanced status where present.

## Complaint handling

1. Suppress the applicable stream immediately.
2. Record the campaign or template, recipient cohort and timestamp.
3. Review consent source and content; a complaint is evidence, not noise.
4. Check whether the unsubscribe path was visible and working.
5. Do not re-enable without an explicit, recorded resubscription.
6. Watch the trend per stream, not only the absolute count.

A provider feedback loop is not universal. Discover whether the detected provider forwards complaints, and do not claim coverage you do not have.

## Resubscription

| Situation | Allowed path |
|---|---|
| Marketing unsubscribe | Recipient explicitly opts in again through a verified flow |
| Complaint | Usually no automatic resubscription; require review and explicit consent |
| Hard bounce | Only after the address is verified as deliverable and the cause is understood |
| Provider block | Follow provider policy; do not bypass by changing the address case |
| Tenant move | Re-evaluate scope; a suppression for tenant A does not automatically apply to tenant B |

Record the actor, time, source and scope. An import that silently clears suppression is a defect.

## Address canonicalization

- Lowercase the domain; decide and document local-part handling.
- Do not apply provider-specific transforms such as dot removal unless the system fully controls that provider's behavior.
- Store the original input for display and the canonical form for comparison.
- Convert internationalized domains to A-labels for matching.
- Do not let case or whitespace variants create duplicate sends.

## Propagation

Suppression must reach every path:

- the enqueue check;
- the final pre-submit check for delayed jobs;
- provider-side suppression via API or event;
- the marketing platform, if it sends independently;
- the support tool that re-enables an address;
- the analytics or export that might be used to rebuild a list.

A suppression change should cancel or mark queued jobs that are now ineligible.

## Audit and privacy

- Restrict access to suppression records; they contain personal data.
- Redact addresses in broad logs; use a stable hash for correlation where policy permits.
- Keep evidence long enough to defend a complaint or a regulatory request, then delete per retention.
- Do not export suppression lists to insecure spreadsheets or shared drives.

## Drill

1. Hard-bounce a test address; confirm no retry and scoped suppression.
2. Soft-bounce it; confirm bounded retry and no premature suppression.
3. Inject a complaint; confirm immediate scoped suppression and a review record.
4. Unsubscribe; confirm the queued campaign cancels and the preference survives a list import.
5. Resubscribe through the verified flow; confirm only the intended scope is restored.
6. Repeat across two tenants; confirm no cross-tenant leak.

## Sources

- RFC 5321, *SMTP*, October 2008 — reply codes and enhanced status classes. https://www.rfc-editor.org/rfc/rfc5321.html — accessed 2026-12-08.
- RFC 8058, *One-Click Unsubscribe*, January 2017 — unsubscribe signaling and opaque identifiers. https://www.rfc-editor.org/rfc/rfc8058.html — accessed 2026-12-08.
- RFC 9989, *DMARC*, May 2026 — authentication failure is not a recipient bounce. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- Twilio SendGrid, *Event Webhook Reference*, modified 2026-11-05 — bounce versus blocked, deferred, dropped, spam report and unsubscribe events. https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event — accessed 2026-12-08.
- Postmark, *Webhooks overview*, living page — bounce and complaint event handling and duplicate guidance. https://postmarkapp.com/developer/webhooks/webhooks-overview — accessed 2026-12-08.
- Mailgun, *Tracking Unsubscribes*, living page — provider-side unsubscribe and suppression example. https://documentation.mailgun.com/docs/mailgun/user-manual/tracking-messages/ — accessed 2026-12-08.
- OWASP, *Email Validation and Verification Cheat Sheet*, living page — canonicalization and address comparison. https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html — accessed 2026-12-08.
