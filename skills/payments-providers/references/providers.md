# Provider comparison and abstraction

## When to load this reference

Load when choosing a gateway, mapping its object model onto internal concepts, deciding what stays provider-specific, or working through regional methods and fee/settlement boundaries. Provider names are examples: always confirm against the detected account, country and API version.

## The adapter contract

Define the contract in your own vocabulary before reading any SDK. A workable minimum:

| Internal concept | Responsibility | Leaks allowed at the edge |
|---|---|---|
| `createPayment` | Start a payment for a server-computed amount and currency | Provider intent/session ID, client token |
| `capturePayment` | Capture or confirm when the flow separates authorization | Provider status string |
| `refund` | Full or partial refund with a reason and reference | Provider refund ID and status |
| `getPayment` | Authoritative status lookup for reconciliation | Raw provider payload (stored, not parsed by domain) |
| `createTransfer` / `payout` | Move settled funds to a bank or sub-account | Provider transfer/batch ID |
| `verifyWebhook` | Authenticate and normalize an event | Signature headers and raw body |
| `listSettlements` | Fee, net and payout reporting | Provider report rows |

Rules for the boundary:

- The domain imports your types, never the SDK.
- The adapter translates provider errors into `retryable`, `terminal` and `indeterminate`.
- The adapter owns the idempotency key and persists it with the operation.
- Raw provider payloads are stored for audit, but the domain reads normalized fields.
- Provider-specific capabilities (a local method, a marketplace split) are optional capabilities on the adapter, not branches throughout the product.

## API and SDK shapes

Gateways differ in object model, but most expose the same underlying concepts. Map them explicitly rather than assuming identical semantics.

| Concept | Common shape | Questions to answer |
|---|---|---|
| Payment intent/session | Server-created object with amount, currency, status and client secret | Who confirms it, client or server? Which statuses are terminal? Can it be retried? |
| Payment method/token | Client-collected details tokenized by the provider | Does the token cross your server? Can it be reused or saved? |
| Charge/authorization | The attempt against a method | Is capture separate? How long is an authorization valid? |
| Refund | Linked to the charge, full or partial | Who bears the fee? Is it async? |
| Customer | Provider-side customer record | Do you mirror it, or keep it provider-owned? |
| Subscription/invoice | Recurring billing objects | See `payments-billing`. |
| Transfer/payout | Movement of settled funds | Is settlement per payment or batched? |
| Dispute | Chargeback with evidence deadline | Who owns the deadline? |

SDK shape matters operationally:

- **Typed SDKs** (for example strongly typed languages) pin the API version to the SDK release. Upgrading the SDK is an API upgrade.
- **Dynamically typed SDKs** may allow an explicit version override. Pin it in configuration and record it.
- **Mobile and browser SDKs** collect card details so they never touch your server. Prefer them to a custom card form.
- **Server-to-server calls** carry the secret key. Keep them in the adapter only.

Do not copy a provider's status enum into your database as the primary state. Store it, plus a derived internal state, plus the timestamp of the last observation.

## Regional methods

Coverage is the first filter. Check, for the customer's country and currency:

- which methods are actually available (cards, bank transfer, USSD, mobile money, wallets, buy-now-pay-later);
- whether the method is synchronous or asynchronous, and how long settlement takes;
- whether the method supports refunds, partial refunds and recurring charges;
- what the minimum and maximum amounts are;
- whether the sandbox supports that method at all.

A method that works in live mode but not in sandbox, or vice versa, must be recorded. Do not promise a method based on a marketing page; verify in the account's dashboard and documentation.

Regional considerations that belong to other owners:

- Tax and invoicing rules: compliance and tax owner.
- Currency conversion and accounting policy: finance.
- Local entity or license: legal.

## Fees and settlement boundaries

Fees and settlement are accounting data, not just a number on a dashboard.

Record per payment:

- gross amount and currency charged to the customer;
- provider fee and its breakdown (processing, cross-border, currency conversion, method surcharge);
- net amount and settlement currency;
- exchange rate and its source, if converted;
- settlement or payout ID and date;
- refund and dispute adjustments linked to the original payment.

Design rules:

- Keep your computed price separate from the provider's reported total. Reconcile the difference; never overwrite the price with the provider total.
- Store fees as reported, not as a percentage you recompute; fee schedules change and have minimums and caps.
- Reconcile on the payout report, not only per payment. A payout is the provider's own sum, and it is the source of truth for cash received.
- Model a reserve or rolling hold if the account has one; it delays cash without changing the payment status.
- Treat exchange-rate spread as a cost with its own line, not as rounding.
- Disputes and refunds can arrive months later; keep enough reference data to match them.

## Choosing a provider

A defensible decision record states:

1. the required countries, currencies and methods;
2. the constraints (contract, settlement currency, platform split, mobile SDK, offline support);
3. the shortlist and the evidence for each dimension in the main comparison table;
4. the sandbox tests actually run;
5. the exit plan and the lock-in accepted.

Prefer the provider that meets the hard constraints with the smallest adapter surface. Do not add a second provider for resilience unless you can afford two live integrations, two webhook schemes and two reconciliation paths.
