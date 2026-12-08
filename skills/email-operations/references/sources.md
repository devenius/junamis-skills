# Sources

## When to load this reference

Load when checking an operating claim about bounces, complaints, rate limits, suppression, provider event behavior or failover. It is the dated register for this skill.

## Dated register

| Source | Version / date | Claims supported | Retrieved |
|---|---|---|---|
| RFC 5321, *SMTP* | October 2008, STD 10 | Reply codes, temporary versus permanent failure, relay behavior | 2026-12-08 |
| RFC 9110, *HTTP Semantics* | June 2022, STD 97 | `429`, `Retry-After`, status-class semantics | 2026-12-08 |
| RFC 9989, *DMARC* | May 2026, Standards Track | Authentication failure is distinct from recipient bounce | 2026-12-08 |
| RFC 9990, *DMARC Aggregate Reporting* | May 2026, Standards Track | Aggregate monitoring and `Report-ID` | 2026-12-08 |
| RFC 9991, *DMARC Failure Reporting* | May 2026, Standards Track | Failure-report rate limits and privacy | 2026-12-08 |
| RFC 8058, *One-Click Unsubscribe* | January 2017, Standards Track | Unsubscribe signaling and opaque identifiers | 2026-12-08 |
| SendGrid, *Event Webhook Reference* | Modified 2026-11-05 | Bounce/blocked, deferred, dropped, spam report, unsubscribe, `sg_event_id` | 2026-12-08 |
| Postmark, *Webhooks overview* | Living page | Retry classes, duplicate processing, event-type health and disable | 2026-12-08 |
| Resend, *Webhooks* | Living page | Event replay and verification | 2026-12-08 |
| Mailgun, *Tracking Unsubscribes* | Living page | Provider-side unsubscribe and suppression | 2026-12-08 |
| OWASP, *Email Validation and Verification* | Living page | Canonicalization, enumeration, logging | 2026-12-08 |

## Provider-specific cautions

- SendGrid's event reference names `sg_event_id` as the dedupe key and warns that categories and custom arguments must not contain PII because they may be retained and viewed internally.
- Postmark documents that it does not support HMAC webhook signatures; it recommends basic authentication plus IP allowlisting, retries `5xx`, `408`, `429` and network failures, does not retry other `4xx`, and disables an event type after 48 hours of total failure.
- Resend documents webhook verification and replay.
- Mailgun documents automatic unsubscribe suppression when enabled.

These are examples of provider divergence, not universal rules. Read the detected account's current documentation.

## Claims this reference does not establish

- A universal bounce, complaint or delivery rate that means "healthy".
- A universal warm-up schedule or daily volume for a new domain.
- A provider quota or burst allowance.
- That a specific provider signs, retries or disables webhooks in a particular way.
- That a drill or failover was executed.

Use local baselines, the current contract and recorded drill evidence.

## Version note

DMARC changed in May 2026 with RFC 9989/9990/9991. Monitoring tools built for RFC 7489 may not understand `np`, `psd` or `t`, and tools built for RFC 9989 ignore `pct`. A report that parses without error is not proof that it implements the current standard.

## Sources

- RFC 5321, *SMTP*, October 2008. https://www.rfc-editor.org/rfc/rfc5321.html — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.
- RFC 9989, *DMARC*, May 2026. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- RFC 9990, *DMARC Aggregate Reporting*, May 2026. https://www.rfc-editor.org/rfc/rfc9990.html — accessed 2026-12-08.
- RFC 8058, *One-Click Unsubscribe*, January 2017. https://www.rfc-editor.org/rfc/rfc8058.html — accessed 2026-12-08.
- Twilio SendGrid, *Event Webhook Reference*, modified 2026-11-05. https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event — accessed 2026-12-08.
- Postmark, *Webhooks overview*, living page. https://postmarkapp.com/developer/webhooks/webhooks-overview — accessed 2026-12-08.
