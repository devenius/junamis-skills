---
name: payments-checkout
description: "Design and review the checkout moment: choosing hosted, embedded or fully server-driven checkout, supporting the right payment methods, handling 3-D Secure and SCA, splitting client and server responsibility, creating the order before charging, and modeling every confirmation UI state. Use when building or debugging a payment page, deciding where the amount and intent live, or when a payment succeeds but the UI or order state disagrees."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: payments
  category: product-integrations
  kind: capability
---

# Payments checkout

Checkout is a distributed state machine disguised as a button. The browser collects an instrument, the server creates an intent with a trusted amount, the provider may demand authentication, and the result arrives asynchronously. Most checkout bugs come from letting the client decide the price, treating the redirect back as proof of payment, or forgetting a state.

## Purpose and activation

Activate when the task is to:

- choose between a provider-hosted page, embedded elements and a custom server-driven flow;
- create a payment intent or checkout session with a server-computed amount and currency;
- support the payment methods the product and region actually need;
- handle 3-D Secure, SCA or a bank redirect without losing the order;
- split responsibility between client and server so the secret never leaks and the amount is never trusted from the browser;
- model the confirmation UI: idle, submitting, requires action, processing, succeeded, failed, retry;
- debug "paid but not fulfilled", "fulfilled but not paid" or a stuck spinner.

Outcome: a checkout mode decision, an intent and order creation contract, an authentication path, and an exhaustive confirmation-state model with tests.

## When not to use

| Concern | Use instead |
|---|---|
| Money representation, lifecycle or reconciliation in general | `payments` |
| Subscriptions, invoices, proration or dunning | `payments-billing` |
| Gateway SDK specifics or provider abstraction | `payments-providers` |
| Card data scope, keys or test/live separation | `payments-security` |
| Webhook signature and event processing | `payments-webhooks`, `api-design-webhooks` |
| General UI components, accessibility or layout | `frontend` and the detected framework skill |
| HTTP API shape and validation | `backend`, `backend-http-api`, `backend-validation` |
| Who may check out or see an order | `authentication-authorization` |
| Atomic order and ledger writes | `database-transactions` |

## Project discovery

Record before recommending:

1. **Provider and version.** Gateway, SDK (client and server), pinned API version, and which checkout products it offers now.
2. **Current mode.** Hosted redirect, embedded elements, or custom fields; and whether card data ever hits your servers.
3. **Currencies and methods.** Presentment currency, country, and required methods (cards, wallets, bank transfer, mobile money, USSD).
4. **Amount authority.** Where the price is read, whether tax and shipping are server-computed, and whether the client can influence it.
5. **Order model.** When the order row is created, its states, and how it links to the provider object.
6. **Confirmation path.** Return URL, webhook, polling, or all three; and which one fulfils.
7. **Authentication.** Whether 3-D Secure or SCA is required in the region, and how the redirect/iframe returns.
8. **UI states.** What the user sees for each outcome, including retry and abandonment.
9. **Constraints.** Accessibility, mobile web, idempotent submit, latency, and the evidence that would prove correctness.

## Workflow

1. **Choose the mode.** Prefer hosted or embedded provider UI unless there is a concrete reason to build custom fields. Weigh PCI scope, control, localization, method coverage and maintenance.
2. **Create the order first.** Persist an order with a server-computed amount, currency, line items and a `pending` status, and an idempotency key, before any provider call.
3. **Create the intent server-side.** Use the order's amount and currency, attach metadata with the order ID, and store the provider object ID on the order.
4. **Return only what the client needs.** Publishable key and a client secret or session ID; never the secret key, and never an amount the client may override.
5. **Collect the instrument.** Hosted page or embedded element; if custom, ensure card data goes directly to the provider, not through your server.
6. **Confirm and authenticate.** Handle `requires_action` by presenting the provider's 3-D Secure or redirect challenge, then resume the same intent.
7. **Never fulfil on the return.** The redirect back is a hint; fulfil on a verified server check or webhook.
8. **Model the confirmation states.** Every transition has a message, a spinner rule, and an exit.
9. **Make submit idempotent.** Disable the button, reuse the order key, and tolerate double clicks and network retries.
10. **Test the unhappy paths.** Decline, 3-D Secure failure, abandoned redirect, duplicate webhook, timeout after success, and retry.
11. **Report.** Mode, intent contract, authentication path, state table, evidence, residual risk.

### Checkout mode decision

| Mode | Choose when | Cost |
|---|---|---|
| Hosted page | Fastest, widest method coverage, least PCI scope | Less control of branding and flow |
| Embedded elements | Branded page, card fields stay provider-hosted | More client integration, still provider UI |
| Fully custom | Rare; a specific UX or method the above cannot give | Highest PCI and maintenance burden |

Default to the lowest-scope option that meets the product's real requirement. "We want it to look custom" is usually satisfiable with embedded elements.

### Client versus server

| Responsibility | Client | Server |
|---|---|---|
| Display price | Yes | Computes it |
| Create order | No | Yes |
| Create intent | No | Yes |
| Know secret key | Never | Yes |
| Collect card data | Provider element only | Never |
| Confirm payment | Yes, with client secret | May also confirm |
| Fulfil order | Never | On verified event |
| Read final status | Hints only | Yes |

### Confirmation UI states

| State | Trigger | UI | Exit |
|---|---|---|---|
| `idle` | Page ready | Pay button enabled | Submit |
| `submitting` | Click | Disabled button, spinner | Response |
| `requires_action` | 3-D Secure or redirect | Provider challenge or redirect | Return |
| `processing` | Async method | Persistent "processing" | Poll or webhook |
| `succeeded` | Verified success | Receipt, clear next step | Done |
| `failed` | Decline or error | Reason plus retry | Retry or change method |
| `canceled` | User backs out | Cart preserved | Retry |
| `unknown` | Timeout or lost response | "We are checking", no double charge | Poll, then support |

Never show `succeeded` from the client result alone; show a "confirming" state until the server verifies.

## Correctness, security and operations

**Correctness.** The amount charged equals the server-computed order total. One order maps to at most one successful charge. Fulfilment is idempotent and keyed by the provider object. Retries reuse the same intent where possible.

**Security.** Keep secret keys server-side. Use provider-hosted fields so card data never touches your server. Validate and authorize the order and its owner on every call. Do not trust a client-sent amount, currency, plan or discount. Verify webhooks over the raw body. Separate test and live. Do not log card data, tokens or personal data.

**Performance.** Create the intent close to when it is used so stale amounts do not linger. Keep the submit path short; enqueue confirmation work. Handle provider latency with timeouts and a clear pending state rather than a second charge.

**Accessibility and UX.** Announce state changes to assistive technology, keep focus in the flow, do not rely on color alone, and make the retry path obvious. Preserve the cart on failure.

**Operations.** Alert on confirmation failures, stuck `processing`, and orders pending beyond a bound. Provide a runbook for "customer says charged but no order". Any capture, refund or manual fulfil is a production action requiring authorization and a target.

**Version-dependence.** Checkout products, method support, 3-D Secure rules and API fields change by provider and version. Verify the pinned version and region.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Client-supplied amount | Discount abuse or wrong charge | Recompute server-side; reject mismatch. |
| Fulfil on redirect | Order shipped, payment failed | Fulfil on verified event; reconcile. |
| Double submit | Two intents or charges | Disable button, one order key, dedupe. |
| Lost `requires_action` | Payment stuck, user confused | Present challenge, resume same intent. |
| Redirect abandoned | Pending order, maybe authorized | Expire, void, or resume. |
| Webhook after timeout | UI says failed, payment succeeded | Poll on `unknown`; never re-charge blindly. |
| Stuck `processing` | Spinner forever | Poll with backoff, expire, support path. |
| Old amount after cart change | Charged the previous total | Recreate intent when the total changes. |
| Secret key in bundle | Full account compromise | Rotate, remove, add a build check. |
| Card data on server | PCI scope explosion | Move to provider elements. |
| Currency mismatch | Displayed and charged differ | Server picks currency; assert equality. |
| Duplicate webhook | Double fulfilment | Idempotent handler by event and object ID. |

## Verification and completion criteria

- intent creation tests: amount and currency come from the order, metadata carries the order ID;
- authentication tests: success, failed 3-D Secure, and abandoned challenge;
- idempotency test: double click and retried request produce one charge;
- confirmation-state test: every state has a reachable exit and no spinner without a timeout;
- fulfilment test: webhook and return-URL race fulfils exactly once;
- tampering test: modified client amount is rejected;
- secret test: no secret key in the client bundle or logs;
- accessibility check: state changes announced, focus managed.

Complete when:

- the mode is chosen with a stated reason and the lowest practical PCI scope;
- the order exists before the intent, with a server-computed total and an idempotency key;
- the client receives only a publishable key and a client secret or session ID;
- 3-D Secure and redirects resume the same intent;
- fulfilment is server-side, verified and idempotent, never on the redirect;
- every confirmation state has a UI, an exit and a timeout;
- retries cannot create a second charge;
- test and live are separated, and no card data reaches your server;
- no provider call or test is reported as run unless it was.

## Related first-party skills

- `payments` — family entry for the money model and lifecycle.
- `payments-billing` — recurring plans and invoices behind the checkout.
- `payments-providers` — gateway-specific checkout APIs.
- `payments-security` — card scope, keys and environment separation.
- `payments-webhooks` — the verified event that fulfils the order.
- `api-design-webhooks`, `api-design-rest` — callback and API contracts.
- `frontend` and the detected framework (`nextjs`) — UI, accessibility and routing.
- `backend`, `backend-http-api`, `backend-validation` — the server endpoints.
- `authentication-authorization` — order ownership and who may pay.
- `database-transactions` — atomic order, payment and ledger writes.
- `testing` — the test strategy the matrix plugs into.

## External recommendations

None. No checkout-related entry exists in `catalog/external-skills.yaml`, and none is bundled. Use official provider documentation and first-party guidance.

## Sources

- Stripe, *API versioning* (current `2026-11-18.endive`), accessed 2026-12-08: https://docs.stripe.com/api-versions
- Stripe, *Payment Intents lifecycle* (states, 3-D Secure, cancellation), accessed 2026-12-08: https://docs.stripe.com/payments/paymentintents/lifecycle
- Stripe, *Idempotent requests*, accessed 2026-12-08: https://docs.stripe.com/api/idempotent_requests
- Stripe, *Integration security guide* (PCI scope, CSP, TLS), accessed 2026-12-08: https://docs.stripe.com/security/guide
- Paystack, *API reference* (transaction initialize and verify; amounts in subunits), accessed 2026-12-08: https://paystack.com/docs/api/
- Flutterwave, *v4 API introduction* (v4.0.0, updated 19 October 2026), accessed 2026-12-08: https://developer.flutterwave.com/v4/api

Version-dependent note: checkout products, 3-D Secure triggering, payment-method support and field names differ by provider, version and region.

## Reference map

| File | Load when |
|---|---|
| [Checkout modes](references/checkout-modes.md) | Choosing hosted, embedded or custom and weighing PCI scope. |
| [Payment methods and 3-D Secure](references/payment-methods-and-3ds.md) | Supporting methods, SCA, challenges and redirects. |
| [Client-server split](references/client-server-split.md) | Deciding what runs where and what the client may see. |
| [Confirmation states](references/confirmation-states.md) | Modeling and testing every UI state and its exit. |
| [Sources](references/sources.md) | Checking a provider or version claim against a dated source. |
