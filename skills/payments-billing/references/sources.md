# Sources

Checked on **2026-12-08**. Versions and URLs are recorded so a later reader can re-verify.

| Source | Version or date observed | Used for |
|---|---|---|
| Stripe API versioning — https://docs.stripe.com/api-versions | Current API `2026-11-18.endive`; monthly additive, twice-yearly major | Version pinning, version-dependent billing behavior |
| Stripe Billing overview — https://docs.stripe.com/billing | Living page, accessed 2026-12-08 | Subscriptions, invoicing, usage-based billing, smart retries |
| Stripe idempotent requests — https://docs.stripe.com/api/idempotent_requests | Living; API v1 keys retained at least 24 hours | Idempotent invoice and charge creation |
| Paystack API reference — https://paystack.com/docs/api/ | Living docs | Plans, subscriptions, amounts in subunits |
| Paystack API changelog — https://paystack.com/docs/changelog/api/ | Entries through November 2026 | Confirming active change |
| Flutterwave v4 API introduction — https://developer.flutterwave.com/v4/api | v4.0.0, last updated 19 October 2026 | v4 billing-adjacent objects and idempotency header |

## Version caveats

- Provider billing APIs evolve: proration defaults, invoice states, usage-based billing and tax features differ by version and dashboard setting.
- Stripe recommends separate general sandboxes for local development and CI rather than the shared account test sandbox; confirm the current guidance.
- Paystack is transitioning documentation and checkout versions; old and new coexist.
- Flutterwave exposes v3 and v4; the OAuth and `X-Idempotency-Key` model described here is v4.

## Not claimed

No subscription, invoice, dunning job or provider call was executed while authoring. Statements about provider behavior come from documentation, not observation.
