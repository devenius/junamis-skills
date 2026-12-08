# Checkout modes

Hosted, embedded, or fully custom, and the PCI scope each implies.

## Comparison

| Mode | Card data touches you | Control | Method coverage | Effort |
|---|---|---|---|---|
| Provider-hosted page (redirect) | No | Low-medium | Usually widest | Low |
| Embedded elements / hosted fields | No | Medium-high | Provider-dependent | Medium |
| Custom form posting to provider | Depends on how fields are built | High | You integrate each method | High |
| Custom form posting to your server | Yes | Highest | You build everything | Highest, and a PCI burden |

The default should be the lowest-scope mode that meets the real requirement. Branding, localization and layout are usually achievable with embedded elements. Only a genuine capability gap justifies custom card handling, and then only with a PCI owner involved.

## Hosted page

Flow: server creates a session with amount, currency, line items and success/cancel URLs; the browser redirects; the provider collects payment; the browser returns; the server verifies.

Strengths: fastest to ship, methods maintained by the provider, minimal PCI scope, localization often included.

Watch:

- Create the session server-side from the order, never from client prices.
- Treat the return URL as a hint; verify server-side.
- Set an expiry so abandoned sessions do not linger.
- Keep your styling consistent around the redirect so it does not feel like a different product.
- Test the cancel path; users often go back and re-order.

## Embedded elements

Flow: server creates an intent or session; the client mounts provider fields with a publishable key and client secret; the client confirms; the provider may require action.

Strengths: branded page, card fields remain provider-hosted, good control of layout and messaging.

Watch:

- Mount only after the intent exists and the amount is final.
- Recreate or update the intent if the cart total changes.
- Handle the element's own loading and error states.
- Keep your own submit button state in sync with the element.
- Do not read or store the values inside the fields; you cannot and must not.

## Fully custom

Only when a required method or experience cannot be delivered otherwise.

Requirements before starting:

- A named PCI owner and a documented scope.
- A tokenization design where card data goes directly from browser to provider, if possible.
- Encryption, key management and a reviewed threat model.
- Per-method tests and a maintenance budget for provider changes.

If card data would reach your server, stop: that is a different project with a different compliance cost.

## Choosing

Answer in order:

1. Which payment methods are truly required by the product and region?
2. Does the provider's hosted or embedded UI support all of them?
3. Is the remaining gap about branding (solvable) or capability (maybe not)?
4. What PCI scope can the team actually maintain?
5. What is the cost of provider API changes over the next year?

## Environment separation

- Distinct keys for test and live; the app should refuse to start a test charge with a live key.
- Distinct data stores or at least distinct customer and order IDs.
- Test cards and test clocks in the sandbox; never live data.
- A visible banner in non-production checkout.

## Anti-patterns

- Building custom fields to avoid a redirect, then discovering the PCI cost.
- Passing an amount from the browser into a hosted session.
- Treating the redirect back as payment proof.
- One giant checkout component with no state model.
- Storing client secrets in logs.
- Mixing test and live keys in configuration.
