# Sources

All sources below were checked on **2026-12-08** while authoring this skill. Versions and URLs are recorded so a later reader can tell what was current and re-verify.

## Provider APIs and platform versions

| Source | Version or date observed | Used for |
|---|---|---|
| Stripe API versioning — https://docs.stripe.com/api-versions | Current API version `2026-11-18.endive`; monthly additive releases, twice-yearly major releases | Version pinning, why behavior is version-dependent |
| Stripe Payment Intents lifecycle — https://docs.stripe.com/payments/paymentintents/lifecycle | Living page, accessed 2026-12-08 | Intent states, authorization and capture, cancellation |
| Stripe idempotent requests — https://docs.stripe.com/api/idempotent_requests | Living page; API v1 keys retained at least 24 hours | Idempotency keys and retry safety |
| Stripe integration security guide — https://docs.stripe.com/security/guide | Living page | PCI scope, TLS, webhook verification, secret handling |
| Paystack API reference — https://paystack.com/docs/api/ | Living docs, accessed 2026-12-08 | Amounts in the currency subunit, ISO 4217, XOF exception |
| Paystack API changelog — https://paystack.com/docs/changelog/api/ | Dated entries through November 2026 | Confirming the API is actively changing |
| Flutterwave v4 API introduction — https://developer.flutterwave.com/v4/api | v4.0.0; last updated 19 October 2026 | v4 surface, charge/refund/webhook objects |

## Standards and background

| Source | Status | Used for |
|---|---|---|
| ISO 4217 currency codes and minor units | International standard | Currency exponents and zero/three-decimal currencies |
| PCI DSS (PCI Security Standards Council) — https://www.pcisecuritystandards.org/ | Referenced via the Stripe security guide | Scope boundary; this skill does not give PCI rulings |
| OWASP web security guidance | Living | Web attack review, deferred to `security-web-security` |

## Version caveats

- Stripe releases an API version monthly and a breaking major twice a year. Anything named `endive` may be superseded; read the account's pinned version.
- Paystack is mid-transition to a v2 documentation and checkout experience; the old and new docs coexist. Transaction IDs are now unsigned 64-bit integers, which breaks signed 64-bit and JavaScript number storage.
- Flutterwave exposes both v3 and v4; v4 uses OAuth access tokens and `X-Idempotency-Key`. Confirm which version an integration targets.
- Regional tax rules and payment-method availability change independently of API versions and are owned by the compliance function.

## Not claimed

No payment API call, sandbox transaction or webhook was executed while authoring this skill. Provider behavior above is what the documentation states, not what was observed in a live integration.
