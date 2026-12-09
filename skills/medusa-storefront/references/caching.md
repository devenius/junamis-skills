# Caching

## When to load this reference

Load when catalog data is stale, a cart mutation does not refresh the UI, a Next.js cache serves the wrong user, or you are wiring backend events to storefront revalidation.

## Layers in a Medusa storefront

| Layer | What it holds | Owner of invalidation |
|---|---|---|
| Browser / React Query | Cart, region, customer, recently viewed products | The mutation that changed the data |
| Next.js fetch cache | Catalog and other server-fetched responses | `revalidateTag` / `revalidatePath` |
| CDN / reverse proxy | Static HTML, assets, API responses | Cache headers and deployment purge |
| Medusa Caching Module | Server-side cached query results | Backend invalidation (automatic for Query results) |

Name each layer and its owner before changing anything. A fix at the wrong layer produces a cache that looks correct locally and is wrong in production.

## Next.js tags through the SDK

Every SDK method accepts a headers object as its last argument. Pass `next.tags` there:

```ts
sdk.store.product.list({ limit: 20 }, {
  next: { tags: ["products"] },
})
```

Then purge later:

```ts
import { revalidateTag } from "next/cache"

revalidateTag("products")
```

Caveats:

- Tags only matter when the request is cached. Next.js 15+ does not cache `fetch` by default, so tags without an explicit cache configuration do nothing.
- The tag parameter and the `revalidateTag` signature are version-dependent. Check the installed Next.js major (`nextjs-caching`).
- Do not tag per-user responses with a shared tag.

## Recommended invalidation flow

The documented starter approach:

1. A backend **subscriber** listens for an event such as `product.updated`.
2. The subscriber calls a storefront endpoint (`STOREFRONT_URL/api/revalidate?tags=products`).
3. The storefront route handler maps tags to `revalidatePath` calls for the affected pages.

```ts
// backend subscriber
export default async function handler({ event }: SubscriberArgs<{ id: string }>) {
  await fetch(`${process.env.STOREFRONT_URL}/api/revalidate?tags=products`)
}
export const config: SubscriberConfig = { event: "product.updated" }
```

```ts
// storefront app/api/revalidate/route.ts
export async function GET(req: NextRequest) {
  const tags = req.nextUrl.searchParams.get("tags")?.split(",") ?? []
  for (const tag of tags) {
    if (tag === "products") {
      revalidatePath("/[countryCode]/(main)/store", "page")
      revalidatePath("/[countryCode]/(main)/products/[handle]", "page")
    }
  }
  return NextResponse.json({ revalidated: true })
}
```

Protect this endpoint: it must not be an open cache-buster. Verify a shared secret or restrict it to the backend network, and validate the tags against an allowlist.

## Cart and customer data

- Do not put cart, checkout or account responses in the Next.js fetch cache. They are per-user and change on every mutation.
- With React Query, invalidate the cart key after add/update/remove and after login/logout.
- If a cart read must happen on the server, key it by cart ID and ensure the response is private (`Cache-Control: private, no-store` at any proxy).
- Clearing the cart ID is part of invalidation after an order.

## Catalog data

- Key by region, currency, locale and filters. A price cache without a region key serves the wrong money.
- Prefer a moderate `staleTime` with tag-based invalidation over a very long TTL.
- Static assets and images can be cached aggressively; HTML that embeds prices or stock should not be cached without a region-aware key.

## Verification

1. Load a catalog page, change a product in the admin, and confirm the page updates after the subscriber fires.
2. Add an item to the cart and confirm totals update without a manual reload.
3. Log in as customer A, then B, and confirm no cart or address leaks.
4. Inspect response headers and the Next.js build output for the intended cache mode.
5. Kill the backend and confirm the storefront fails visibly rather than serving stale private data.

## Sources

- Revalidate cache in the Next.js starter: https://docs.medusajs.com/resources/nextjs-starter/guides/revalidate-cache (checked 2026-12-09).
- JS SDK `next.tags`: https://docs.medusajs.com/resources/js-sdk (checked 2026-12-09).
- Caching Module (backend): https://docs.medusajs.com/resources/infrastructure-modules/caching (checked 2026-12-09).
- Next.js caching: use the `nextjs-caching` skill for the installed major.
