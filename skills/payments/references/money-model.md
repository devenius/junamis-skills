# Money model

How to represent, compute and move amounts without losing or inventing money.

## The unit of account

Store every monetary value as a pair:

- `amount`: a signed or unsigned integer in the currency's minor unit (cents, kobo, pesewa, satang);
- `currency`: an ISO 4217 code, uppercase, validated against a known list.

Never store a bare number. A price of `1000` is meaningless until it is `1000 NGN` or `1000 JPY`. Never store money as a floating-point number; binary floats cannot represent `0.10` exactly and repeated arithmetic drifts.

## Currency exponents

The minor-unit exponent is a property of the currency, not a constant:

| Exponent | Examples | Meaning |
|---|---|---|
| 0 | JPY, KRW, VND, XOF | The "minor unit" equals the major unit. |
| 2 | USD, EUR, GBP, NGN, GHS, KES | 100 minor units per major unit. |
| 3 | KWD, BHD, JOD | 1000 minor units per major unit. |
| Other | Some historical and special cases | Read from maintained ISO 4217 data. |

Consequences:

- Formatting divides by `10^exponent`; a hard-coded `/100` is wrong for JPY.
- A gateway may still require `amount * 100` for a zero-decimal currency. Paystack documents that XOF must be multiplied by 100 even though it has no subunit, and ignores any fractional part. Follow the gateway's documented rule, not your own.
- Rounding to a minor unit depends on the exponent. Round-half-to-even is a common default but the business decides.

## Rounding

Rounding is a business rule, not a language default.

1. **Name the boundary.** Each place that rounds (line-item tax, invoice total, proration, FX conversion, refund split) is a boundary.
2. **Round once at each boundary, then carry the rounded value.** Do not round the same value repeatedly.
3. **Use integer arithmetic** or a decimal type with an explicit scale. `Math.round` on floats inherits float error.
4. **Distribute remainders deterministically.** When splitting an amount into parts (tax per line, refund per item), allocate the remainder by a documented rule so the parts sum to the whole.
5. **Record the rounding difference.** A ledger line for the residual is better than a silent cent.

## Presentment versus settlement

- **Presentment currency** is what the customer is charged and sees.
- **Settlement currency** is what the provider pays out, possibly after conversion.
- **Ledger currency** is what your accounting uses.

Store all three when they differ, plus the rate and its source and timestamp. A payment can succeed in one currency and reconcile differently in another. Never derive the payout by assuming the rate at charge time still holds.

## Multi-currency rules

- A price list entry is per currency; do not convert at display time and expect the charge to match.
- Keep a currency per amount, per refund and per payout.
- When comparing two amounts, compare `(amount, currency)`. Equal numbers in different currencies are not equal.
- Some gateways restrict which currencies a country or payment method supports. Check the provider's supported-currency list rather than assuming parity.

## Common defects

| Defect | Consequence | Fix |
|---|---|---|
| Float column or float math | Cent drift, failed reconciliation | Integer minor units or exact decimal. |
| `/100` everywhere | JPY 100x too large | Exponent from ISO 4217 data. |
| Amount without currency | Wrong charge after a currency switch | Composite type or two columns, always together. |
| Rounding at each line and again at total | Total differs from sum of lines | Round once per boundary, carry the value. |
| Client sends the amount | Price tampering | Server recomputes from the catalog. |
| Currency from the client | Charged in an unintended currency | Server chooses from the price entry. |
| Mixing test and live currencies or keys | Fake data in production | Environment-scoped configuration. |

## Ledger shape

A minimal double-entry ledger makes reconciliation possible:

| Field | Purpose |
|---|---|
| `entry_id` | Unique, immutable. |
| `account` | Customer receivable, provider clearing, revenue, tax payable, refunds. |
| `amount` | Integer minor units, signed. |
| `currency` | ISO 4217. |
| `source_type`, `source_id` | The payment, refund, fee or payout that caused it. |
| `provider_event_id` | The verified event, when applicable. |
| `created_at` | Immutable timestamp. |

Debits equal credits per transaction. The provider clearing account should converge to what the provider actually holds, which is what reconciliation checks.
