# Confirmation states

An exhaustive UI state model so no spinner is forever and no success is a lie.

## The rule

The client never declares payment. It shows a state derived from what the server and provider have verified, plus a clearly labeled "checking" state when it does not know.

## State table

| State | Entered when | Message | Control | Exit |
|---|---|---|---|---|
| `idle` | Page ready, order editable | "Pay <total>" | Enabled | Submit |
| `validating` | Submit clicked | "Checking your details" | Disabled | Valid or error |
| `submitting` | Intent confirmed | "Processing" | Disabled, spinner | Provider response |
| `requires_action` | Provider asks for 3DS or redirect | Provider challenge | Provider UI | Return |
| `processing` | Async method pending | "We are confirming your payment" | Poll, no resubmit | Poll or webhook |
| `succeeded` | Server verified success | "Payment received" | Receipt, continue | Terminal |
| `failed` | Decline or validation error | Specific, safe reason | Retry, change method | Retry |
| `canceled` | User aborted or returned unpaid | "Payment canceled" | Cart preserved | Retry |
| `unknown` | Timeout or lost response | "We are checking; you will not be charged twice" | Poll, contact | Poll resolves or support |

## Rules per state

- **One spinner per operation.** Disable submit while any request is in flight.
- **Always a timeout.** `processing` and `unknown` poll with backoff and a maximum, then offer support.
- **No success from a redirect.** The return URL sets `processing` or `unknown`, then the server verifies.
- **Preserve the cart** on failure and cancel.
- **Retry reuses the order and intent** where still valid; otherwise creates a new attempt, not a new order.
- **Announce changes** with `aria-live` so assistive technology hears the state.
- **Focus** moves to the status message on transition, back to the first error on failure.
- **Do not rely on color**; use text and an icon.
- **Show the amount and currency** you are charging, from the server.

## The unknown state

This is the most important and most skipped. A timeout after the request may mean the payment succeeded. The correct behavior is:

1. Do not resubmit the charge.
2. Ask the server for the order and intent status.
3. Poll a bounded number of times.
4. If still unknown, show a clear message and a support path with the order reference.
5. Reconcile later and email the outcome.

A user who pays twice because the UI said "failed" is a defect you caused.

## Mapping provider status

Provider statuses vary by product and version. Map them once:

```
requires_*        -> requires_action or idle-with-retry
processing        -> processing
succeeded/paid    -> succeeded (only after server check)
canceled          -> canceled
failed/declined   -> failed
```

Unknown provider statuses map to `unknown` and are logged, never to `succeeded`.

## Recovery flows

| Situation | User action | System action |
|---|---|---|
| Decline | Choose another method | New attempt on the same order |
| 3DS failed | Retry | Resume or recreate intent |
| Abandoned redirect | Return to cart | Expire stale intent, keep order pending |
| Paid twice | Contact support | Detect duplicate, refund |
| Paid but not fulfilled | Contact support | Replay event, fulfil once |
| Webhook late | Wait | Poll, then reconcile |

## Accessibility checklist

- Status messages in a live region.
- Focus management on state change.
- Errors associated with inputs.
- Keyboard-operable provider challenge where possible.
- Sufficient contrast and no color-only meaning.
- No time limit without an extension where a challenge requires one.

## Tests

- Every state reachable and every state has an exit.
- Double click yields one charge.
- Timeout yields `unknown`, then resolves without a second charge.
- Redirect return unpaid yields `canceled`, not `succeeded`.
- 3DS failure yields `failed` with a retry.
- Screen-reader announcement on transition.
