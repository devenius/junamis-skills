# SDK and data

## When to load this reference

Load when initializing the Medusa JS SDK, choosing an SDK method, handling errors, or defining the client data layer with TanStack Query.

## Install and configure

```bash
npm install @medusajs/js-sdk@latest @medusajs/types@latest
```

```ts
// src/lib/sdk.ts
import Medusa from "@medusajs/js-sdk"

let backendUrl = "http://localhost:9000"
if (process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL) {
  backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
}

export const sdk = new Medusa({
  baseUrl: backendUrl,
  debug: process.env.NODE_ENV === "development",
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY,
})
```

Create one instance per runtime (browser, server) and import it; do not construct it per component.

## Configuration options

| Option | Use in a storefront |
|---|---|
| `baseUrl` | Backend origin. Required. |
| `publishableKey` | Required for Store API requests. Obtain a `pk_` key from the admin. |
| `debug` | Log requests during development. |
| `globalHeaders` | Headers on every request, e.g. a tracking id. |
| `auth` | Customer authentication. The SDK supports session or JWT; choose based on how the storefront stores the customer token. |
| `logger` | Replace the default console logger. |

Per-request headers are the last parameter of SDK methods, which is how Next.js cache tags are passed.

## Choosing a call

| Need | Call |
|---|---|
| Regions, products, categories, collections | `sdk.store.region`, `sdk.store.product`, `sdk.store.category`, `sdk.store.collection` |
| Cart create/retrieve/update/items | `sdk.store.cart.*` |
| Checkout completion | `sdk.store.cart.complete(cartId)` |
| Customer login, register, profile, addresses | `sdk.store.customer.*` and the Auth API |
| Order retrieval after checkout | `sdk.store.order.*` as documented |
| Custom Store route | `sdk.client.fetch("/store/custom", { method, body })` |

Exact method names are versioned. Confirm against the installed SDK types or the API reference rather than assuming.

## Errors

The SDK throws `FetchError` for non-success responses with `status`, `statusText` and `message`.

```ts
try {
  const { cart } = await sdk.store.cart.retrieve(cartId)
} catch (error) {
  const err = error as FetchError
  if (err.status === 401) {
    // customer token expired or missing
  } else if (err.status === 404) {
    // cart no longer exists: clear the persisted id
  }
}
```

Map statuses to product behaviour: 401 → re-auth, 404 → clear stale cart and create a new one, 4xx validation → show field errors, 5xx → retry with backoff or show a generic error.

## TanStack Query patterns

TanStack Query is a common choice for the Next.js starter; confirm it is installed before using it.

```tsx
// region-scoped catalog
const { data } = useQuery({
  queryKey: ["products", { regionId, limit }],
  queryFn: () => sdk.store.product.list({ region_id: regionId, limit }),
})

// cart owned by its id
const { data: cart } = useQuery({
  queryKey: ["cart", cartId],
  queryFn: () => sdk.store.cart.retrieve(cartId),
  enabled: Boolean(cartId),
})

const addItem = useMutation({
  mutationFn: (variantId: string) =>
    sdk.store.cart.createLineItem(cartId, { variant_id: variantId, quantity: 1 }),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["cart", cartId] })
  },
})
```

Rules:

- Key by every input that changes the response: region, currency, filters, pagination, cart id, customer id.
- Invalidate the cart after every cart mutation; update totals from the returned cart or a refetch.
- Set `staleTime` deliberately. Cart and customer data should be short-lived; catalog can be longer.
- Do not put private data in a cache that is shared across users.
- Use `isPending` to disable checkout and add-to-cart controls.
- On login, logout or order completion, clear or reset cart and customer queries.

## Server and client boundaries

| Work | Where |
|---|---|
| Catalog list/detail for SEO, initial HTML | Server component (using the SDK with a public key) |
| Region selection, cart provider, toasts, mutations | Client component (`"use client"`) |
| Customer token handling | Depends on storage: http-only cookie → server; local storage → client |
| Cart mutations triggered by a button | Client component or server action, but never both for the same control |
| Revalidation after backend changes | Route handler or server action calling `revalidateTag`/`revalidatePath` |

`setLocale` on the SDK only works in the browser; in server code pass the `x-medusa-locale` header instead.

## Typing

Use `@medusajs/types` (`HttpTypes`, `StoreCart`, and so on) for payloads. Keep a narrow DTO at the component boundary rather than passing the whole SDK response into leaf components.

## Sources

- JS SDK: https://docs.medusajs.com/resources/js-sdk (checked 2026-12-09).
- Storefront connection and CORS: https://docs.medusajs.com/resources/storefront-development/tips (checked 2026-12-09).
- Cart context: https://docs.medusajs.com/resources/storefront-development/cart/context (checked 2026-12-09).
