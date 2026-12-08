# Payment methods and 3-D Secure

Supporting the right instruments and surviving the authentication challenge.

## Method inventory

For each method, record:

| Attribute | Why |
|---|---|
| Availability by country and currency | A method shown where it cannot work is a broken checkout. |
| Flow | Immediate, redirect, async settlement, or QR/USSD. |
| Confirmation | Some settle instantly, some take days. |
| Refundability and window | Not every instant method is refundable the same way. |
| Dispute behavior | Bank transfers and wallets differ from cards. |
| Amount limits | Minimum and maximum per provider. |
| Recurring support | Whether it can be saved or charged again. |

Common families: cards, wallets (Apple Pay, Google Pay, Link, OPay), bank transfers and direct debit, mobile money, USSD, QR, and buy-now-pay-later. Exact support is provider- and region-specific; check the provider's list rather than assuming.

## 3-D Secure and SCA

3-D Secure (3DS) adds an authentication step, often a bank challenge. Strong Customer Authentication (SCA) regulations in some regions require it for many card payments.

Lifecycle:

1. Server creates the intent.
2. Client confirms with the payment method.
3. Provider returns a status meaning "the customer must act".
4. Client presents the provider's challenge (iframe, modal, or full redirect).
5. The customer authenticates or fails.
6. The client resumes or the provider notifies the server.
7. The intent moves to succeeded, failed or back to a retry state.

Rules:

- Always handle the "requires action" status; ignoring it strands payments.
- Return to the same order and intent, not a fresh one.
- A failed authentication is not a successful payment; show the reason and allow retry.
- The redirect return is still a hint; verify on the server.
- Test both the frictionless and challenged paths, and the abandoned challenge.
- Exemptions and liability shift are provider and regulation details; do not assume you have them.

## Redirect and async handling

Some methods leave your site entirely:

- Persist the pending order and intent before redirecting.
- Use a return URL that identifies the order, not an amount.
- On return, show "confirming" and poll or wait for the webhook.
- Handle the user returning without paying, paying twice, or closing the tab.
- For async settlement, do not fulfil until the provider reports final success.

## Saved methods and mandates

- Tokenize through the provider; store a token and display metadata, never the card.
- Record consent and mandate text for recurring charges.
- Respect revocation and expiry.
- Use the provider's card updater where available.

## Failure reasons

Map provider decline codes to a small customer-facing set:

| Category | Example | Message |
|---|---|---|
| Do not retry the same card | Stolen, closed account | "Use a different payment method." |
| Retry later | Insufficient funds, processing error | "Try again or use another method." |
| Needs action | Authentication failed | "Authentication failed; try again." |
| Configuration error | Invalid key, currency unsupported | Generic message; alert the team. |

Never surface raw provider codes to customers, and never blame the customer for a configuration bug.

## Test matrix

- Each supported method: success path.
- Card: frictionless 3DS, challenged 3DS, failed 3DS.
- Redirect method: complete, cancel, abandon, and return without payment.
- Async method: pending then success, pending then failure.
- Declines: soft and hard.
- Saved method: reuse, revoked, expired.
- Currency and country where a method is unsupported: it is not offered.
