# Hydrogen failure modes and recovery

## Client and token failures

| Failure | Symptom | Recovery |
|---|---|---|
| Private token in the client | Secret in the bundle, a request header or logs | Rotate it immediately, move the call to server code, add a bundle check. |
| Private client created in the browser | `createStorefrontClient()` throws | Create it in a server module and pass data down as plain values. |
| Missing buyer IP | Throttling or weak bot protection | Forward the host's trusted header into `createShopifyRequestContext()`. |
| Spoofable buyer IP | Protection bypassed by a header the user controls | Read only a provider-set header. |
| Admin token used for storefront data | Over-broad authority exposed | Use Storefront tokens; keep Admin tokens in server/app code. |
| Customer token in browser storage | Session theft risk | Move to HttpOnly cookie or server storage; never serialize into HTML. |

## Query and data failures

| Failure | Symptom | Recovery |
|---|---|---|
| Market not applied | Default currency or language | Declare `$country`/`$language` and use `@inContext`; pass `i18n`. |
| Currency converted in app | Price differs from checkout | Render Shopify's `MoneyV2`; format only. |
| GraphQL errors ignored | Empty page or misleading 404 | Check `errors` with `data`; validate queries in CI. |
| Renamed field | TypeScript passes, runtime returns nothing | Schema validation in CI and a query test against a mock or dev store. |
| Tokenless complexity exceeded | `MAX_COMPLEXITY_EXCEEDED` | Reduce fields or authenticate with a token. |
| Pagination past the cap | Missing items after 25,000 objects | Restructure the query or split by filters. |

## Cart failures

| Failure | Symptom | Recovery |
|---|---|---|
| Client-side total math | Display drifts from checkout | Use Shopify totals; treat pending totals as unconfirmed. |
| Disabling controls while pending | Dropped clicks or stuck UI | Keep controls interactive; rely on the store's overlap handling. |
| No server-rendered cart | Blank `/cart` without JavaScript | Add a server-rendered page with `initialData`. |
| Wrong `initialData` shape | Store does not hydrate | Pass `{cart, errors?}`, not the cart object. |
| Cart cached | Stale or cross-customer cart | Remove the cache strategy; use a request-scoped client. |
| Buyer identity lost | Login does not attach the customer to the cart | Share one customer session between cart and account handlers. |

## Cache failures

| Failure | Symptom | Recovery |
|---|---|---|
| Personalized data cached | One buyer sees another's data | Remove the strategy, use a per-customer key, and never cache session reads. |
| Cache key omits market | Wrong currency or language from cache | Include the market in the query variables and key. |
| Wrapped Cache API | Inconsistent cache behavior | Pass `caches.open()` directly; no adapter or LRU. |
| No `waitUntil` | Background revalidation is cut off | Bind `executionContext.waitUntil`. |

## Oxygen and build failures

| Failure | Symptom | Recovery |
|---|---|---|
| Node-only code | Build or runtime error in MiniOxygen | Use Web APIs, `renderToReadableStream`, and remove Node adapters. |
| Server code splitting | Deploy rejects the Worker output | Configure a single server bundle. |
| Wrong entry path | Worker not found | Keep `server.ts` at the root or pass the path to MiniOxygen and the CLI. |
| Missing environment variables | Auth or API calls fail after deploy | Pull them with the CLI or set them in the storefront. |
| CommonJS error in MiniOxygen | `module is not defined` | Add the `ssr.optimizeDeps` entries. |
| Deployed without preview | Runtime failure in production | Run the production checklist and preview real routes first. |
| Wrong Hydrogen line | API differs from expectations | Check the installed version; pin with a tilde range. |

## Account failures

| Failure | Symptom | Recovery |
|---|---|---|
| mock.shop used for accounts | Customer Account API routes fail | Switch to a real store. |
| HTTP or `localhost` origin | OAuth callback rejected | Use HTTPS on `local.tryhydrogen.dev` or a real domain that matches the registration. |
| Wrong callback or origin | Redirect error after login | Match the callback URI, JavaScript origin (no port) and logout URI exactly. |
| Client-side navigation for login | Redirect not followed | Use a plain anchor for login and a plain form for logout. |
| Gated on `isLoggedIn()` | API call without a usable token | Gate on an access token; redirect to `/account/refresh` when needed. |

## Reporting blocked work

State that the work is blocked. Include the Hydrogen and API versions, framework, the failing request or route, the exact error, what was tried, and the one credential, scope, store or decision needed to continue. Never claim a deployment, login, checkout or payment result that was not observed.
