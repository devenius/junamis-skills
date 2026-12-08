# Order sources and version notes

## When to load this reference

Load when a claim depends on a provider's authorization window, capture or refund state, webhook behavior, API version or fee. Confirm the provider actually used and its pinned version.

## Verified anchors

Checked 2026-12-08. Documentation snapshots, not proof of a project's configuration.

| Source | What it establishes | Version/date note |
|---|---|---|
| Stripe Payment Intents lifecycle | `requires_capture`, `processing`, `succeeded`, `canceled` semantics | Provider version and API version vary |
| Stripe authorization and capture | Manual capture, partial capture, authorization validity windows | Card network and region dependent |
| Stripe refunds | Partial refunds, refund states, failed refunds, original destination | Fees are not returned |
| Stripe idempotency | Key length, replay, API v1 24-hour pruning | API v2 differs |
| Stripe webhooks | Signature verification, retries, no ordering guarantee, event ID dedupe | API version of the event matters |
| Shopify FulfillmentOrder | Order routing, fulfillment lifecycle and holds | Admin API 2026-10 on the page |
| Shopify idempotency | `@idempotent` directive | Required for some mutations from 2026-04 |
| Adyen online payments | Capture, cancel, refund and reversal | Checkout API version varies |

## Behaviors that require discovery

- Whether capture is automatic or manual for the merchant.
- Authorization validity for the card networks, payment methods and region in use.
- Whether partial capture, multicapture or partial refund is supported.
- Refund state names and whether asynchronous failure is possible.
- Webhook event names, payload format (thin or snapshot) and retry window.
- Settlement and fee reporting fields.
- Whether the provider prunes idempotency keys and after how long.

## Money rules to restate

- Authorization is not capture; capture is not settlement.
- A refund is not a return and not a restock.
- Fees come from the provider's report, never from a guessed rate.
- Refunds return to the original payment method and currency.
- A pending refund is not a completed refund.

## Dated source register

| Date accessed | Source | Use |
|---|---|---|
| 2026-12-08 | https://docs.stripe.com/payments/paymentintents/lifecycle | Payment states |
| 2026-12-08 | https://docs.stripe.com/payments/place-a-hold-on-a-payment-method | Authorization and capture |
| 2026-12-08 | https://docs.stripe.com/refunds | Refund behavior and failure states |
| 2026-12-08 | https://docs.stripe.com/api/idempotent_requests | Idempotency semantics |
| 2026-12-08 | https://docs.stripe.com/webhooks | Signature, retries and ordering |
| 2026-12-08 | https://shopify.dev/docs/api/admin-graphql/latest/objects/FulfillmentOrder | Shopify fulfillment lifecycle |
| 2026-12-08 | https://docs.adyen.com/online-payments/ | Alternative provider concepts |

## Sources

- Stripe, Payment Intents lifecycle, authorization and capture, refunds, idempotency and webhooks, accessed 2026-12-08.
- Shopify, FulfillmentOrder and idempotent requests, accessed 2026-12-08.
- Adyen, Online payments documentation, accessed 2026-12-08.
