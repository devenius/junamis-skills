# Admin sources

## When to load this reference

Load when checking the exact page, version or date behind an admin claim, or when recording review evidence.

## Source register

All pages accessed **2026-12-09**. The project's installed Medusa version outranks every entry.

| Source | Supports | Version/date |
|---|---|---|
| [Admin Development](https://docs.medusajs.com/learn/fundamentals/admin) | Admin is Vite-built, served at `/app`, extensible only by widgets and UI routes; Vite 8/React 19/Tailwind 4 since 2.23.0; React Router 7 since 2.19.0 | Living; checked 2026-12-09 |
| [Admin Widgets](https://docs.medusajs.com/learn/fundamentals/admin/widgets) | `src/admin/widgets`, `defineWidgetConfig`, `zone`, optional `id`, `DetailWidgetProps`, placement and deprecated `.before`/`.after` (2.17.2) | Living; checked 2026-12-09 |
| [Admin UI Routes](https://docs.medusajs.com/learn/fundamentals/admin/ui-routes) | `src/admin/routes`, `defineRouteConfig`, `rank` (2.11.4), nested routes, settings pages, params, breadcrumbs, `handle.seo` (2.17.2), `loaderData` (2.19.0) | Living; checked 2026-12-09 |
| [Admin Routing Customizations](https://docs.medusajs.com/learn/fundamentals/admin/routing) | React Router integration, loaders (2.5.1), handles, link paths without `/app` | Living; checked 2026-12-09 |
| [Admin Development Constraints](https://docs.medusajs.com/learn/fundamentals/admin/constraints) | Arrow functions and literal zone values are required | Living; checked 2026-12-09 |
| [Admin Development Tips](https://docs.medusajs.com/learn/fundamentals/admin/tips) | SDK + TanStack Query, `__BASE__`/`__BACKEND_URL__`/`__STOREFRONT_URL__`, pnpm QueryClient issue | Living; checked 2026-12-09 |
| [Admin Environment Variables](https://docs.medusajs.com/learn/fundamentals/admin/environment-variables) | `VITE_` prefix, build-time inlining, `ADMIN_AUTH_TYPE`, `ADMIN_JWT_TOKEN_STORAGE_KEY` (2.12.0), plugin `PLUGIN_` variables (2.11.0) | Living; checked 2026-12-09 |
| [Admin Widget Injection Zones](https://docs.medusajs.com/resources/admin-widget-injection-zones) | Zone names and props per page; version floors for newer zones | Living; checked 2026-12-09 |
| [Medusa JS SDK](https://docs.medusajs.com/resources/js-sdk) | `new Medusa(...)` options, `client.fetch`, `fetchStream`, `FetchError`, Next.js `next.tags` | Living; checked 2026-12-09 |
| [Check Permissions in Admin Customizations](https://docs.medusajs.com/resources/enterprise/rbac/admin-customizations) | `PermissionGuard`, `RoleGuard`, `usePermissions`, `NoPermissions`; UI-only nature | Living; checked 2026-12-09 |
| [Admin Widget / UI Route Not Showing](https://docs.medusajs.com/resources/troubleshooting/medusa-admin/no-widget-route) | Troubleshooting a widget or route that does not show | Living; checked 2026-12-09 |
| [npm `@medusajs/medusa` latest](https://registry.npmjs.org/@medusajs/medusa/latest) | Version 2.23.2, MIT, Node >=22.22.0, Express ^5.3.0, react-dom peer ^19.3.1 | Checked 2026-12-09 |
| [Medusa releases](https://github.com/medusajs/medusa/releases) | Release history and notes | Checked 2026-12-09 |

## Version statements used in this skill

- The admin extension surface is widgets plus UI routes; layout, design, existing page content and logo are not customizable.
- `@medusajs/medusa` 2.23.2 is the npm latest on the check date; the docs update page said 2.23.1.
- Admin uses Vite 8, React 19 and Tailwind CSS 4 since v2.23.0; React Router v7 since v2.19.0.
- `.before`/`.after` zones are deprecated since v2.17.2 except on the login page.
- `handle.seo` is since v2.17.2; `loaderData` in breadcrumbs since v2.19.0; `rank` since v2.11.4.
- RBAC utilities require the RBAC module (enterprise) and are display-only.

## How to use sources

1. Prefer the project: `package.json`, lockfile, built admin output and observed behaviour.
2. Cite the page and date; a living page without a date is not durable evidence.
3. Separate documented fact, project observation and assumption; label the assumption.
4. Do not cite a page you did not open.
5. Record the access date.

## Maintenance note

Re-check when a Medusa minor ships (minors may include breaking changes), when React, Vite, Tailwind or React Router versions change, or when an injection zone is added or renamed.
