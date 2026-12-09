# Selecting Shopify skills

Use this after the surface is known. Pick the smallest set that covers the concern.

## Decision order

1. **Is the task about a Shopify platform choice, version, limit or surface?** Start with `shopify`.
2. **Is it a storefront built with Hydrogen?** Add `shopify-hydrogen`.
3. **Is it admin data or automation?** Add `shopify-admin-api`.
4. **Is it an app, extension, Function or checkout customization?** Add `shopify-apps`.
5. **Does it touch commerce invariants, payments, UI or a framework?** Add only the specific cross-domain skill that applies.

## Shopify children

| Child | Strong signals | Weak signals (do not load) |
|---|---|---|
| `shopify-hydrogen` | `@shopify/hydrogen`, `createStorefrontClient`, cart store, Markets, customer accounts, Oxygen, MiniOxygen | Admin mutation, theme edit, app billing |
| `shopify-admin-api` | Admin GraphQL or REST, access scopes, bulk operations, admin webhooks, metafields, order or product automation | Storefront cart, checkout UI extension |
| `shopify-apps` | Embedded app, OAuth, session token, app extension, Function, checkout extensibility, Shopify CLI, app review, billing | A read-only admin query, a plain storefront page |

## Cross-domain matches

| Concern | Load | Why |
|---|---|---|
| Money, totals, inventory, order state, refunds | `ecommerce` plus the narrow child | Shopify supplies platform behavior; the family supplies invariants |
| Payment provider, checkout, webhooks, PCI | `payments`, `payments-checkout`, `payments-webhooks`, `payments-security` | Provider mechanics are not Shopify-specific |
| Layout, navigation, forms, accessibility, SEO | `frontend-*` | Hydrogen ships no component library |
| React state, hooks, rendering | `react-*` | Framework mechanics behind the starter |
| React Router routes, loaders, rendering | `react-router`, `react-router-routing`, `react-router-rendering` | The Oxygen starter is React Router 7 framework mode |
| Next.js App Router | `nextjs` and its children | The Vercel starter is Next.js 16 |
| GraphQL schema or query design | `api-design-graphql` | Generic API method |
| Webhook design and verification | `api-design-webhooks` | Generic webhook method |
| Customer identity beyond Shopify accounts | `authentication-*` | OAuth, sessions and authorization concepts |
| Hosting outside Oxygen | `devops-deployment` | CI/CD, environments and release |

## Example compositions

- **Product page in a Hydrogen React Router app** - `shopify`, `shopify-hydrogen`, `frontend-layout`, `frontend-accessibility`, optionally `react-router-routing`.
- **Order-sync job using the Admin API** - `shopify`, `shopify-admin-api`, `ecommerce-orders`, `api-design-webhooks`, plus `devops-deployment` if it must ship.
- **Checkout UI extension with a discount Function** - `shopify`, `shopify-apps`, `payments-checkout`, `ecommerce-orders`.
- **"Should we go headless?"** - `shopify` alone first; add `shopify-hydrogen` only after the choice is made.
- **Cart total mismatch on a headless store** - `shopify`, `shopify-hydrogen`, `ecommerce-cart`, `payments-checkout` if the discrepancy reaches checkout.

## Anti-patterns

- Loading all three Shopify children because the platform is "Shopify".
- Using `shopify-admin-api` guidance for a storefront token, or vice versa.
- Repeating generic commerce invariants inside a Shopify skill instead of linking `ecommerce`.
- Adding `react`, `nextjs` and `react-router` at once when only one starter applies.
- Treating `related` as a transitive dependency; each skill must be justified by a concrete concern.
