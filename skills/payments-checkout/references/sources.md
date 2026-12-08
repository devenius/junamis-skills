# Sources

Checked on **2026-12-08**. Versions and URLs are recorded so a later reader can re-verify.

| Source | Version or date observed | Used for |
|---|---|---|
| Stripe API versioning — https://docs.stripe.com/api-versions | Current API `2026-11-18.endive`; monthly additive, twice-yearly major | Version pinning and why checkout behavior changes |
| Stripe Payment Intents lifecycle — https://docs.stripe.com/payments/paymentintents/lifecycle | Living page, accessed 2026-12-08 | Intent states, 3-D Secure, cancellation, status mapping |
| Stripe idempotent requests — https://docs.stripe.com/api/idempotent_requests | Living; API v1 keys retained at least 24 hours | Idempotent order and intent creation |
| Stripe integration security guide — https://docs.stripe.com/security/guide | Living page | PCI scope, TLS, CSP, webhook verification |
| Paystack API reference — https://paystack.com/docs/api/ | Living docs | Transaction initialize and verify; amounts in subunits |
| Paystack API changelog — https://paystack.com/docs/changelog/api/ | Entries through November 2026 | Confirming active change, `open_url` redirects |
| Flutterwave v4 API introduction — https://developer.flutterwave.com/v4/api | v4.0.0, last updated 19 October 2026 | v4 charge objects and idempotency header |
| Flutterwave webhooks guide — https://developer.flutterwave.com/v4/docs/webhooks | Last updated 19 October 2026 | Signature header, 200 acknowledgement, re-verification advice |

## Version caveats

- Stripe's checkout surface now spans Checkout Sessions and Payment Intents; the provider itself recommends Checkout Sessions for most integrations over raw Payment Intents. Confirm which product a project uses.
- 3-D Secure triggering and SCA exemptions are region- and regulation-dependent and change over time.
- Payment-method availability differs by country, currency and provider version.
- Paystack is mid-transition between documentation and checkout versions; both coexist.
- Flutterwave exposes v3 and v4 with different auth and idempotency.

## Not claimed

No checkout, 3-D Secure challenge, redirect or charge was executed while authoring. Provider behavior above is documented, not observed in a live integration.
