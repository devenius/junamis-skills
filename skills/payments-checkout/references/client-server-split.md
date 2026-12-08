# Client-server split

What the browser may decide, what only the server may decide, and how they meet.

## The rule

The client is untrusted for anything that affects money or access. It may display, collect an instrument through provider fields, and request an action. The server decides the price, creates the order and intent, authorizes the user, and fulfils.

## Responsibility table

| Concern | Client | Server | Provider |
|---|---|---|---|
| Render price | Display only | Compute | Stores on intent |
| Cart and quantity | Edit | Validate and recompute | No |
| Create order | Request | Yes | No |
| Create intent | No | Yes | Yes |
| Secret key | Never | Holds | Verifies |
| Publishable key | Holds | Provides | Issues |
| Card data | Provider element | Never | Collects |
| Confirm | Triggers | May also | Processes |
| 3DS challenge | Presents | No | Hosts |
| Final status | Hint | Verifies | Authoritative |
| Fulfil | Never | Idempotently | No |

## The order-first flow

```
client: submit cart
server: validate user, recompute total, create order (pending) + idempotency key
server: create intent with order total, store provider id
server: return {orderId, clientSecret, publishableKey}
client: mount provider element, confirm
provider: may require action -> client presents -> resume
provider: emits result -> webhook and/or return
server: verify, fulfil once, mark order paid
client: poll or receive status, show final state
```

The order exists before the charge, so a payment can always be matched to something. The intent carries the order ID in metadata so a webhook can find it.

## What may cross the wire

Allowed to the client:

- publishable key;
- client secret or session ID, scoped to one payment;
- order ID, display total and currency;
- allowed payment methods and saved-method metadata (brand, last four, expiry).

Never to the client:

- secret or restricted keys;
- webhook signing secret;
- another user's order or customer details;
- raw card data or tokens you should not hold;
- internal fraud signals you do not intend to expose.

## Idempotency

- Server generates the key from the logical operation, for example `order:<id>:create`.
- Persist the key and the result; a retried submit returns the same order and intent.
- The client disables the button on submit, but the server must not rely on it.
- A network timeout is ambiguous: the client asks the server, it does not create a new charge.

## Authorization

- Every order endpoint checks that the authenticated user owns the order.
- Price and plan are resolved from server data, never from the request body.
- Admin or support actions (capture, refund, fulfil) have their own authorization and audit.

## Error contract

Return stable, non-leaky errors:

| Case | HTTP | Body |
|---|---|---|
| Invalid cart | 400 | Field-level validation |
| Not the owner | 403 or 404 | Do not reveal existence |
| Provider decline | 200/402 with a safe reason | Customer-facing category |
| Provider unavailable | 503 | Retryable message |
| Duplicate submit | 200 | The existing order and intent |

Do not return raw provider errors, stack traces, or keys.

## Logging and privacy

Log order ID, intent ID, state transitions and a correlation ID. Do not log client secrets, authorization headers, card data or full personal data. Redact at the boundary.

## Tests

- Tampered amount or currency rejected.
- Double submit returns one order and one charge.
- Another user cannot read or confirm the order.
- Timeout after provider success does not create a second charge.
- 3DS return resumes the same intent.
- Return URL without payment shows pending, not paid.
