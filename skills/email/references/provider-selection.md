# Provider selection

## When to load this reference

Load when comparing email providers, deciding between a provider API, an SMTP relay and a marketing platform, splitting streams across accounts, or planning a provider migration. It supplies the decision method; it does not contain current prices, quotas or deliverability guarantees.

## Separate the demand before comparing vendors

| Stream | Typical trigger | Latency need | Consent model | Reputation exposure |
|---|---|---|---|---|
| Security and account | Reset, verification, MFA, password change | Seconds | Service necessity; still honor suppression where lawful | Highest; a delay blocks access |
| Transactional | Receipt, invoice, booking, shipment | Seconds to minutes | Service relationship | High; tied to a user action |
| Notifications | Comment, mention, digest, alert | Minutes | User preference | Medium; volume can spike |
| Lifecycle | Onboarding, trial expiry, win-back | Hours | Opt-in or lawful basis | Medium; marketing-like content |
| Marketing | Campaign, newsletter, promotion | Hours, scheduled | Opt-in, unsubscribe, frequency rules | High volume; complaint-sensitive |
| Internal/operational | Deploy notice, report, admin alert | Minutes | Employment/operational policy | Internal only |

If two streams have different consent or latency, assume they need different sending identities even when one provider serves both.

## Delivery path options

| Option | Fits | Costs and risks |
|---|---|---|
| Provider HTTP API | Application sends; structured JSON; per-message idempotency and tags | Vendor SDK and API version coupling; event model differs by provider |
| Provider SMTP relay | Legacy application, language without a good client, interoperability testing | Weaker structured errors, credential exposure, harder per-message metadata |
| Direct-to-MX SMTP | You operate the MTA and IP reputation | Deliverability, abuse handling, TLS, DNS and compliance become your job; rarely justified |
| Marketing platform | Campaign building, lists, segmentation, scheduling, creative review | Template and contact data live in the platform; transactional latency and API limits may not fit |
| Cloud platform primitive | Existing cloud account, IAM, regional residency | Feature depth and event model vary by service and region |

An application should normally call a provider API for transactional mail. SMTP is a compatibility path, not the default for new code.

## Requirement matrix

Score each candidate only on requirements that apply to the detected product.

| Requirement | Evidence to require | Disqualifier |
|---|---|---|
| Region and residency | Contract, subprocessors, data-processing agreement, actual storage region | Content must cross a boundary the organization forbids |
| Authentication control | Who owns DKIM keys, Return-Path and domain verification | Provider will not let you export or rotate keys |
| Event model | Event types, authenticity mechanism, retry schedule, replay, retention | No way to receive or verify bounces/complaints |
| Idempotency | Caller-supplied key, dedupe window, behavior on duplicate | Retries can duplicate a receipt or reset |
| Suppression | Automatic suppression, export, import, tenant separation | List cannot be exported or is shared across tenants |
| Templates | Versioning, locale support, test render, rollback, API parity | Production copy editable without review |
| Sandbox | Test addresses, test domain, event simulation | Testing requires real recipients |
| Scale | Quota, burst policy, warm-up, dedicated IP options | Security mail shares a throttled campaign quota |
| Inbound | Reply handling, inbound parse, webhook security | Replies silently disappear |
| Operations | Status page, support escalation, audit log, incident history | No named escalation path for a security-mail outage |
| Exit | Data export, domain release, key export, notice period | Migration would strand templates or suppression data |
| Commercial | Pricing dimensions, minimums, overage, term | Cost model punishes the expected burst |

Do not fill a cell with a number from memory. Use the current contract, the provider's documentation for the detected account and region, and a measured proof.

## Proof before commitment

1. Create a test domain or subdomain that the team owns and can delete.
2. Send a template with a known variable set to a seed mailbox; inspect headers, links, plain-text alternative and attachment behavior.
3. Trigger a deliberate bounce, a complaint where possible, a deferral and an unsubscribe in the sandbox.
4. Verify event authenticity, event identifiers, duplicate handling and replay behavior.
5. Measure the path that matters: time from API accept to event receipt, and behavior under the burst you expect.
6. Confirm that suppression and template data can be exported before signing.

Record what the proof did not cover. A sandbox that cannot simulate a real reputation problem does not prove inbox placement.

## Migration and lock-in

- Keep the domain and DKIM keys under your control where the provider permits it; otherwise plan a domain cutover with overlap.
- Export suppression, templates and event history before cancellation.
- Run both providers in parallel only for a bounded canary; never let both send the same message.
- Keep the old provider able to receive events until the DNS TTL and in-flight retry window have passed.
- Maintain a provider-neutral template source if templates are business-critical.
- Document the trigger that would force a move: residency change, event API removal, quota change, contract end.

## Decision record template

| Field | Value |
|---|---|
| Streams in scope | |
| Chosen provider and region | |
| Rejected alternatives and reason | |
| Delivery path | |
| Identity ownership | |
| Event and suppression ownership | |
| Template authority | |
| Sandbox evidence | |
| Unverified claims | |
| Owner and review date | |

## Sources

- RFC 7208, *SPF*, April 2014 — envelope identity and authorization model. https://www.rfc-editor.org/rfc/rfc7208.html — accessed 2026-12-08.
- RFC 9989, *DMARC*, May 2026 — alignment and policy model that constrains provider choice. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- Twilio SendGrid, *Event Webhook Reference*, modified 2026-11-05 — example of a provider event taxonomy and dedupe identifier. https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event — accessed 2026-12-08.
- Postmark, *Webhooks overview*, living page — example of a provider with no HMAC signature, using basic authentication and IP allowlisting. https://postmarkapp.com/developer/webhooks/webhooks-overview — accessed 2026-12-08.
- Resend, *Webhooks*, living page — example of verification and replay features. https://resend.com/docs/dashboard/webhooks/introduction — accessed 2026-12-08.
- Mailgun, *Tracking Unsubscribes*, living page — example of provider-managed suppression. https://documentation.mailgun.com/docs/mailgun/user-manual/tracking-messages/ — accessed 2026-12-08.
