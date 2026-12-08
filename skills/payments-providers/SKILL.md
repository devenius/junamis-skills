---
name: payments-providers
description: "Choose, integrate or replace a payment provider (Stripe, Paystack, Flutterwave or the detected gateway) behind a stable internal abstraction. Use when comparing gateways, mapping provider objects such as PaymentIntent or checkout sessions, separating sandbox from live mode, handling regional payment methods, planning a migration or evaluating vendor lock-in, and deciding where fees, settlement and payout data live. Covers API and SDK shapes, provider-specific boundaries and the tradeoffs that should stay behind an adapter."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: payments
  category: product-integrations
  kind: capability
---

# Payment providers

## Purpose and activation

Own the boundary between the product and the payment gateway: which provider is used, what internal contract hides it, how sandbox and live modes are separated, and how a provider change is made without rewriting checkout or billing. The deliverable is an adapter contract plus a provider decision record, not a copy of one gateway's SDK into the domain code.

Activate when:

- a project must choose between Stripe, Paystack, Flutterwave or an already-detected gateway;
- provider objects (PaymentIntent, checkout session, charge, transfer, refund) leak into controllers, templates or the database;
- sandbox and live credentials, webhooks or data can be confused;
- a region needs a payment method or currency the current provider does not serve well;
- fees, settlement timing, payouts or refunds are being modelled;
- a provider migration or a second provider is proposed;
- vendor lock-in, pricing changes or an outage prompt a review of the gateway boundary.

The task belongs here when the decision is **which gateway, how it is wrapped, and what stays provider-specific**. It does not belong here when the problem is the checkout state machine, subscription billing logic, webhook verification or card-data scope; those have their own skills.

## When not to use

- **Checkout flow and intent state machine.** Use `payments-checkout`; this skill supplies the provider call behind it.
- **Subscriptions, invoices, dunning, proration and refund policy.** Use `payments-billing`.
- **Webhook signature verification, replay and reconciliation.** Use `payments-webhooks`.
- **PCI scope, tokenization, key separation and log redaction.** Use `payments-security`.
- **Generic webhook contract design.** Use `api-design-webhooks`; this skill covers only the payment provider's scheme.
- **HTTP client, retry and idempotency mechanics.** Use `backend-resilience` and `database-transactions`.
- **Tax calculation, legal entity or license questions.** Compliance and the tax owner decide; do not encode jurisdiction rules as engineering assumptions.
- **A live gateway outage.** Stabilize with `reliability-incident-response` and the provider's status page first.

## Project discovery

Establish the facts before recommending a provider or an abstraction.

| Area | Evidence to collect |
|---|---|
| Provider and version | Gateway name, account country, API version pinned by the SDK or dashboard, SDK package and version. Read the lockfile, not the README. |
| API surface | Which products are used: payment intents, checkout sessions, payment links, subscriptions, invoices, transfers, payouts, refunds, disputes, terminal or mobile money. |
| Modes | Sandbox and live accounts, key prefixes, webhook endpoints and secrets per mode, and whether test data can reach a live path. |
| Region and methods | Currencies, countries served, local methods (cards, bank transfer, USSD, mobile money, wallets), and settlement currency. |
| Money model | Minor-unit representation, rounding, multi-currency, exchange rate source and where the amount is computed. |
| Fees and settlement | Fee schedule, who bears the fee, settlement delay, payout schedule, reserve or rolling hold, refund and dispute costs. |
| Integration shape | Hosted page, embedded elements, mobile SDK, server-to-server API, redirect flow, or a mix. |
| Adapter state | Is there an internal payment interface? Which provider fields are persisted? Which branches on provider name exist? |
| Reliability | Timeouts, retry policy, idempotency keys, outage history and the fallback behavior when the gateway is unavailable. |
| Acceptance | The observable proof: a sandbox payment that settles, a refund that reconciles, a mode-confusion test that fails closed, or a migration that keeps stored references valid. |

If the provider, account country or API version cannot be established, stop and report the gap; fees, methods and API shapes depend on all three.

## Workflow

1. **State the business outcome.** Which customer, country, currency, method and settlement need must be met, and which are explicitly out of scope.
2. **Inventory the current integration.** List every provider call, provider type in the domain or schema, stored provider ID, webhook and dashboard configuration.
3. **Compare providers on capability, not brand.** Use the dimensions in [providers](references/providers.md): coverage, methods, currencies, payout, fees, API ergonomics, sandbox quality, webhook scheme, support and exit cost.
4. **Define the internal contract.** Model your own concepts (payment, authorization, capture, refund, transfer, settlement) and map provider objects onto them. Keep provider enums and status strings at the edge.
5. **Separate modes explicitly.** Different credentials, webhook secrets, base URLs, storage namespaces and dashboards for sandbox and live. A mode tag is configuration, never a user-supplied field.
6. **Place the boundary.** Provider calls belong in an adapter layer with timeout, idempotency and error translation; domain code should not import the SDK.
7. **Model money and fees.** Store amount in minor units with currency, record the provider's fee and net amounts as received, and keep your computed price separate from the provider's reported total. Reconcile rather than trust one number.
8. **Plan the regional path.** Confirm that the chosen method and currency actually work in the target country in both sandbox and live, not only in marketing pages.
9. **Plan migration or a second provider.** Map stored IDs, decide whether old references stay readable, and design a dual-run or cutover window. See [migration](references/migration.md).
10. **Verify.** Exercise a sandbox payment, a decline, a refund and a mode-mismatch case; compare the provider dashboard with your records.
11. **Report.** State the provider decision, the adapter boundary, what stayed provider-specific, evidence run, and residual lock-in.

### Provider comparison dimensions

| Dimension | Why it decides |
|---|---|
| Country and currency coverage | A gateway that cannot settle in the customer's country is not a candidate, regardless of API quality. |
| Payment methods | Cards, bank transfer, USSD, mobile money and wallets differ by region; local methods drive conversion. |
| Fees and settlement | Per-transaction, cross-border, conversion, refund and dispute fees; payout delay and reserve change cash flow. |
| API and SDK shape | Object model, versioning discipline, idempotency support, typed SDKs and error taxonomy. |
| Sandbox fidelity | Whether test mode reproduces authentication, declines, partial refunds and webhooks realistically. |
| Webhook scheme | Signature algorithm, replay protection, retries and reconciliation API. |
| Operations | Dashboard, dispute tooling, support, status page, data export and audit logs. |
| Exit cost | Stored token portability, data export, contract term and how much provider logic leaked into the product. |

Scores are project-specific. Do not present one gateway as universally best.

## Correctness, security and operations

- **Server authority.** The client may choose a method and send a provider token, but the server decides the amount, currency and description. Never trust a client-supplied price or status.
- **Provider IDs are opaque.** Store them as strings with generous length, no prefix assumptions and case-sensitive collation. Object ID formats can change between API versions.
- **Money is exact.** Integer minor units plus a currency code; use decimal types only where the currency requires it. Never use binary floating point for an amount.
- **Status is not a boolean.** Provider states are many-valued and may move backward on retry. Keep the provider's raw status alongside a derived internal state.
- **Mode isolation.** A live key must not be reachable from a test process, and test objects must not enter live storage. Assert the mode at startup and tag every record.
- **Secrets stay server-side.** Only the publishable key may reach the client. See `security-secrets` for storage and rotation.
- **Idempotency.** Send a stable idempotency key for each mutating provider call and persist it with the operation.
- **Timeouts and errors.** Translate provider errors into retryable, terminal and indeterminate classes; an indeterminate charge needs reconciliation before a retry.
- **Version pinning.** Pin the provider API version deliberately. At the check date Stripe's documented current version was `2026-11-18.endive`; this changes monthly, so verify it rather than assuming it. Paystack and Flutterwave document their own API generations; confirm which one the account uses.
- **Fees and settlement are accounting data.** Record gross, fee, net, currency, exchange rate and settlement date from the provider, and reconcile against payout reports.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| SDK leaked into domain | Controllers or entities import provider types; a provider switch touches many files | Introduce an adapter and internal types, migrate call sites, keep the SDK in one module |
| Mode confusion | Test key in production or live object in a sandbox database | Fail startup on key-prefix or account mismatch; separate secrets and storage; re-tag records |
| Client-trusted price | A manipulated request changes the amount | Recompute server-side from a product price ID; reject mismatched totals |
| Float money | Rounding drift, off-by-one cents | Store minor units as integers; migrate and verify totals |
| Wrong-region assumption | Method or currency unavailable at checkout | Verify country, currency and method in both modes; add a fallback |
| Fee not recorded | Margin is invisible until reconciliation | Persist provider fee and net; reconcile to payout reports |
| Unpinned API version | Silent behavior change after an SDK or dashboard upgrade | Pin the version, read the changelog, test an upgrade in a sandbox |
| Unbounded retry | Duplicate charges after a timeout | Idempotency key plus reconciliation before retry |
| Migration without ID map | Historic payments cannot be looked up | Keep old IDs and a mapping table; dual-read during cutover |
| Shared keys across modes or services | One leak affects everything | One credential per consumer, mode and environment; rotate |

For an ambiguous charge, never retry blindly. Retrieve the object by idempotency key or stored provider ID, then decide.

## Verification and completion criteria

Run the project's checks and distinguish **passed**, **failed** and **not run**:

- **Sandbox payment:** a test payment succeeds, the provider dashboard shows it, and your record matches amount, currency and status.
- **Decline:** a test decline is stored as a terminal failure without creating a paid order.
- **Refund:** a full or partial refund updates both provider and local records and reconciles to the payout report.
- **Mode guard:** starting the app with the wrong mode's key fails closed, and a test webhook cannot mutate live data.
- **Idempotency:** repeating the same create call returns the same provider object rather than a second charge.
- **Adapter boundary:** searching the domain and persistence layers finds no provider SDK import.
- **Money:** property or unit tests cover rounding, zero-decimal currencies and multi-currency totals.
- **Migration:** stored provider IDs from the old system still resolve, and a rollback path is written.

Complete when the provider decision is justified against the project's countries, methods and volumes; the adapter contract is defined and the SDK is confined; sandbox and live are isolated; money and fees are recorded exactly; and every claim is backed by evidence actually run. A comparison table without a sandbox test is not complete.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `payments` — family entry point for a broad payment redesign.
- `payments-checkout` — intent creation, state machine and pricing integrity; pairs with this skill's provider call.
- `payments-billing` — subscriptions, invoices, refunds and dunning built on the provider.
- `payments-webhooks` — provider event verification and reconciliation.
- `payments-security` — card-data scope, keys, tokenization and test-mode separation.
- `api-design-webhooks` — the generic webhook contract, independent of the gateway.
- `backend`, `backend-resilience`, `database-transactions` — adapter structure, retries and idempotency mechanics.
- `security-secrets` — key storage, rotation and redaction.
- `testing` — sandbox and contract test strategy.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to payment providers at this time. Use the detected gateway's official documentation and the primary sources below; first-party fallback is this skill and its references.

## Sources

- Stripe, *API versioning*, current version `2026-11-18.endive` at check time. https://docs.stripe.com/api-versions — checked 2026-12-08.
- Stripe, *API keys and sandbox versus live mode*. https://docs.stripe.com/keys — checked 2026-12-08.
- Stripe, *Idempotent requests*. https://docs.stripe.com/api/idempotent_requests — checked 2026-12-08.
- Stripe, *Payment Intents lifecycle*. https://docs.stripe.com/payments/paymentintents/lifecycle — checked 2026-12-08.
- Paystack, *Webhooks* (signature scheme and retry behavior). https://paystack.com/docs/payments/webhooks/ — checked 2026-12-08.
- Flutterwave, *Webhooks* (v4). https://developer.flutterwave.com/v4/docs/webhooks — checked 2026-12-08.
- PCI Security Standards Council, *PCI DSS v4.0.1 SAQ A* (card-data scope when payment pages are outsourced). https://listings.pcisecuritystandards.org/documents/PCI-DSS-v4-0-SAQ-A.pdf — checked 2026-12-08.

Provider APIs, versions and regional coverage change frequently. Confirm against the detected account and documentation before making a version-dependent claim. The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Providers](references/providers.md) | Comparing gateways, mapping API/SDK shapes, choosing regional methods, or separating fee and settlement boundaries |
| [Migration](references/migration.md) | Moving between providers, keeping stored references valid, or assessing vendor lock-in |
| [Failure modes](references/failure-modes.md) | A mode mix-up, duplicate charge, money drift or broken adapter needs a cause and recovery |
| [Sources](references/sources.md) | Checking the exact URL, version or date behind a provider claim |
