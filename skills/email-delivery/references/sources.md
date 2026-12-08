# Sources

## When to load this reference

Load when checking a delivery claim, a provider behavior, a DMARC tag, or the date and status of a standard. It is the dated register for this skill.

## Dated register

| Source | Version / date | Claims supported | Retrieved |
|---|---|---|---|
| RFC 7208, *SPF* | April 2014, Standards Track | Mechanism order, qualifiers, 10-term lookup limit, multiple-record `permerror`, `ptr` caution | 2026-12-08 |
| RFC 6376, *DKIM Signatures* | September 2011, STD 76 | Signature tags, canonicalization, selectors, key record, 1024-bit minimum | 2026-12-08 |
| RFC 9989, *DMARC* | May 2026, Standards Track; obsoletes 7489/9091 | Alignment, `p`/`sp`/`np`, `adkim`/`aspf`, `pct` removal, `t`, `psd` | 2026-12-08 |
| RFC 9990, *DMARC Aggregate Reporting* | May 2026, Standards Track | Report XML, `Report-ID`, duplicate resend filename | 2026-12-08 |
| RFC 9991, *DMARC Failure Reporting* | May 2026, Standards Track | Failure report content, privacy, rate limit, external destination check | 2026-12-08 |
| RFC 8461, *MTA-STS* | September 2018, Standards Track | `_mta-sts`, HTTPS policy, `enforce`/`testing`/`none` | 2026-12-08 |
| RFC 8460, *SMTP TLS Reporting* | September 2018, Standards Track | `_smtp._tls`, report schema, 24-hour redelivery guidance | 2026-12-08 |
| RFC 5321, *SMTP* | October 2008, STD 10 | Envelope, reply codes, relay behavior | 2026-12-08 |
| RFC 5322, *Internet Message Format* | October 2008, STD 3 | Header syntax and folding | 2026-12-08 |
| RFC 9110, *HTTP Semantics* | June 2022, STD 97 | Status classes, `Retry-After` | 2026-12-08 |
| SendGrid, *Event Webhook Reference* | Modified 2026-11-05 | Event taxonomy, `sg_event_id`, PII warning | 2026-12-08 |
| Postmark, *Webhooks overview* | Living page | No HMAC, basic auth plus IP allowlist, retry classes, 48-hour disable | 2026-12-08 |
| Resend, *Webhooks* | Living page | Verification and replay | 2026-12-08 |
| OWASP, *Email Validation and Verification* | Living page | Address canonicalization, enumeration, token logging | 2026-12-08 |

## DMARC version note

RFC 9989 became the Standards Track DMARC specification in May 2026 and obsoletes RFC 7489 and RFC 9091. Records still use `v=DMARC1`, but:

- `pct` is removed, so partial rollouts need a different operational plan.
- `np` addresses non-existent subdomains.
- `psd` marks a public suffix domain and changes discovery.
- `t` signals test mode.
- `p` defaults to `none` if omitted in an otherwise valid record.
- Discovery uses a tree walk.
- Aggregate reports use the `dmarc-2.0` namespace and a `discovery_method` element.

A provider UI or parser that predates the change may not expose or understand these tags. Record which generation you observed; do not claim a tag works because the RFC defines it.

## Provider claims

Provider documentation is a moving target. The register records what the page said on the retrieval date, not a permanent guarantee.

- SendGrid documents a signed Event Webhook and a per-event `sg_event_id`; its page also warns not to put PII in categories or custom arguments.
- Postmark documents that it does not support HMAC webhook signatures and recommends HTTP basic authentication plus IP allowlisting; it documents retry classes and a 48-hour disable window for a failing event type.
- Resend documents webhook verification and replay.
- Mailgun documents provider-managed unsubscribe and suppression.

Do not generalize one provider's mechanism to another. Read the account's current documentation.

## Not verified here

- Any provider quota, price, throughput, IP reputation or inbox-placement result.
- Any receiver's exact DMARC or MTA-STS enforcement behavior.
- Any claim that a message was sent, accepted, delivered or tested.
- Any legal conclusion about consent, retention or unsubscribe.

Mark these as `unverified` and name the evidence needed.

## Sources

- RFC 7208, *SPF*, April 2014. https://www.rfc-editor.org/rfc/rfc7208.html — accessed 2026-12-08.
- RFC 6376, *DKIM*, September 2011. https://www.rfc-editor.org/rfc/rfc6376.html — accessed 2026-12-08.
- RFC 9989, *DMARC*, May 2026. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- RFC 9990, *DMARC Aggregate Reporting*, May 2026. https://www.rfc-editor.org/rfc/rfc9990.html — accessed 2026-12-08.
- RFC 9991, *DMARC Failure Reporting*, May 2026. https://www.rfc-editor.org/rfc/rfc9991.html — accessed 2026-12-08.
- RFC 5321, *SMTP*, October 2008. https://www.rfc-editor.org/rfc/rfc5321.html — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.
- Twilio SendGrid, *Event Webhook Reference*, modified 2026-11-05. https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event — accessed 2026-12-08.
- Postmark, *Webhooks overview*, living page. https://postmarkapp.com/developer/webhooks/webhooks-overview — accessed 2026-12-08.
