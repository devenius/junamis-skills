# Storefront client, request context and caching

Checked 2026-12-09. Applies to Hydrogen `2026.10.x` with Storefront API `2026-10`.

## Request context

`createShopifyRequestContext()` carries the current request, the resolved market and the buyer IP. Everything that needs buyer identity reads from it, so resolve it once per request and share it.

```ts
const requestContext = createShopifyRequestContext({
  request,
  i18n: {country: 'US', language: 'EN'},
  buyerIp: getBuyerIp(request.headers),
});
```

- `i18n` is the market for this request. Resolve it from an allowlist of domains, subdomains or path prefixes; never trust an arbitrary host header.
- `buyerIp` is required for a `private` client that serves buyer traffic. Read a header the host sets: Oxygen `oxygen-buyer-ip`, Cloudflare `CF-Connecting-IP`, Vercel `x-forwarded-for`, Fly.io `Fly-Client-IP`.
- For static catalog work, a static context with `{headers: new Headers()}` is enough.

## Client types

| Type | Token | Buyer IP | Use |
|---|---|---|---|
| `public` | Public token or none | No | Browser-safe reads, mock.shop, scaffolding |
| `private` | Private token | Yes | Cart and personalized server-rendered pages |
| `private_no_buyer_context` | Private token | No | Prerender, sitemap, webhooks, shared catalog |

`createStorefrontClient()` throws if asked to create a private client in the browser. `public` accepts `undefined` as a token, which means tokenless access.

```ts
const storefront = createStorefrontClient({
  type: 'private',
  requestContext,
  config: {
    storeDomain: env.PUBLIC_STORE_DOMAIN,
    privateStorefrontToken: env.PRIVATE_STOREFRONT_API_TOKEN,
    storefrontId: env.PUBLIC_STOREFRONT_ID,
    cache,
    waitUntil,
  },
});
```

Create request-scoped clients once per request. A module-scoped `private_no_buyer_context` client is fine for catalog reads, but all its requests share one rate-limit bucket.

## Queries

Hydrogen has a typed GraphQL client, not typed helpers. Write a query with `gql()` and run it with `client.graphql()`:

```ts
const PRODUCT_QUERY = gql(`
  query Product($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      title
      description
      priceRange { minVariantPrice { amount currencyCode } }
    }
  }
`);

const {data, errors} = await storefront.graphql(PRODUCT_QUERY, {
  variables: {handle},
});
```

- Keep `gql()` in server modules; a `gql()` reachable from browser code is bundled for the browser.
- The client fills `$country` and `$language` from `i18n` only when the query declares them and uses `@inContext`.
- Validate queries against the schema in CI. A renamed field can pass TypeScript and fail at runtime as an empty result, which often looks like a wrong 404.

## Errors

| Kind | Behavior | Handling |
|---|---|---|
| Non-2xx, network failure, invalid JSON | Throws `StorefrontApiError` | Catch, log request details, retry only if safe |
| Timeout | Throws `StorefrontTimeoutError` (extends `StorefrontApiError`) | Backoff or degrade |
| 200 with GraphQL `errors` | Returned, not thrown | Check `errors` alongside `data` |
| Mutation user errors | In the payload's error field | Inspect it; a top-level success alone is not proof |

A successful result also includes the response `headers`. For mutations, confirm the change before retrying: some errors happen after the mutation saved.

## Caching

Hydrogen's sub-request cache stores individual Storefront API query results on the server. It needs two things:

1. A `cache` store and optional `waitUntil` passed to the client. On Oxygen or Cloudflare, `await caches.open('hydrogen')` and bind `executionContext.waitUntil`. Pass the Cache API directly; do not wrap it or substitute an LRU.
2. A strategy on each query you want cached.

| Strategy | `maxAge` | `staleWhileRevalidate` | Use |
|---|---|---|---|
| `Cache.long()` | 1 hour | 23 hours | Collections, pages, menus |
| `Cache.short()` | 1 second | 9 seconds | Data that changes often but tolerates brief staleness |
| `Cache.none()` | none | none | Explicit opt-out |

```ts
const {data} = await storefront.graphql(COLLECTION_QUERY, {
  variables: {handle},
  cache: Cache.long(),
});
```

Rules:

- The client caches only queries with a strategy, never mutations, and never responses with GraphQL errors.
- The cache key is the query plus variables. Include market variables so one market never serves another.
- Never cache the cart, account data or anything session-scoped. Hydrogen does not support a `private` cache mode.
- For non-Storefront data, `createRunWithCache()` and `createFetchWithCache()` reuse the same store and strategies.
- On Next.js, use the framework data cache (`"use cache"`, `cacheLife()`, `cacheTag()`) with a `private_no_buyer_context` client instead.

## Testing

Pass a mock `fetch` in the client config. It replaces the global fetch, so a unit test can assert the query and variables without a store.
