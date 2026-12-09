# Admin extensions

## When to load this reference

Load when deciding between a widget and a UI route, choosing an injection zone, adding a settings page, or handling admin props, routing, RBAC and build-time environment variables.

## The extension model

The Medusa Admin is a Vite-built React application served by the Medusa server at `admin.path` (default `/app`). Customizations live in the project under `src/admin` or in a plugin:

```
src/admin/
  widgets/          # sections injected into existing pages
  routes/           # new pages, including settings/
  lib/              # SDK instance and helpers
  vite-env.d.ts     # Vite and global type declarations
```

You cannot change the dashboard's layout, design, existing page content (beyond widget injection) or logo. If the requirement is a substantially different dashboard, build a separate app against the Admin API.

## Widgets

A widget is a `.tsx` file under `src/admin/widgets`. It exports:

- a **default export** that is the React component, written as an arrow function;
- a **`config`** export created with `defineWidgetConfig` from `@medusajs/admin-sdk`.

```tsx
import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Container, Heading } from "@medusajs/ui"
import { DetailWidgetProps, AdminProduct } from "@medusajs/framework/types"

const ProductWidget = ({ data }: DetailWidgetProps<AdminProduct>) => (
  <Container className="divide-y p-0">
    <div className="px-6 py-4">
      <Heading level="h2">Brand: {data.metadata?.brand ?? "unset"}</Heading>
    </div>
  </Container>
)

export const config = defineWidgetConfig({ zone: "product.details" })
export default ProductWidget
```

`defineWidgetConfig` accepts:

| Property | Meaning |
|---|---|
| `zone` | A string or array of strings. Must be a quoted literal, not a template literal or variable. |
| `id` | Optional stable identifier. If omitted, it is derived from the file path at build time. Plugin authors should prefix it, e.g. `"my-plugin:brand-widget"`. |

Detail-page zones pass a `data` prop typed with `DetailWidgetProps<T>` from `@medusajs/framework/types`. List-page zones generally pass no data. Read the injection-zone reference for each zone's props.

To render conditionally, return an empty fragment (`<></>`) instead of `null` when the widget should not show.

### Placement

Since v2.17.2, widgets are added at the end of their zone and merchants can reposition them with Layout Configurations. The old `.before` and `.after` suffixes are deprecated; they still render but no longer control placement, except on the login page (`login.before`, `login.after`), which is not part of layout configurations.

### Common zones

The zone list is versioned; always confirm against the reference. Examples:

- `product.list`, `product.details`, `product.details.side`
- `order.list`, `order.details`, `order.details.side`
- `customer.list`, `customer.details`
- `promotion.details`, `price_list.details`
- `store.details`, `user.details`
- `topbar` (since v2.17.2), `sidebar.settings.before` (since v2.22.7)
- `login.before`, `login.after`

Plugins can register custom injection zones for their own admin pages.

## UI routes

A UI route is a `page.tsx` under a subdirectory of `src/admin/routes`. The directory path becomes the URL under `/app`.

```
src/admin/routes/custom/page.tsx        -> /app/custom
src/admin/routes/custom/[id]/page.tsx   -> /app/custom/:id
src/admin/routes/settings/custom/page.tsx -> /app/settings/custom
```

```tsx
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ChatBubbleLeftRight } from "@medusajs/icons"
import { Container, Heading } from "@medusajs/ui"

const CustomPage = () => (
  <Container className="divide-y p-0">
    <div className="px-6 py-4"><Heading level="h2">Custom page</Heading></div>
  </Container>
)

export const config = defineRouteConfig({
  label: "Custom Route",
  icon: ChatBubbleLeftRight,
  rank: 1,
})

export default CustomPage
```

`defineRouteConfig` accepts `label`, an optional `icon`, an optional `rank` (sidebar order, since v2.11.4), and `nested` to place the item under an existing route such as `/orders`. Route components must also be arrow functions.

### Route extras

- **Path parameters**: use `[param]` directories and `useParams` from `react-router-dom`.
- **Breadcrumbs**: export `handle = { breadcrumb: () => "Label" }`.
- **Dynamic breadcrumbs**: export a `loader`, read its data with `useLoaderData`, and use `handle.breadcrumb({ loaderData })`. Since v2.19.0 the property is `loaderData`; earlier versions used `data`.
- **Page title**: export `handle.seo` (since v2.17.2) to override the label.
- **Loaders block rendering** until data resolves. Prefer the SDK with TanStack Query inside the component unless the route truly needs data before rendering.

## Admin SDK and data fetching

The JS SDK is available in the admin by default. Create `src/admin/lib/sdk.ts`:

```ts
import Medusa from "@medusajs/js-sdk"

export const sdk = new Medusa({
  baseUrl: __BACKEND_URL__ || "/",
  debug: import.meta.env.DEV,
  auth: { type: "session" },
})
```

Use `sdk.admin.*` for built-in Admin API routes and `sdk.client.fetch` for custom routes. See [admin SDK and data](admin-sdk.md) for query and mutation patterns.

## Environment variables and globals

- Project admin variables must be prefixed with `VITE_` and are read with `import.meta.env`.
- They are **inlined at build time**: changing one requires a rebuild.
- Predefined variables (since v2.12.0): `ADMIN_AUTH_TYPE` (`session` or `jwt`, default `session`) and `ADMIN_JWT_TOKEN_STORAGE_KEY` (default `medusa_auth_token`).
- Globals injected by the bundler: `__BASE__`, `__BACKEND_URL__`, `__STOREFRONT_URL__`.
- Plugins use unprefixed variable names that the host application supplies with a `PLUGIN_` prefix (since v2.11.0).
- Add `src/admin/vite-env.d.ts` with `/// <reference types="vite/client" />` and global declarations to fix type errors.

Anything in the admin bundle is public. Never place a secret there.

## Access context and RBAC

The admin request carries the logged-in user's session. With the RBAC module installed (enterprise), admin customizations can use utilities from `@medusajs/dashboard/hooks`:

| Utility | Use |
|---|---|
| `PermissionGuard` | Render children only with a permission such as `customer:create` |
| `RoleGuard` | Render children only for a named role; `match` is `covers` or `assigned` |
| `usePermissions` | `can`, `hasPermission`, `hasAnyPermission`, `hasAllPermissions`, `hasRole`, `isLoading` |
| `NoPermissions` | Standard no-permission message |

These control display only. The Admin API route must enforce the same permission. When RBAC is not installed, the utilities allow everything.

## Constraints checklist

- Arrow-function components only.
- `zone` is a quoted string literal.
- No Node-only imports in admin code.
- Do not install a second TanStack Query or `react-router-dom`.
- Use Medusa UI and `@medusajs/icons` for a consistent look.
- Update React 19 and Tailwind 4 patterns when the project is on v2.23.0+ (`useRef` initial value, `outline-hidden`, `rounded-sm`).

## Sources

- Admin, widgets, UI routes, routing, constraints, tips and environment variables: https://docs.medusajs.com/learn/fundamentals/admin (checked 2026-12-09).
- Injection zones: https://docs.medusajs.com/resources/admin-widget-injection-zones (checked 2026-12-09).
- RBAC admin utilities: https://docs.medusajs.com/resources/enterprise/rbac/admin-customizations (checked 2026-12-09).
