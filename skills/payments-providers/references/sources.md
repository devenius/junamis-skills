# Provider sources

## When to load this reference

Load when checking which provider page, version or date supports a claim, recording review evidence, or deciding whether a statement is documented behavior, observed behavior or an assumption. Prefer the detected provider's current documentation and the installed SDK version over any entry here.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Stripe API versioning](https://docs.stripe.com/api-versions) | Version model, per-request `Stripe-Version`, webhook endpoint version | Current version `2026-11-18.endive` at check time | 2026-12-08 |
| [Stripe API reference versioning](https://docs.stripe.com/api/versioning) | SDK-to-version pinning behavior | Living page | 2026-12-08 |
| [Stripe API keys](https://docs.stripe.com/keys) | Key types, sandbox versus live mode | Living page | 2026-12-08 |
| [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests) | `Idempotency-Key`, replay behavior, retry windows | Living page | 2026-12-08 |
| [Stripe Payment Intents lifecycle](https://docs.stripe.com/payments/paymentintents/lifecycle) | Intent states and transitions | Living page | 2026-12-08 |
| [Stripe webhooks](https://docs.stripe.com/webhooks) | Signature header, raw body, delivery and ordering | Living page | 2026-12-08 |
| [Paystack webhooks](https://paystack.com/docs/payments/webhooks/) | Signature headers, retry schedule, IP allowlist | Living page | 2026-12-08 |
| [Flutterwave webhooks v4](https://developer.flutterwave.com/v4/docs/webhooks) | Signature scheme, timeout and retries | Last updated 19 October 2026 | 2026-12-08 |
| [Flutterwave webhooks (v3)](https://developer.flutterwave.com/docs/webhooks) | `verif-hash` scheme | Last updated 13 September 2026 | 2026-12-08 |
| [PCI DSS v4.0.1 SAQ A](https://listings.pcisecuritystandards.org/documents/PCI-DSS-v4-0-SAQ-A.pdf) | Merchant scope when payment pages are outsourced | v4.0.1 | 2026-12-08 |

## Version notes

- **Stripe API versions are dated and released monthly**, with twice-yearly major releases that can contain breaking changes. The version in this register is a snapshot; verify the current one before citing it. SDK releases pin a version.
- **Webhook payload shape follows the endpoint's API version.** An upgrade can change event fields even if your REST calls are pinned elsewhere.
- **Paystack** documents both a current `Paystack-Signature` header and a deprecated `x-paystack-signature`. Which one arrives depends on the account's signing-secret state. Read the account, not only the docs.
- **Flutterwave** has v3 and v4 webhook schemes in active use. v3 uses `verif-hash`; v4 uses `flutterwave-signature`. Determine the account's version from the headers it actually sends.
- **Fees, methods and settlement** are account-, country- and contract-specific. The public docs describe capabilities, not your rate card.
- **PCI DSS** applicability depends on how the payment page is delivered. PCI SSC publishes SAQs and FAQs; your acquirer decides what you must submit.

## How to use sources

1. **Prefer the system.** Read the installed SDK, pinned API version and account configuration before quoting documentation.
2. **Separate documented, observed and assumed.** Label assumptions; never present a plan as a verified provider behavior.
3. **Check the mode and region.** Sandbox and live, and country-specific methods, differ.
4. **Do not cite a page you did not open.** If a source is unreachable, keep the claim unverified.
5. **Record the access date.** Provider docs change without version announcements.
6. **Use primary guidance.** Provider documentation for API behavior; PCI SSC for card-data requirements; the project for what is deployed.

## What this skill does not source

- Checkout state-machine design: `payments-checkout`.
- Subscription, invoice, dunning and refund policy: `payments-billing`.
- Webhook verification and reconciliation in depth: `payments-webhooks`.
- PCI scope, tokenization and key handling: `payments-security`.
- Tax, legal or licensing conclusions: compliance and counsel.

## Sources

- Stripe, *API versioning*. https://docs.stripe.com/api-versions — accessed 2026-12-08.
- Stripe, *API reference: versioning*. https://docs.stripe.com/api/versioning — accessed 2026-12-08.
- Stripe, *API keys*. https://docs.stripe.com/keys — accessed 2026-12-08.
- Stripe, *Idempotent requests*. https://docs.stripe.com/api/idempotent_requests — accessed 2026-12-08.
- Stripe, *Payment Intents lifecycle*. https://docs.stripe.com/payments/paymentintents/lifecycle — accessed 2026-12-08.
- Stripe, *Webhooks*. https://docs.stripe.com/webhooks — accessed 2026-12-08.
- Paystack, *Webhooks*. https://paystack.com/docs/payments/webhooks/ — accessed 2026-12-08.
- Flutterwave, *Webhooks (v4)*. https://developer.flutterwave.com/v4/docs/webhooks — accessed 2026-12-08.
- Flutterwave, *Webhooks*. https://developer.flutterwave.com/docs/webhooks — accessed 2026-12-08.
- PCI Security Standards Council, *PCI DSS v4.0.1 SAQ A*. https://listings.pcisecuritystandards.org/documents/PCI-DSS-v4-0-SAQ-A.pdf — accessed 2026-12-08.
