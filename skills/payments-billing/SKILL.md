---
name: payments-billing
description: "Design and review recurring revenue: subscription and plan models, price catalogs, proration, invoice finalization, dunning and involuntary churn, tax boundaries, entitlement mapping and metered usage. Use when adding or auditing subscriptions, changing plans or prices, reconciling invoices to access, handling failed renewals, or deciding what the billing provider owns versus your application."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: payments
  category: product-integrations
  kind: capability
---

# Payments billing

A subscription is not a row with an expiry date. It is a contract that produces invoices, and invoices produce access. The hard part is keeping the price the customer agreed to, the invoice the provider generated, the money actually collected and the entitlement the product grants all consistent through upgrades, proration, failed cards, refunds and cancellation.

## Purpose and activation

Activate when the task is to:

- model plans, prices, billing intervals and the catalog that customers subscribe to;
- decide what happens on upgrade, downgrade, seat change, pause or cancellation, including proration;
- finalize invoices and keep them consistent with payments, credits and refunds;
- design dunning for failed renewals without silently cutting off or over-granting access;
- map subscriptions and invoices to product entitlements;
- meter usage and bill it without double counting or unbounded surprise.
- set where tax is calculated and who owns the legal determination;
- reconcile a provider's billing objects with your own access database.

Outcome: a subscription and price model, a proration and invoice policy, a dunning and entitlement policy, a usage-metering contract, and tests that prove access matches paid state.

## When not to use

| Concern | Use instead |
|---|---|
| One-off payment, intent or checkout UI | `payments-checkout` |
| Webhook signature and delivery mechanics | `payments-webhooks`, `api-design-webhooks` |
| Gateway SDK or provider abstraction | `payments-providers` |
| Key handling, PCI scope, test versus live | `payments-security` |
| Money representation and rounding | `payments`, `payments` money-model reference |
| Who may change a plan or view an invoice | `authentication-authorization` |
| Atomic invoice and ledger writes | `database-transactions` |
| Legal or tax advice | The compliance owner; this skill only sets boundaries |
| Email delivery for dunning | The messaging or email integration skill |

## Project discovery

Record before changing anything:

1. **Provider billing model.** Which provider (Stripe Billing, Paystack plans, Flutterwave payment plans, or in-house), which API version, and whether it owns subscriptions, invoices or only charges.
2. **Catalog.** Plans, prices, intervals, currencies, trials, one-time versus recurring, and whether prices are immutable or edited in place.
3. **Source of truth.** Whether entitlement comes from the provider's subscription status, your invoice table, or a manual admin flag, and how they diverge.
4. **Proration policy.** Immediate proration, next-cycle change, credit, or seat-based quantity, and who computes it.
5. **Invoice lifecycle.** Draft, open, paid, void, uncollectible, refunded, and how payment attempts attach.
6. **Dunning.** Retry schedule, grace period, emails, and exactly when access is reduced.
7. **Entitlements.** What each plan grants, how it is stored, cached and expired, and how a downgrade removes features.
8. **Metering.** What is counted, where counters live, aggregation window, idempotency, and how usage becomes an invoice line.
9. **Tax.** Who calculates it, where registration exists, and what is stored on the invoice.
10. **Acceptance.** Revenue recognition constraints, refund policy, support load, and the evidence that would prove access equals paid state.

## Workflow

1. **Draw the contract.** For each plan, write what the customer pays, how often, in which currency, and what they get. Separate the commercial offer from the technical price object.
2. **Model the catalog.** Prefer immutable price records referenced by subscriptions. Changing a price in place rewrites history and breaks invoices that already reference it.
3. **Choose the source of truth.** The provider is authoritative for invoices and payment status; your database is authoritative for entitlements derived from them. Record the mapping in one place.
4. **Define the subscription lifecycle.** Trialing, active, past due, unpaid, paused, canceled, expired. State which transitions grant or revoke access.
5. **Decide proration explicitly.** For every change (upgrade, downgrade, seat delta, interval change), state whether it credits, charges, defers to next cycle, or is disallowed, and whether the provider or you compute it.
6. **Design invoices.** Line items, discounts, tax, credits, rounding, and the link to the payment that settles them. An invoice is an accounting document, not just a UI.
7. **Design dunning.** Retry schedule with backoff, customer communication, grace period, and the exact point access changes. Distinguish a soft decline from a hard one where the provider exposes it.
8. **Map entitlements.** Derive access from subscription and invoice state through a deterministic function. Store the result with a source event and an expiry so a missed webhook does not grant forever.
9. **Meter usage.** Ingest events idempotently, aggregate per billing period, cap or alert on anomalies, and produce the invoice line from a reconciled total.
10. **Bound tax.** Record the customer's location evidence, the tax computed, the rate source and the exemption. Do not encode a jurisdiction's rules from memory.
11. **Test the transitions.** Upgrade mid-cycle, downgrade with credit, failed renewal, recovery after dunning, refund, cancel-at-period-end, and a duplicate webhook.
12. **Report.** Model, source of truth, proration policy, dunning policy, entitlement function, evidence, residual risk.

### Price and plan rules

| Rule | Reason |
|---|---|
| Prices are immutable; archive instead of edit | Invoices and subscriptions reference the exact price charged. |
| Store amount in minor units with currency and interval | Prevents unit and cadence bugs. |
| One price per currency and interval | Avoids ambiguous conversion at charge time. |
| Version the catalog | Sales, trials and legacy customers may sit on old prices. |
| Quantities are explicit | Seat-based billing needs a quantity field, not repeated line items. |

### Subscription states

| State | Access | Billing |
|---|---|---|
| `trialing` | Yes, if the trial grants it | No charge until trial end |
| `active` | Yes | Renews on schedule |
| `past_due` | Policy-defined grace | Payment retrying |
| `unpaid` | Usually no | Exhausted retries |
| `paused` | Policy-defined | No charge |
| `canceled` | Until period end or immediate | No renewal |
| `expired` | No | Ended |

Map provider strings to these states in one adapter. Providers rename and add states; do not scatter their strings across the code.

### Proration decision table

| Change | Common default | Trade-off |
|---|---|---|
| Upgrade mid-cycle | Charge prorated difference now | Immediate value, immediate charge |
| Downgrade mid-cycle | Credit, applied next cycle | Avoids refunds, delays the benefit |
| Seat increase | Prorate for remaining period | Fair, but invoice noise |
| Seat decrease | Credit next cycle | Prevents abuse by add-drop |
| Interval change | Defer to period end | Cleaner invoices |
| Cancel at period end | No proration | Customer keeps what they paid for |
| Cancel immediately | Prorate refund | Support and fraud risk |

Whatever you choose, make it explicit and consistent, and test it at a period boundary and in a short month.

### Dunning policy

- Retry on a documented schedule with backoff; do not hammer a hard decline.
- Tell the customer what failed and how to fix it before reducing access.
- Grant a grace period only if the product can tolerate the loss; record who bears it.
- Reduce entitlements at a defined step, not on the first failure.
- Restore immediately when payment recovers, and reconcile any invoice that was already marked unpaid.
- Handle a payment that succeeds after write-off: apply credit or refund, do not double-grant.

### Entitlement mapping

Define `entitlements(subscription, invoice) -> set` as a pure function with a source event and a validity window. Store the computed result. On any billing event, recompute; on a schedule, expire stale grants. Never let the UI decide access from a button click.

## Correctness, security and operations

**Correctness.** An invoice and the access it bought must agree. Proration must sum to the amounts actually charged and credited. Metered totals must be reproducible from raw events. A refund must adjust entitlement or a credit balance consciously.

**Security.** Billing state is high-value: enforce authorization on plan changes, invoice views and refunds. Never trust a client-sent price or plan ID; resolve it server-side. Keep provider keys server-side. Do not log full payment details. Test and live billing data must be isolated.

**Performance.** Entitlement checks are on every request; cache with a short TTL and an event-driven invalidation. Usage aggregation should be incremental, not a full scan per request. Invoice generation is a batch job with idempotent checkpoints.

**Operations.** Reconcile subscriptions and invoices against the provider on a schedule. Alert on invoices stuck open, dunning backlog, entitlement grants without a paid source, and usage spikes. Plan changes and refunds are production financial actions: require authorization, a named target and an audit trail.

**Version-dependence.** Provider billing objects, proration defaults, tax engines and dunning features change by API version. Read the pinned version and the dashboard configuration rather than assuming a default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Entitlement from a stale flag | Access after cancellation, or loss after payment | Recompute from provider state; add expiry and a scheduled reconcile. |
| Editing a price in place | Old invoices change or fail to reproduce | Immutable prices; archive and create a new one. |
| Proration mismatch | Invoice differs from the quote shown | Compute with the same engine as the provider; test boundaries. |
| Double-billing a retry | Two invoices or charges for one period | Idempotent invoice creation keyed by subscription and period. |
| Dunning never ends | Infinite retries, support load | Bounded retries, terminal unpaid state, clear messaging. |
| Access cut on first decline | Involuntary churn spike | Grace period with a defined end and communication. |
| Restore after write-off | Double grant or double charge | Match the payment to the invoice; credit, do not re-grant. |
| Usage double count | Inflated invoice | Idempotent event IDs; aggregate from deduplicated events. |
| Usage unbounded | Surprise bill or outage | Caps, alerts and a documented overage policy. |
| Tax computed by hand | Wrong or missing tax, audit risk | Use a maintained engine; store evidence and rates. |
| Entitlement drift | Features on free plan | Scheduled reconciliation and a drift alert. |
| Destructive production action | Live refund or plan change mid-debug | Stop; require authorization, target and rollback. |

Recovery: snapshot the subscription, invoice and entitlement rows and the provider objects before changing anything. Reconcile first, then correct with linked entries. Never edit historical invoices to make a test pass.

## Verification and completion criteria

Use project-native checks and record commands and environment:

- transition tests: trial to active, upgrade, downgrade with credit, cancel at period end, immediate cancel;
- dunning tests: soft decline recovery, hard decline to unpaid, restore after payment;
- entitlement tests: paid grants, canceled revokes at the right time, refund adjusts, stale grant expires;
- metering tests: duplicate event ignored, aggregation matches raw events, cap enforced;
- invoice tests: proration at a month boundary, discount and tax ordering, rounding sums to total;
- reconciliation test: seeded divergence between provider subscription and local entitlement is detected;
- isolation test: no live key or customer data in the test environment.

Complete when:

- plans and prices are immutable, versioned and currency- and interval-explicit;
- the source of truth for payment status and for entitlements is named, and the mapping is one function;
- every subscription transition states its access effect and its billing effect;
- proration is explicit per change type and tested at boundaries;
- dunning has a bounded schedule, customer communication and a defined access step;
- entitlements are derived, stored with a source and expiry, and reconciled;
- metered usage is idempotent, reproducible and bounded;
- tax is computed by a maintained engine with stored evidence, and legal questions are deferred;
- no provider call or test is reported as run unless it was.

## Related first-party skills

- `payments` — family entry for the money model and lifecycle.
- `payments-checkout` — initial purchase, payment methods and 3-D Secure.
- `payments-webhooks` — invoice and subscription events, ordering and replay.
- `payments-providers` — gateway-specific billing APIs and abstraction.
- `payments-security` — keys, PCI scope and environment separation.
- `api-design-webhooks` — webhook transport contract.
- `backend`, `backend-resilience`, `backend-data-access` — handler, retry and persistence seams.
- `database-transactions` — atomic invoice, ledger and entitlement writes.
- `authentication-authorization` — who can change a plan, view an invoice or refund.
- `security` — threat framing for billing data.
- `observability` — billing metrics, traces and alerting.
- `testing` — the strategy the matrix plugs into.

## External recommendations

None. `catalog/external-skills.yaml` has no billing entry, and none is bundled. Use official provider billing documentation and first-party guidance.

## Sources

- Stripe, *API versioning* (current `2026-11-18.endive`), accessed 2026-12-08: https://docs.stripe.com/api-versions
- Stripe, *Billing* documentation, accessed 2026-12-08: https://docs.stripe.com/billing
- Stripe, *Idempotent requests*, accessed 2026-12-08: https://docs.stripe.com/api/idempotent_requests
- Paystack, *API reference* (plans and subscriptions; amounts in subunits), accessed 2026-12-08: https://paystack.com/docs/api/
- Flutterwave, *v4 API introduction* (v4.0.0, updated 19 October 2026), accessed 2026-12-08: https://developer.flutterwave.com/v4/api

Version-dependent note: billing object shapes, proration defaults and tax features change with provider versions. Verify the pinned API version and dashboard settings.

## Reference map

| File | Load when |
|---|---|
| [Subscriptions](references/subscriptions.md) | Modeling plans, prices, lifecycle and proration. |
| [Invoices and dunning](references/invoices-and-dunning.md) | Finalizing invoices, retries and involuntary churn. |
| [Entitlements and usage](references/entitlements-and-usage.md) | Mapping billing state to access and billing metered usage. |
| [Tax boundaries](references/tax-boundaries.md) | Deciding where tax is computed and what to store. |
| [Sources](references/sources.md) | Checking a provider or version claim against a dated source. |
