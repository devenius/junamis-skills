# Payment security sources

## When to load this reference

Load when checking which standard, provider page or date supports a PCI, key-handling, SCA or logging claim; when recording review evidence; or when separating documented requirements from assumptions. Prefer the detected provider and the current PCI SSC publications over any entry here.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [PCI DSS v4.0.1 SAQ A](https://listings.pcisecuritystandards.org/documents/PCI-DSS-v4-0-SAQ-A.pdf) | Merchant eligibility, outsourced payment page, scripts | v4.0.1 | 2026-12-08 |
| [PCI SSC SAQ A vs A-EP FAQ](https://www.pcisecuritystandards.org/faqs/if-a-merchant-s-e-commerce-implementation-meets-the-criteria-that-all-elements-of-payment-pages-originate-from-a-pci-dss-compliant-service-provider-is-the-merchant-eligible-to-complete-saq-a-or-saq-a-ep/) | What "all elements originate from the provider" means | Living FAQ | 2026-12-08 |
| [PCI SSC: is a merchant website still in scope for SAQ A](https://www.pcisecuritystandards.org/faqs/is-a-merchant-website-still-in-scope-for-pci-dss-if-it-meets-all-the-criteria-for-saq-a/) | Redirect-page scope | Living FAQ | 2026-12-08 |
| [PCI SSC blog on SAQ A script criteria](https://blog.pcisecuritystandards.org/faq-clarifies-new-saq-a-eligibility-criteria-for-e-commerce-merchants) | 6.4.3 / 11.6.1 and the 2025 eligibility change | 2025-02-28 | 2026-12-08 |
| [Stripe API keys](https://docs.stripe.com/keys) | Key types, sandbox versus live | Living page | 2026-12-08 |
| [Stripe SCA readiness](https://docs.stripe.com/strong-customer-authentication) | SCA applicability and ready products | Living page | 2026-12-08 |
| [Stripe 3D Secure authentication flow](https://docs.stripe.com/payments/3d-secure/authentication-flow) | `requires_action`, challenge, liability evidence | Living page | 2026-12-08 |
| [Stripe Payment Intents lifecycle](https://docs.stripe.com/payments/paymentintents/lifecycle) | Intent states around authentication | Living page | 2026-12-08 |
| [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) | What must never be logged; logging architecture | Living page | 2026-12-08 |
| [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) | Storage, rotation, detection | Living page | 2026-12-08 |

## Version notes

- **PCI DSS v4.0.1** is the current major line in this register. SAQ eligibility criteria and effective dates have changed more than once; read the current SAQ and FAQ rather than an older summary.
- **SAQ A applicability is decided by your acquirer or payment brand**, not by this skill. All eligibility criteria must be met, not only the payment-page origin rule.
- **Stripe key prefixes and modes** are Stripe-specific. Do not apply them to Paystack, Flutterwave or another gateway without its documentation.
- **SCA and 3DS rules are regional and issuer-dependent.** Exemptions, mandates and liability shift differ; confirm with the provider and local guidance.
- **Provider token formats and risk tool names change.** Treat any specific field or feature as conditional on the detected version.

## How to use sources

1. Prefer the deployed system and the detected provider's current docs.
2. Separate documented requirement, observed behavior and assumption.
3. Do not cite a page you did not open.
4. Record the access date; living pages change.
5. For compliance conclusions, cite PCI SSC or the acquirer and say it is not a legal determination.

## What this skill does not source

- Provider selection and fees: `payments-providers`.
- Checkout state machine: `payments-checkout`.
- Billing and dunning: `payments-billing`.
- Webhook verification: `payments-webhooks`.
- General identity and authorization: `authentication`.
- Legal, tax or formal PCI assessment: compliance, counsel and QSA.

## Sources

- PCI Security Standards Council, *PCI DSS v4.0.1 SAQ A*. https://listings.pcisecuritystandards.org/documents/PCI-DSS-v4-0-SAQ-A.pdf — accessed 2026-12-08.
- PCI Security Standards Council, *SAQ A versus SAQ A-EP FAQ*. https://www.pcisecuritystandards.org/faqs/if-a-merchant-s-e-commerce-implementation-meets-the-criteria-that-all-elements-of-payment-pages-originate-from-a-pci-dss-compliant-service-provider-is-the-merchant-eligible-to-complete-saq-a-or-saq-a-ep/ — accessed 2026-12-08.
- PCI Security Standards Council, *Is a merchant website still in scope for SAQ A?* https://www.pcisecuritystandards.org/faqs/is-a-merchant-website-still-in-scope-for-pci-dss-if-it-meets-all-the-criteria-for-saq-a/ — accessed 2026-12-08.
- PCI Security Standards Council, *FAQ clarifies new SAQ A eligibility criteria*, 2025-02-28. https://blog.pcisecuritystandards.org/faq-clarifies-new-saq-a-eligibility-criteria-for-e-commerce-merchants — accessed 2026-12-08.
- Stripe, *API keys*. https://docs.stripe.com/keys — accessed 2026-12-08.
- Stripe, *Strong Customer Authentication readiness*. https://docs.stripe.com/strong-customer-authentication — accessed 2026-12-08.
- Stripe, *3D Secure authentication flow*. https://docs.stripe.com/payments/3d-secure/authentication-flow — accessed 2026-12-08.
- OWASP, *Logging Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Secrets Management Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-08.
