# Next.js storefront

## When to load this reference

Load when structuring a Next.js App Router storefront, adding region and cart providers, choosing cart-ID persistence, or implementing the checkout steps and their UI states.

## Starter context

Since Medusa v2.14.0 the Next.js Starter is part of a monorepo with the Medusa application; the standalone `nextjs-starter-medusa` repository is deprecated. A typical layout is:

```
apps/
  backend/     # Medusa application
  storefront/  # Next.js App Router storefront
```

The storefront runs on its own origin (commonly port 8000). It reads:

- `NEXT_PUBLIC_MEDUSA_BACKEND_URL` (default `http://localhost:9000`)
- `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` (`pk_...`)
- provider-specific public keys, e.g. `NEXT_PUBLIC_STRIPE_KEY` for Stripe

These are build-time public values. Do not add private keys to them.

## App Router structure

```tsx
// app/layout.tsx (server component)
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <RegionProvider>
          <CartProvider>{children}</CartProvider>
        </RegionProvider>
      </body>
    </html>
  )
}
```

- `RegionProvider` and `CartProvider` are client components (`"use client"`) because they use state, effects and browser storage.
- Cart must be nested under region because cart creation needs `region_id`.
- Pages can stay server components and fetch catalog data; interactive leaves opt into the client.
- Route groups (for example `[countryCode]/(main)`) commonly separate marketing, account and checkout layouts.

## Region context

1. List regions once (`sdk.store.region.list()`).
2. Choose a region by country code, cookie or user action.
3. Persist the choice (cookie or local storage).
4. Expose `region` and `setRegion` through context.
5. Recreate or update the cart when the region changes, per the documented cart-region flow.

Prices are region-specific: display `variant.calculated_price` for the active region rather than a raw currency amount.

## Cart identity and persistence

Two documented patterns exist:

| Pattern | Where | Trade-offs |
|---|---|---|
| Local storage | React context guide | Simple, client-only; the server cannot read the cart during SSR |
| Cookie (via server actions) | Next.js starter | Readable on the server for SSR and server actions; needs careful `httpOnly`/`sameSite` settings and clearing |

Choose one and keep every reader consistent. Persist only the cart ID, not the whole cart. Clear it after a completed order and on login/logout so a new customer does not inherit a cart.

```tsx
useEffect(() => {
  if (cart || !region) return
  const cartId = storage.get("cart_id")
  if (!cartId) {
    sdk.store.cart.create({ region_id: region.id }).then(({ cart }) => {
      storage.set("cart_id", cart.id)
      setCart(cart)
    })
  } else {
    sdk.store.cart.retrieve(cartId).then(({ cart }) => setCart(cart))
  }
}, [cart, region])
```

Handle a 404 from `retrieve` by clearing the stale ID and creating a new cart.

## Checkout steps and UI states

The documented flow has five steps that may be reordered or combined:

1. **Email** — prefill for a logged-in customer.
2. **Address** — shipping and billing address.
3. **Shipping** — choose a shipping method.
4. **Payment** — choose a payment provider and perform any provider action.
5. **Complete** — call `sdk.store.cart.complete(cart.id)` and place the order.

```ts
const result = await sdk.store.cart.complete(cart.id)
if (result.type === "order") {
  clearCartId()
  router.push(`/order/confirmed/${result.order.id}`)
} else {
  setError(result.error)
}
```

Only `type === "order"` is success. On failure the workflow reverts an authorized payment (cancels it) or refunds a captured one, unless a concurrent attempt already placed the order.

Each step needs:

- **loading**: skeleton or disabled controls while fetching;
- **empty**: no cart or no items, with a link back to the catalog;
- **validation error**: field-level messages from the API;
- **unavailable**: out-of-stock variant, no shipping option for the address, no payment provider;
- **pending**: submit disabled with a spinner; no double submit;
- **failure**: the API error, the cart still intact, and a retry;
- **success**: confirmation with the order id, and the cart cleared.

Do not mutate line items, shipping methods or totals in the completion `validate` hook. Adjust the cart before completing and refresh the payment collection so the amount matches.

## CORS

The Medusa backend must allow the storefront origin:

```ts
// medusa-config.ts
projectConfig: {
  http: {
    storeCors: "http://localhost:3000,http://localhost:8000",
    authCors: "http://localhost:3000,http://localhost:8000",
  },
}
```

Use exact origins, comma-separated, without trailing slashes. Patterns are possible but broader.

## Sources

- Next.js Starter: https://docs.medusajs.com/resources/nextjs-starter (checked 2026-12-09).
- Cart context: https://docs.medusajs.com/resources/storefront-development/cart/context (checked 2026-12-09).
- Checkout overview and complete-cart: https://docs.medusajs.com/resources/storefront-development/checkout and https://docs.medusajs.com/resources/storefront-development/checkout/complete-cart (checked 2026-12-09).
- Connect a storefront: https://docs.medusajs.com/resources/storefront-development/tips (checked 2026-12-09).
