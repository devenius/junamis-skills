# Payment webhook sources

## When to load this reference

Load when checking the exact provider URL, header, algorithm or date behind a webhook claim; when recording review evidence; or when deciding whether a statement is documented behavior, observed behavior or an assumption.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Stripe webhooks](https://docs.stripe.com/webhooks) | `Stripe-Signature`, raw body, `v1` HMAC-SHA256, tolerance, rotation, retries | Living page | 2026-12-08 |
| [Stripe how events work](https://docs.stripe.com/events/how-events-work) | Thin versus snapshot events, retries, no ordering guarantee | Living page | 2026-12-08 |
| [Stripe API versioning](https://docs.stripe.com/api-versions) | Webhook payload shape follows the endpoint's version | Current `2026-11-18.endive` at check time | 2026-12-08 |
| [Stripe payment status updates](https://docs.stripe.com/payments/payment-intents/verifying-status) | Intent statuses and webhook monitoring | Living page | 2026-12-08 |
| [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests) | Idempotency for provider calls made while reconciling | Living page | 2026-12-08 |
| [Paystack webhooks](https://paystack.com/docs/payments/webhooks/) | `Paystack-Signature`, legacy `x-paystack-signature`, 300s window, retry schedule | Living page | 2026-12-08 |
| [Flutterwave webhooks v4](https://developer.flutterwave.com/v4/docs/webhooks) | `flutterwave-signature` HMAC-SHA256, timeout and retries | Last updated 19 October 2026 | 2026-12-08 |
| [Flutterwave webhooks](https://developer.flutterwave.com/docs/webhooks) | `verif-hash` v3 behavior | Last updated 13 September 2026 | 2026-12-08 |
| [RFC 2104](https://www.rfc-editor.org/rfc/rfc2104.html) | HMAC construction | February 1997 | 2026-12-08 |
| [OWASP Webhook Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html) | Verification, replay, rotation, SSRF | Living page | 2026-12-08 |
| [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) | What must not be logged | Living page | 2026-12-08 |

## Version notes

- **Stripe API versions are dated and released monthly**, with twice-yearly majors. The event payload shape follows the version configured on the endpoint, not necessarily the version your REST calls use. Pin and record it.
- **Stripe does not guarantee event order.** Snapshot `created` has second resolution. Use event IDs for duplicates and the API for current state.
- **Paystack has two signature headers.** The current `Paystack-Signature` and the deprecated `x-paystack-signature` coexist while the integration has a secret key. Which arrives depends on account configuration.
- **Flutterwave has v3 and v4 schemes in active use.** v3 `verif-hash` is the secret itself and has no timestamp; v4 uses an HMAC. Determine the version from the actual headers.
- **Retry schedules are provider- and mode-specific** and can change. The numbers in this register are snapshots from the cited pages, not guarantees.
- **HMAC (RFC 2104)** defines the construction; the provider defines the signed content.

## How to use sources

1. Prefer the deployed endpoint, its configured API version and the account's mode.
2. Separate documented, observed and assumed; label the third.
3. Do not cite a page you did not open.
4. Record the access date; provider docs change.
5. Use the provider's own SDK verifier where possible and the documented manual construction otherwise.
6. Treat blog posts and third-party guides as secondary; they can describe a different API generation.

## What this skill does not source

- General webhook contract design: `api-design-webhooks`.
- Checkout intent lifecycle: `payments-checkout`.
- Billing and dunning: `payments-billing`.
- Provider selection and fees: `payments-providers`.
- PCI scope and key handling: `payments-security`.
- Queue and dead-letter mechanics: `backend-background-work` / message-queue skills.

## Sources

- Stripe, *Receive Stripe events in your webhook endpoint*. https://docs.stripe.com/webhooks — accessed 2026-12-08.
- Stripe, *How events work*. https://docs.stripe.com/events/how-events-work — accessed 2026-12-08.
- Stripe, *API versioning*. https://docs.stripe.com/api-versions — accessed 2026-12-08.
- Stripe, *Payment status updates*. https://docs.stripe.com/payments/payment-intents/verifying-status — accessed 2026-12-08.
- Paystack, *Webhooks*. https://paystack.com/docs/payments/webhooks/ — accessed 2026-12-08.
- Flutterwave, *Webhooks (v4)*. https://developer.flutterwave.com/v4/docs/webhooks — accessed 2026-12-08.
- Flutterwave, *Webhooks*. https://developer.flutterwave.com/docs/webhooks — accessed 2026-12-08.
- RFC 2104, *HMAC: Keyed-Hashing for Message Authentication*, February 1997. https://www.rfc-editor.org/rfc/rfc2104.html — accessed 2026-12-08.
- OWASP, *Webhook Security Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html — accessed 2026-12-08.
