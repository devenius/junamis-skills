# Subscriptions

Plans, prices, lifecycle and proration.

## Catalog model

| Entity | Holds | Notes |
|---|---|---|
| Product | What is sold, independent of price | Do not put price here. |
| Plan | The commercial tier and its entitlements | Marketing name, feature set. |
| Price | Amount, currency, interval, trial, usage type | Immutable; versioned. |
| Subscription | Customer, price reference, quantity, state, period | Points at exactly one price at a time. |
| Subscription item | A line in a multi-product subscription | One price and quantity each. |

Rules:

- Prices are immutable. To change a price, create a new one and archive the old; existing subscriptions keep their reference.
- A price carries `(amount, currency, interval, interval_count)`. Never infer the interval from the plan name.
- Trials are a property of the subscription or the price, not a boolean on the user row.
- Support multiple currencies by creating one price per currency, not by converting at charge time.

## Lifecycle

```
trialing -> active -> past_due -> unpaid -> canceled/expired
              |         |
              +--> paused <+
              |
              +--> canceled (at period end or immediately)
```

| Transition | Access effect | Billing effect |
|---|---|---|
| Trial ends, payment succeeds | Keep | First invoice paid |
| Renewal succeeds | Keep | New period |
| Renewal fails | Grace, then reduce | Retry via dunning |
| Dunning exhausts | Revoke | Invoice unpaid or written off |
| Payment recovers | Restore | Invoice paid, credit any overpayment |
| Upgrade | Keep or expand | Prorated charge |
| Downgrade | Reduce at a defined time | Credit or next-cycle |
| Cancel at period end | Keep until end | No renewal |
| Cancel now | Revoke | Optional proration |
| Pause | Policy-defined | No charge |

Provider state names differ and change. Keep one adapter that maps them to this small set.

## Periods and anchors

- A billing period is `[start, end)` with an anchor (signup day, first of month, or anniversary).
- Month-end anchors are ambiguous: a subscription on the 31st needs a rule for February. Choose and document it.
- Time zones matter: use the provider's billing time zone consistently.
- Trial-to-paid, timezone and leap-day handling are common off-by-one sources; test them.

## Proration

Proration converts "what was paid for the rest of the period" into a credit and "what the new thing costs for the rest of the period" into a charge.

Compute with the same rounding and day-count convention as the party that issues the invoice. If the provider computes proration, do not recompute a different number for the UI.

```
remaining_ratio = remaining_seconds / period_seconds
credit  = old_price * quantity * remaining_ratio
charge  = new_price * quantity * remaining_ratio
net     = charge - credit
```

Decide:

1. **Timing:** charge now, or apply at next renewal.
2. **Direction:** upgrades charge now, downgrades credit next cycle is a common default.
3. **Seat deltas:** prorate increases, credit decreases, to prevent add-drop abuse.
4. **Failure:** if the prorated charge fails, does the plan change still apply? Usually not until paid, or apply with a past-due invoice.

## Quantity and seats

- Store quantity explicitly; do not create one line item per seat.
- Enforce a minimum and maximum.
- Reconcile seats against the product's own membership table; the provider is not the seat authority.
- On downgrade below current seats, decide which members lose access and communicate it.

## Pause, cancel and reactivation

- Pause stops billing but may keep access; state which.
- Cancel-at-period-end keeps access until `period_end`; immediate cancel revokes and may refund.
- Reactivation mid-cancel usually resumes the same subscription; if the provider creates a new one, migrate entitlements carefully.
- Win-back pricing is a new subscription with its own price, not an edited old one.

## Multi-product subscriptions

A subscription can contain several items with different intervals. Invoice each item on its own schedule or force one interval; do not silently mix. Provider support varies by version.

## Tests

- Upgrade, then downgrade, then upgrade again within one period; the net charged equals the net value received.
- Change on the first day, last day and at a month boundary.
- Trial ending on a weekend or leap day.
- Quantity change with a failed prorated payment.
- Cancel and reactivate before period end; exactly one active subscription.
- Duplicate lifecycle webhook; state changes once.
