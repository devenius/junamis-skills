---
name: medusa-admin
description: "Use when extending the Medusa Admin dashboard: adding a widget to an injection zone, creating a UI route or settings page, wiring admin forms and tables to Admin API routes, choosing between the JS SDK and raw fetch, respecting the admin session and RBAC context, or deciding whether a customization belongs in the admin at all. Covers the Medusa 2.x admin extension model (@medusajs/admin-sdk, @medusajs/ui, TanStack Query), build-time constraints, and what can and cannot be tested."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: medusa
  category: product-integrations
  kind: capability
---

# Medusa Admin extensions

## Purpose and activation

Add or review customizations to the Medusa Admin dashboard: widgets injected into existing pages, UI routes that add pages, settings pages, and the data layer that connects them to Admin API routes. The outcome is a small, typed extension that renders in the intended zone, uses the admin session correctly, and can be verified by build plus a browser path.

Activate when:

- the task adds or changes an admin widget, UI route, settings page, or sidebar entry;
- an admin form, table or detail section must call an Admin API route;
- a customization needs the admin session, a role or a permission check;
- a widget or route does not appear, renders in the wrong place, or fails after an upgrade;
- the question is whether to customize the Medusa Admin or build a separate dashboard.

## When not to use

- Storefront pages and customer-facing UI: use `medusa-storefront` with `frontend` and `nextjs`.
- Backend route, validation or auth implementation: use `medusa-api`; this skill only calls the route.
- Workflow or subscriber logic behind the admin action: use `medusa-workflows`.
- Data models, module services or migrations: use `medusa-modules`.
- Product, pricing, promotion or order semantics: use `medusa-commerce` or `medusa-order-lifecycle`.
- Generic React state, forms or accessibility method: use `react`, `frontend-forms` and `frontend-accessibility`.
- Merchant how-to questions about using the dashboard: this is the user guide, not an engineering task.

## Project discovery

Record evidence before editing.

| Area | Evidence to collect |
|---|---|
| Medusa version | `npx medusa -v`, `@medusajs/*` versions in `package.json` and the lockfile. Admin behaviour is version-dependent. |
| Admin stack | Vite version, React version, Tailwind version, `react-router-dom` version. Since v2.23.0 the admin uses Vite 8, React 19 and Tailwind CSS 4; `react-router-dom` v7 since v2.19.0. |
| Config | `medusa-config.ts`: `admin.path`, `admin.backendUrl`, `admin.storefrontUrl`, `admin.disable`, `admin.vite`. |
| Existing extensions | Files under `src/admin/widgets`, `src/admin/routes`, `src/admin/lib`, `src/admin/vite-env.d.ts`; plugins that ship admin extensions. |
| SDK setup | Whether `src/admin/lib/sdk.ts` exists, its `baseUrl` source, and its `auth.type` (`session` or `jwt`). |
| Data layer | TanStack Query availability and version, custom API routes the UI will call, request/response types. |
| Access model | Whether the RBAC module is installed, which roles and permissions exist, and what the backend route enforces. |
| Build and quality gates | The exact `build`, `lint`, type-check and test commands the project uses. |
| Acceptance | The page, zone, visible state and user action that prove the extension works. |

If the admin stack or Medusa major cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** For example: "an order-details widget that shows a sync status and a settings page that edits the API key."
2. **Discover the version and stack.** Complete the table above; note the Vite, React, Tailwind and React Router versions.
3. **Choose the extension type.** A widget adds a section to an existing page. A UI route adds a page. A settings page is a UI route under `src/admin/routes/settings/`.
4. **Choose the zone.** Read the injection-zone reference for the page and the props it passes. Prefer a detail zone when you need the entity in `data`.
5. **Design the data layer.** Use the JS SDK (`sdk.admin.*` or `sdk.client.fetch`) with TanStack Query. Define the query key, the mutation, and the invalidation before writing the component.
6. **Design the access path.** The admin session authenticates the request. If RBAC is installed, add UI guards for usability, and ensure the backend route enforces the same permission.
7. **Implement the smallest component.** Arrow function, Medusa UI primitives, typed props, loading, empty, error and success states.
8. **Verify.** Run the build and lint, open the page, and exercise the query and mutation. Report what was observed and what was not.
9. **Record the boundary.** If the change needs heavy layout changes, say that the admin cannot be restructured and propose a separate dashboard on the Admin API.

## Correctness, security, accessibility and operations

- **Version before API.** Widget props, injection-zone names, route config fields (`rank`, `nested`), breadcrumb `loaderData`, `handle.seo`, and the React Router version all depend on the installed Medusa version. State the minimum version and the fallback.
- **Build-time constraints.** Widget and route components must be arrow functions, and `zone` must be a quoted string literal, not a template literal or a variable, or Medusa does not register them.
- **Environment variables are public.** Admin variables use the `VITE_` prefix and are inlined at build time. They are visible in the browser bundle. Never put a secret, an admin API key or a private token in a `VITE_` variable.
- **Session is the trust boundary.** The admin SDK uses the logged-in session (`auth.type: "session"`) or, when configured, a JWT. A hidden button is not authorization: the Admin API route must check the user and permission.
- **RBAC is presentation plus enforcement.** `PermissionGuard`, `RoleGuard`, `usePermissions` and `NoPermissions` change what the dashboard displays. They do not replace route-level checks.
- **No Node-only code.** Admin extensions run in the browser bundle. Do not import `fs`, `path`, database clients or server modules.
- **Accessibility.** Use Medusa UI components and their focus/announcement behaviour; give form controls labels, keep focus after mutations, and do not render fake buttons.
- **Avoid duplicate dependencies.** TanStack Query and `react-router-dom` ship through Medusa. Installing another copy can cause "No QueryClient set" or router-context errors.
- **Heavy customization has a ceiling.** The layout, design and existing page content cannot be changed beyond widget injection, and the logo cannot be changed. For a different dashboard, use the Admin API.
- **Money, dates and IDs.** Format with the project's existing utilities and the region/locale in context; do not re-implement currency rounding in a widget.
- **Empty and error states are part of the widget.** A detail widget must survive missing metadata, a failed request and a forbidden action without crashing the page.
- **Prefer the existing admin convention.** Match the surrounding widget and route patterns before introducing a new data library or layout.

## Failure modes and recovery

| Failure | Cause | Recovery |
|---|---|---|
| Widget or route does not appear | Component is not an arrow function, `zone` is not a string literal, file is outside `src/admin`, or the zone name is wrong for the version | Fix the export shape and literal, verify the zone in the reference, restart the dev server |
| Widget in the wrong place | `.before`/`.after` suffix assumed to still work | Suffixes are deprecated since v2.17.2 (except login); use the plain zone and layout configurations |
| `No QueryClient set` | Duplicate or missing TanStack Query, often with pnpm | Use the version Medusa expects; do not install a second copy unless the project's documented fix requires it |
| `useNavigate() may be used only in the context of a Router` | Two `react-router-dom` versions | Align to the version the admin uses (v7 since v2.19.0) |
| Type error on `import.meta.env` or globals | Missing Vite types | Add `src/admin/vite-env.d.ts` with the Vite client reference and the declared globals |
| Secret leaked to the browser | A `VITE_` variable holds a private key | Remove it, rotate the credential, move the call to a server route |
| Admin action succeeds for the wrong user | UI guard only | Add or fix the permission check in the Admin API route, then test a forbidden request directly |
| 401/403 on every request | Wrong `baseUrl`, CORS or auth type | Check `admin.backendUrl`, `adminCors`/`authCors`, and the SDK auth configuration |
| Upgrade breaks the admin | React 19, Tailwind 4 or React Router 7 changes | Read the release notes, update the customization, test the admin page again |

Report `blocked` when the version, the zone, the API route or the access model cannot be established. Do not guess a zone name or an SDK method.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
npx medusa -v
npm run build          # compiles the admin and backend
npm run lint           # if the project configures Medusa's ESLint rules
npm run test           # API-route integration tests that back the admin
npm run dev            # open the admin page and exercise the UI
```

Add task-specific evidence:

- the widget renders in the intended zone on the intended page, with the `data` prop populated;
- the UI route is reachable and, if configured, appears in the sidebar;
- the query displays loading, empty, error and success states;
- the mutation invalidates the affected query and the UI reflects the new value;
- a forbidden user or role cannot perform the action through the API, proven by a direct request, not by hiding the button;
- no secret appears in the built admin assets.

Complete when the extension type, zone, SDK calls, auth path and verification evidence are recorded, and the limits of automated testing are stated.

## Related first-party skills

Load on demand; none is mandatory.

- `medusa` — family entry for version discovery and child selection.
- `medusa-api` — the Admin API routes, validation, auth and RBAC that the admin calls.
- `medusa-workflows` — business logic behind an admin action.
- `medusa-commerce`, `medusa-order-lifecycle` — domain semantics for products, orders, fulfillment.
- `medusa-storefront` — customer-facing UI, kept separate.
- `react`, `react-components`, `frontend-forms`, `frontend-state`, `frontend-accessibility`, `shadcn-ui` if the project uses it.
- `authentication-authorization` — policy design beyond the admin's UI guards.
- `typescript`, `typescript-contracts` — request and response types.
- `testing`, `testing-integration` — the API-level tests that cover an admin flow.

## External recommendations

None from `catalog/external-skills.yaml`. The official `medusajs/medusa-agent-skills` repository is an unlicensed, reference-only link: do not copy or adapt its content. First-party fallback: this skill, its references, and the official Medusa documentation.

## Sources

Checked 2026-12-09. Medusa `@medusajs/medusa` 2.23.2 is the npm latest; the docs update page lagged at 2.23.1 on the check date. The project's installed version outranks every source.

- Medusa documentation, "Admin Development" — https://docs.medusajs.com/learn/fundamentals/admin
- Medusa documentation, "Admin Widgets" — https://docs.medusajs.com/learn/fundamentals/admin/widgets
- Medusa documentation, "Admin UI Routes" — https://docs.medusajs.com/learn/fundamentals/admin/ui-routes
- Medusa documentation, "Admin Routing Customizations" — https://docs.medusajs.com/learn/fundamentals/admin/routing
- Medusa documentation, "Admin Development Constraints" and "Admin Development Tips" — https://docs.medusajs.com/learn/fundamentals/admin/constraints and https://docs.medusajs.com/learn/fundamentals/admin/tips
- Medusa documentation, "Environment Variables in Admin Customizations" — https://docs.medusajs.com/learn/fundamentals/admin/environment-variables
- Medusa documentation, "Admin Widget Injection Zones" — https://docs.medusajs.com/resources/admin-widget-injection-zones
- Medusa documentation, "Medusa JS SDK" — https://docs.medusajs.com/resources/js-sdk
- Medusa documentation, "Check Permissions in Admin Customizations" (requires RBAC) — https://docs.medusajs.com/resources/enterprise/rbac/admin-customizations
- npm registry, `@medusajs/medusa` latest (2.23.2, MIT, Node >=22.22.0) — https://registry.npmjs.org/@medusajs/medusa/latest

## Reference map

| File | Load when |
|---|---|
| [Extensions](references/extensions.md) | Choosing a widget versus a UI route, picking a zone, adding a settings page, or handling props, routing, breadcrumbs and RBAC |
| [Admin SDK and data](references/admin-sdk.md) | Setting up the JS SDK, choosing SDK versus `client.fetch`, wiring TanStack Query, handling errors, or testing constraints |
| [Failure modes](references/failure-modes.md) | Diagnosing a missing widget, wrong zone, duplicate dependency, auth error or upgrade breakage |
| [Sources](references/sources.md) | Checking the version gate, page date or exact URL behind an admin claim |
