# Invoices and dunning

Invoices are accounting documents; dunning is the policy that keeps or drops access when they go unpaid.

## Invoice lifecycle

| State | Meaning | Allowed next |
|---|---|---|
| `draft` | Editable, not owed | Open, void |
| `open` | Owed, payment attempts allowed | Paid, void, uncollectible |
| `paid` | Settled | Refund (separate object) |
| `void` | Canceled before payment | Terminal |
| `uncollectible` | Written off after dunning | Terminal, or paid later with care |
| `refunded` | Money returned | Terminal |

Rules:

- Finalizing an invoice freezes its lines. Editing after finalization requires void and reissue.
- One invoice per subscription period is a good default; it makes idempotent creation easy.
- An invoice line references a price or a usage total, never a free-form amount typed by the client.
- Store subtotal, discount, tax, total, amount paid and amount remaining separately.
- Round line items, then sum; or sum, then round once. Pick one and test that lines equal the total.
- Attach every payment attempt to the invoice; do not create a second invoice to retry.

## Credits and adjustments

- Customer credit balance is a ledger, not a mutable number in a UI.
- Apply credit before charging; record which invoice consumed it.
- A refund is a return of money, a credit is a balance toward future invoices, and a write-off is an accounting decision. Do not conflate them.
- Negative invoices (credit notes) need their own document and tax treatment.

## Dunning

Dunning is a sequence, not a single retry.

1. **Detect** a failed payment on an open invoice.
2. **Classify** if the provider exposes a decline reason. Soft (insufficient funds, temporary) differ from hard (stolen card, closed account). Do not retry a hard decline blindly.
3. **Notify** the customer with what failed and a secure way to update the payment method.
4. **Retry** on a bounded schedule with backoff, typically over days, aligned to paydays if known.
5. **Grace** access for a defined window if the product can bear it.
6. **Reduce** entitlements at a named step, then revoke.
7. **Terminate** at a terminal `unpaid` state; stop retrying.
8. **Recover** if payment later succeeds: restore access, mark the invoice paid, credit or refund any overpayment.

| Decision | Default | Risk if wrong |
|---|---|---|
| Retry count and spacing | 3-4 over two weeks | Too few: churn; too many: cost and support. |
| Grace period | Days, not weeks | Too long: free service; too short: churn. |
| Access reduction step | After first retries fail | Cutting on the first decline loses recoverable revenue. |
| Card updater | Use provider account updater if offered | Missed recovery. |
| Hard-decline handling | Stop, require a new method | Fraud and wasted retries. |
| Communication | Email plus in-app | Silent revocation causes support spikes. |

## Involuntary churn

Most failed renewals are recoverable. Reduce involuntary churn with:

- card updater or network token updates where the provider supports them;
- retries timed to common paydays;
- clear, timely, non-alarming messaging with a direct update link;
- a short grace period with a countdown;
- a final warning before revocation;
- a win-back path after termination that does not double-grant.

## Idempotency

- Invoice creation keyed by `(subscription_id, period_start)`.
- Payment attempts keyed by `(invoice_id, attempt_number)` with a provider idempotency key.
- Dunning steps keyed by `(invoice_id, step)` so a replayed job does not send a second email or retry.

## Reconciliation

- Every open invoice has an owner and an age.
- Paid invoices match a provider payment.
- Uncollectible invoices are reviewed, not forgotten.
- A subscription marked active must have a paid current-period invoice or an explicit grace record.
- Alert on invoices open beyond a threshold, dunning backlog growth and recovery after write-off.

## Tests

- Successful first attempt.
- Soft decline, then recovery.
- Hard decline, immediate new-method requirement.
- Exhausted retries, revocation, then late payment recovery.
- Duplicate webhook for `invoice.paid`; one paid state, one email.
- Refund after paid; invoice and entitlement both reflect it.
- Prorated invoice that is partially paid by credit.
