# Cart, markets and customer accounts

Checked 2026-12-09. Applies to Hydrogen `2026.10.x` with Storefront and Customer Account API `2026-10`.

## Cart

Hydrogen's cart has three parts:

1. **Server handlers** from `createCartServerHandlers()`, registered with `handleShopifyRoutes()` at `/api/cart`.
2. **A client store** that holds cart state and notifies subscribers. React and Vue bindings wrap the same plain-JS store; other frameworks use `createCartStore()`.
3. **Plain HTML forms** registered by the store, so the cart works before JavaScript loads.

Mutation flow: a form submits a Shopify standard action, the store applies an optimistic projection, marks the affected line or discount as pending, the request reaches `/api/cart`, and the confirmed response replaces the projection. On failure, only that projection rolls back and a scoped error is recorded.

| State | Meaning | UI rule |
|---|---|---|
| `pending.lines`, `pending.discountCodes`, `pending.note`, `pending.attributes` | Values not yet confirmed | Show as pending, for example reduced opacity |
| `pending.cost` | Totals may be stale | Treat totals as unconfirmed |
| `state.revalidating` | Overlapping responses made the result ambiguous | One authoritative refresh follows |
| `errors.lines`, `errors.discountCodes`, `errors.note`, `errors.attributes`, `errors.cart`, `errors.network` | Errors grouped by cause | Render inline where possible; banner only for cart-level or network errors |

Rules:

- Totals, discounts, taxes and duties come from Shopify. Never compute a total in the browser.
- Do not disable quantity, remove or discount controls while a mutation is pending; the store handles overlap.
- Provide a server-rendered `/cart` page that works without JavaScript. Pass `initialData` as the envelope `{cart, errors?}`, not the cart alone. It can be a promise (streaming), a resolved value, `{cart: null}` (known empty) or omitted (fetch after hydration).
- Cart mutations are not idempotent by themselves. Avoid double submits and reconcile after a timeout.

## Markets

Markets let one store sell in many countries and languages. The storefront resolves the market; Hydrogen passes it through.

1. **Resolve** the market server-side to a `{country, language}` pair, always with a default. Strategies: subdomain, per-market domain, path prefix, cookie or saved preference. Use an allowlist, not the raw host header.
2. **Pass** it as `i18n` to `createShopifyRequestContext()`. The client exposes `client.i18n`, with `pathPrefix` normalized to `''` or `/en-ca`.
3. **Query** with `$country` and `$language` declared and used in `@inContext`. The client fills them; do not pass them per call.
4. **Render** prices from the returned `MoneyV2` with `formatMoney()` and the market locale. Never convert currency yourself.
5. **Keep the whole page in one market:** pass `country`, `language`, `pathPrefix` and the currency ISO code to `ShopifyScripts`; use `client.i18n.pathPrefix` in your links; pass it to predictive-search item URLs.

A location-based guess is only a suggestion. Save an explicit customer choice.

## Customer accounts

Hydrogen supplies the Customer Account API client, OAuth route handlers and session helpers. The app owns session storage and account UI.

Flow:

1. A login link points at `/account/login`.
2. The handler redirects to Shopify's hosted login.
3. Shopify redirects to `/account/authorize`, which exchanges the code for tokens and stores them in your session.
4. Server code reads the access token and queries the Customer Account API.
5. `/account/refresh` renews an expired token; `POST /account/logout` ends the session.

`handleShopifyRoutes()` owns those four routes when you register `createCustomerAccountServerHandlers()`.

Requirements and rules:

- A real store is required; mock.shop does not support the Customer Account API.
- Serve over HTTPS on a hostname other than `localhost`; `local.tryhydrogen.dev` is Shopify's local hostname. Register the callback URI, JavaScript origin (no port) and logout URI in the Shopify admin.
- Create the customer session once at module scope with `createCustomerSession()`, and a session manager per request. Back it with HttpOnly cookies or server-side storage; never browser storage.
- Never serialize tokens or session objects into loader data or HTML.
- Use a plain `<a>` for login and a plain `<form method="post">` for logout; the handlers return redirects that client-side navigation cannot follow.
- `getOrRefreshAccessToken()` needs a writable session manager. Read-only contexts use `getAccessToken()` and redirect to `/account/refresh`.
- Gate API calls on a usable access token, not on `isLoggedIn()`; the latter treats a refreshable session as logged in.
- Share one customer session between cart and account handlers so the cart carries buyer identity into checkout. If detaching fails on logout, the handler expires the cart cookie so a shared device does not keep the previous customer's cart.
- Commit the session after the router runs so refreshed tokens are saved.

## Composition with the generic commerce family

Hydrogen supplies Shopify mechanics; `ecommerce-*` supplies invariants. A cart bug about optimistic state belongs here; a bug about totals not reconciling or inventory overselling belongs with `ecommerce-cart` or `ecommerce-orders`, using Shopify's returned values as the source of truth.
