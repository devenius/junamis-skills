# Support tooling

## When to load this reference

Load when building order lookup, customer view, resend email, password reset, refund initiation or impersonation for support staff. Load it before exposing a broad internal view of customer or payment data.

## Support jobs and minimum data

| Job | Data needed | Do not show |
|---|---|---|
| Find an order | Order number, date, status, total, masked customer | Full card data, secrets |
| Explain a charge | Provider reference, amount, currency, status, last four | Full payment payload |
| Resend confirmation | Order ID, email on file, delivery status | Other customers' data |
| Initiate a refund | Captured, refunded, refundable, reason | Unrelated payment instruments |
| Change address | Order state, current address, carrier status | Historical addresses not needed |
| Reset access | Account ID, verification state | Password or token values |

Show only what the job requires. A single "god view" screen invites over-collection and accidental disclosure.

## Order lookup

- Search by order number, email, provider reference or customer ID, each with a scope check.
- Return a bounded result set; do not dump all matches for a common email.
- Show the state history and the reason for the current state.
- Link to the provider by reference, not by embedding a secret-bearing URL.
- Mask email, phone and address where full values are not needed.

## Refund initiation

Support may request a refund only within their role and amount band. The tool must show captured, already refunded and refundable amounts from the order service, not recompute them in the UI. Above the threshold, create an approval request and route it to a different actor. Never let the requester approve their own request.

## Resend and notification

- Resend is idempotent per message type and time window to avoid spam.
- Confirm the destination on file before sending.
- Do not reveal whether an email exists to an unauthenticated caller.
- Record who sent what and when.
- A resend is not proof of delivery.

## Password and access support

Never ask for or display a password or one-time code. Use the identity provider's reset flow. Verify the requester through the documented support process. Log the action and the verification method without logging the secret.

## Impersonation

| Control | Rule |
|---|---|
| Trigger | Explicit staff action with a reason |
| Scope | One customer, one tenant, minimum role |
| Duration | Short, auto-expiring |
| Mode | Read-only by default; write requires a separate grant |
| Visibility | Banner in the UI and a notice where policy requires |
| Audit | Actor, target, start, end, actions performed |
| Restriction | No refunds, permission changes or exports while impersonating |

## Data handling

Redact PII in logs and support notes. Mask payment data to the last four and the provider reference. Do not copy customer data into tickets or chat. Encrypt exports and expire links. Retain support notes per policy and allow correction without deleting the audit trail.

## Sources

- OWASP ASVS 5.0.0, access control, logging and data protection, accessed 2026-12-08.
- OWASP, *Authorization Cheat Sheet*, accessed 2026-12-08.
- Stripe, *Refunds*, accessed 2026-12-08.
- Shopify, Admin API access scopes, accessed 2026-12-08.
