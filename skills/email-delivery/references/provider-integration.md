# Provider integration

## When to load this reference

Load when writing the provider call, choosing API versus SMTP, mapping provider errors to application outcomes, designing idempotency, or scoping credentials. It assumes the stream and identity model are already decided.

## Integration checklist

| Item | Evidence |
|---|---|
| Provider and region | Product, account, region, endpoint host |
| API version | Pinned version or dated SDK; changelog reviewed |
| Auth | Method, scope, environment, rotation owner |
| Request schema | Required and optional fields for the detected endpoint |
| Idempotency | Caller key support, dedupe window, duplicate response |
| Error model | HTTP status, provider code, message, retryable flag |
| Rate model | Quota unit, burst, `Retry-After`, per-stream limits |
| Events | Types, identifiers, authenticity, retry, replay |
| Sandbox | Test domain and addresses, simulated bounces |
| Limits | Size, recipients, attachments, headers, custom metadata |

## API or SMTP

Choose the API when the application controls the call site and needs structured errors, per-message metadata or idempotency. Choose SMTP when a legacy stack cannot speak HTTP, when a provider feature exists only over SMTP, or when a compatibility test requires it.

SMTP-specific cautions:

- Enhanced status codes (`4.x.x`, `5.x.x`) carry retry meaning; parse them.
- The provider may rewrite headers or add a footer; check DKIM survival.
- SMTP credentials are often account-wide; scope and rotate them deliberately.
- Connection reuse, concurrency and timeouts are your responsibility.
- A successful `250` means the provider accepted the message, not that the recipient did.

## Request shape

A robust request carries:

| Field | Purpose |
|---|---|
| Business idempotency key | Deduplicate retries and ambiguous outcomes |
| Message id | Correlate logs, provider events and support cases |
| Stream tag | Route to the right pool, suppression scope and alert |
| Template id and version | Reproduce exactly what was rendered |
| Recipient and locale | Resolve preferences and formatting |
| `From`, `Reply-To` | Fixed, validated identity |
| Headers | Only reviewed values; never raw user input |
| Attachments | Generated server-side, allowlisted, bounded |
| Event correlation id | Join provider events to the business record |

Keep the payload schema versioned so old and new workers can coexist during a deploy.

## Error classification

| Signal | Meaning | Action |
|---|---|---|
| `400` with validation detail | Request is malformed | Terminal; fix code or data |
| `401`/`403` | Credential, scope or account problem | Terminal for the attempt; alert; rotate or fix scope |
| `404` | Wrong endpoint, template or resource | Terminal; correct configuration |
| `409` or duplicate response | Idempotency conflict | Read the provider's duplicate semantics; return the original outcome |
| `413` | Payload too large | Terminal; reduce attachment or body |
| `422` | Semantic validation failure | Terminal; fix recipient, template or field |
| `429` | Rate limited | Retry with backoff; honor `Retry-After` |
| `500`/`502`/`503`/`504` | Provider or gateway failure | Retry with jitter if idempotent; watch for partial acceptance |
| Timeout | Unknown outcome | Reconcile before retry |
| SMTP `4xx` | Temporary | Let provider retry or retry within budget |
| SMTP `5xx` | Permanent | Do not retry; surface the reason |

Never map every non-2xx to a generic retry. A retried `422` burns quota and hides a bug.

## Idempotency patterns

| Provider capability | Pattern |
|---|---|
| Accepts a caller idempotency key | Derive the key from business event + recipient + stream; store the provider response |
| No caller key, but exposes a message lookup | Persist the provider message id; query before resubmitting after a timeout |
| No key and no lookup | Local ledger with a unique constraint; accept a small reconciliation gap and document it |
| Batch endpoint | One key per message, not one per batch |

Derive the key from the business event, for example `invoice:{id}:receipt:{recipientId}`. A random UUID per attempt defeats the purpose.

## Credential scoping

- One credential per environment; separate production from staging and development.
- One credential per stream or tenant where the provider supports it.
- Least privilege: send-only where the workload only sends; event-read only for the webhook consumer.
- Store in a managed secret store; inject at runtime; never bake into an image or client bundle.
- Record the credential name, owner, creation date and rotation method. Never print the value.
- Rotate with overlap: create, deploy, verify, revoke, confirm denial.

## SDK and version coupling

- Pin the SDK and record the provider API version.
- Read the changelog before upgrading; event payloads and error shapes change.
- Keep a thin adapter around the provider so the application does not depend on SDK types everywhere.
- Test the adapter against the sandbox after an upgrade, including error paths.

## Sources

- RFC 5321, *SMTP*, October 2008 — reply codes and transaction semantics. https://www.rfc-editor.org/rfc/rfc5321.html — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*, June 2022 — status class meaning and `Retry-After`. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.
- Twilio SendGrid, *Event Webhook Reference*, modified 2026-11-05 — example provider event and identifier model. https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event — accessed 2026-12-08.
- Postmark, *Webhooks overview*, living page — example provider retry and authentication model. https://postmarkapp.com/developer/webhooks/webhooks-overview — accessed 2026-12-08.
- Resend, *Webhooks*, living page — verification and replay features. https://resend.com/docs/dashboard/webhooks/introduction — accessed 2026-12-08.
