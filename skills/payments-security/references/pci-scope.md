# PCI scope

## When to load this reference

Load when deciding which systems touch card data, choosing an integration style, or documenting why something is out of scope. This is engineering guidance; the acquirer, QSA and compliance owner determine what you must submit.

## The core idea

PCI DSS applies to entities that store, process or transmit cardholder data, directly or through a third party. The cheapest control is to not have the data. Scope minimization is an architecture decision made before the first card form is written.

Account data has two parts:

- **Cardholder data (CHD):** primary account number (PAN), cardholder name, expiry, service code.
- **Sensitive authentication data (SAD):** full track data, CVC/CVV, PIN block. SAD must not be stored after authorization, even encrypted.

If your systems never receive CHD or SAD, many requirements fall away. If they do, everything that touches, routes, logs or stores them is in scope.

## Integration styles and scope

Confirm current criteria with PCI SSC and your acquirer; this table is a mental model, not a ruling.

| Style | Card data path | Typical scope | Notes |
|---|---|---|---|
| Redirect to hosted page | Browser goes to the provider's page | Merchant page that provides the URL; no card data on merchant systems | Simple scope; leaves your UI |
| Provider-hosted embedded page or iframe | Provider serves the fields inside an iframe | Merchant page that embeds it; script management on that page | SAQ A eligibility depends on all payment-page elements originating from the provider |
| Hosted fields / Elements | Provider's JS replaces each field | Merchant page and its scripts; token only reaches your server | You control layout; script integrity still matters |
| Mobile SDK | Provider SDK collects in the app | App and its dependencies | Verify SDK provenance and updates |
| Direct API with raw PAN | Card data reaches your server | Server, network, database, logs, queues, vendors | Largest scope; usually avoid |

PCI SSC's SAQ A FAQ states that, for SAQ A eligibility, all elements of the payment page must originate only from PCI DSS compliant service providers, and no single element may originate from the merchant's website. An iframe or redirect can qualify; a custom form that posts to your server does not.

## In-scope components to enumerate

- Web and API servers that receive or route account data.
- JavaScript served on the payment page, including third-party tags.
- Databases, caches, queues, object storage and backups that hold account data or tokens.
- Logs, traces, APM, error trackers, analytics and support tooling.
- CI/CD, secret stores and container images.
- Admin and support interfaces that can see payment records.
- Third-party providers and their agreements.

Tokens may reduce scope, but a reusable token that can initiate a charge is still sensitive and may be considered account data by your assessor. Ask before assuming it is out.

## Scripts on the payment page

The payment page is an attack surface even when the fields are hosted. PCI DSS v4.x includes requirements about managing scripts loaded in the consumer browser (authorization, integrity, inventory). Engineering practice:

- Load only the provider's script and scripts you can justify.
- Pin versions where possible and use subresource integrity where supported.
- Maintain an inventory with owner and purpose.
- Monitor for unexpected changes to headers and page content.
- Avoid tag managers on the payment page.

PCI SSC's 2025 updates clarified SAQ A script-eligibility criteria; confirm the current version rather than relying on an older summary.

## Documenting the position

Write a short scope statement:

1. **Data flow:** diagram every hop of CHD/SAD and tokens.
2. **Integration style and provider:** who serves the fields.
3. **In-scope systems:** list with justification.
4. **Out-of-scope systems:** list with the control that keeps them out.
5. **SAQ or assessment path:** which questionnaire, confirmed with the acquirer.
6. **Controls that still apply:** even a low-scope merchant has policy, vendor management and some technical requirements.
7. **Open questions:** what the assessor must confirm.

## Anti-patterns

- "We use a provider, so we are compliant." Outsourcing does not remove the merchant's responsibility to use a compliant provider and validate its own scope.
- Storing card data "temporarily" in a queue or log.
- Building a custom card form for visual reasons.
- Treating the test environment as out of scope while it holds live-like data.
- Letting a support tool or analytics script capture the payment page.
- Copying production card data or tokens into staging.
- Assuming an iframe is automatically SAQ A without checking the eligibility criteria.

## Verification

- Inspect network captures and logs for PAN-like patterns; a canary is safer than real data.
- Search the client bundle and payment page for unexpected scripts.
- Confirm the provider's Attestation of Compliance covers the service you use.
- Confirm that the token, not the PAN, is what your database stores.
- Re-derive the scope after any new vendor, script or payment method.
