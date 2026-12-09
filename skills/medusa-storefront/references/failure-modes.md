# Storefront failure modes

## When to load this reference

Load when a storefront request fails, prices or carts are wrong, checkout does not produce an order, or a credential may have leaked.

## Diagnostic table

| Symptom | Likely cause | Evidence | Fix |
|---|---|---|---|
| All Store requests fail | Missing `publishableKey`, wrong backend URL, or key from another environment | Network request headers and backend logs | Set the matching `pk_` key and URL; rebuild |
| Products missing | Publishable key not linked to the product's sales channel | Admin sales-channel and key association | Link the channel or move the product |
| Prices in the wrong currency | Region not applied, or currency assumed | The cart/region payload | Use the region's currency and tax settings |
| Cart lost on reload | Cart ID not persisted, or read from a different store | Cookie/local storage in the browser | Persist and read the same key on every path |
| Cart 404 after a while | Expired or completed cart | Response status | Clear the ID and create a new cart |
| Cart shows another user's items | Cart cookie not cleared on login/logout, or shared cache | Cookie value across two accounts | Clear on auth change; scope cache keys |
| Totals stale after add/update | Query not invalidated | React Query devtools | Invalidate the cart key; refetch |
| Checkout completes but no confirmation | Code treated a resolved promise as success | The `type` field | Branch on `type === "order"`; surface `type === "cart"` |
| Double order | Submit not disabled; retry without idempotency | Two requests in the network log | Disable while pending; rely on server idempotency |
| Payment authorized but order failed | Completion error | `result.error` | The workflow cancels/refunds; show the error and keep the cart |
| CORS blocked | `storeCors`/`authCors` missing the origin | Browser console | Add the exact origin |
| 401 after login | Token stored but not attached, or expired | Request headers | Attach the token per the SDK auth config; refresh or re-login |
| Server HTML shows stale user data | Shared fetch cache | Response cache headers | Make the request private or uncached |
| `sk_` key visible in the bundle | Secret placed in a `NEXT_PUBLIC_` variable | Built assets and env files | Remove, rotate, move to a server route |
| Hydration mismatch | Browser-only value read during render | React warning | Read storage in an effect or pass it from the server |

## Escalation

- If a secret was exposed, stop and rotate it before continuing.
- If the failure is in the backend flow (payment, fulfillment, order state), hand it to `medusa-order-lifecycle` rather than patching the storefront.
- If the cart or price cannot be explained by the API response, capture the request/response and mark the investigation `blocked` rather than guessing.

## Sources

- Storefront troubleshooting index (publishable key, sales channel, Next.js build and runtime): https://docs.medusajs.com/resources/storefront-development (checked 2026-12-09).
- Complete-cart behaviour: https://docs.medusajs.com/resources/storefront-development/checkout/complete-cart (checked 2026-12-09).
