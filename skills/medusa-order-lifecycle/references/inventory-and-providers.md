# Inventory and providers

## When to load this reference

Load when reservations are created or released incorrectly, when stock availability disagrees between storefront and checkout, or when implementing a payment or fulfillment provider.

## Inventory records

| Record | Meaning |
|---|---|
| `InventoryItem` | Stock-kept item linked to a variant; `requires_shipping`, optional unit of measure |
| `InventoryLevel` | Per location: `stocked_quantity`, `reserved_quantity`, `incoming_quantity` |
| `ReservationItem` | A hold at a location for an order or a custom purpose |
| `StockLocation` | Physical or logical location, linked to sales channels |

Availability is `stocked_quantity - reserved_quantity` plus policy (backorder, allow-negative). `incoming_quantity` does not change availability.

## Reservation lifecycle

| Moment | Effect |
|---|---|
| Order placed | Reservation items created for ordered inventory items at the location tied to the order's sales channel |
| Fulfillment | Reserved quantity is consumed by the outbound shipment |
| Cancellation | Reservations released |
| Completion failure | Compensation releases what the failed flow reserved |
| Return received | Stock increases only for received, non-damaged goods |
| Custom reservation (for example tickets) | Explicitly released or expired by the application |

Rules:

- Release by reservation ID, once.
- Never release a reservation you did not create.
- Reservation leakage from abandoned carts is an operational issue: add expiry and audit.
- Fractional quantities apply to inventory levels, reservations and kits; cart line quantities are whole numbers.
- Oversell policy must be explicit: reject, backorder or allow negative.

## Provider interfaces

### Payment provider

A payment provider is a module whose main service extends `AbstractPaymentProvider` from `@medusajs/framework/utils`. Each service is registered as a provider. The provider handles:

- session creation and authorization;
- capture, refund and cancellation;
- webhook processing and status mapping;
- provider `data` round-tripping.

Key facts:

- `pp_system` is a placeholder provider (cash-on-delivery-like), not a real processor.
- Providers are enabled per region.
- Provider IDs have the form `pp_{identifier}_{id}`.
- Removing a provider from config disables its record; it does not delete it.

Provider design rules:

- Verify webhook signatures over the raw body.
- Make capture and refund idempotent with provider keys.
- Never log secrets, tokens or card data.
- Map provider states into a small internal model.
- Return the provider reference and amount, and store them unchanged.
- Treat a timeout as unknown: query the provider before retrying.

### Fulfillment provider

A fulfillment provider supplies shipping options and performs fulfillment for a location. It receives item and address data and returns labels, tracking and provider data.

Provider design rules:

- Validate the shipping option and service zone before offering it.
- Make fulfillment idempotent; a retried call must not create a second label.
- Return serializable `data` without secrets.
- Handle provider rejection as a failed state, not a silent success.
- Keep provider calls outside long database transactions.

## Correctness and operations

- Test with a sandbox or test provider; never claim a live payment or shipment ran.
- Reconcile reservations against order lines daily.
- Alert on negative availability and on reservations older than their expected lifetime.
- Monitor provider error rates, webhook backlog and refund failures.
- Pin provider SDK and API versions; behavior changes.

## Failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Reservation leak | Stock held with no active order | Expire and release; audit |
| Double release | Availability inflated | Release once by ID |
| Over-reservation | Negative availability | Enforce availability check and policy |
| Provider timeout treated as success | Order fulfilled without shipment | Query provider; idempotent retry |
| Unverified webhook | Forged state change | Verify, dedupe, fetch current object |
| Data lost between calls | Cannot capture or refund | Persist provider `data` |
| Provider disabled | Checkout rejects the session | Re-enable in region or use another provider |
| Secret in logs | Credential leak | Redact; rotate |

## Verification

- Place an order: assert reservations and reduced availability.
- Cancel it: assert release exactly once.
- Fail completion after authorization: assert no leaked reservation or payment.
- Fulfill: assert reservations consumed.
- Provider sandbox: authorize, capture, refund, and a rejected call; assert mapped states.
- Retry each provider call: assert one effect.
