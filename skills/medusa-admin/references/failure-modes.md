# Admin failure modes

## When to load this reference

Load when an admin widget or UI route does not appear, renders in the wrong place, fails to compile, errors at runtime, or breaks after an upgrade.

## Diagnostic table

| Symptom | Likely cause | Evidence to collect | Recovery |
|---|---|---|---|
| Widget never renders | Not an arrow function; `zone` is a template literal or variable; file outside `src/admin/widgets`; wrong zone for the version | The exact export and config; the injection-zone reference for the installed version | Convert to an arrow function, use a quoted zone, move the file, restart `medusa develop` |
| Widget renders on the wrong page | Zone name belongs to another page, or an old `.before`/`.after` suffix is assumed to place it | The zone list and the page where it appears | Use the plain zone; reposition with Layout Configurations |
| UI route is unreachable | Wrong directory depth; missing `page.tsx`; path conflicts with a reserved path | The file path and the URL you tried | Put it under `src/admin/routes/<path>/page.tsx`; avoid `/admin`, `/store`, `/auth` |
| Sidebar item missing | No `config` export, or `label` omitted | The `defineRouteConfig` export | Add the config; note that nested dynamic routes are not added to the sidebar |
| Sidebar order is wrong | No `rank`, or ranks collide | The rank values | Set distinct ranks (since v2.11.4) |
| Breadcrumb shows wrong text | Static `handle.breadcrumb` used on a dynamic page | The loader and handle code | Use a loader plus `breadcrumb({ loaderData })` on v2.19.0+ |
| `No QueryClient set` | Duplicate/missing TanStack Query, common with pnpm | Installed versions and lockfile | Use the version Medusa expects; avoid a second copy |
| Router context error | Two `react-router-dom` versions | `npm ls react-router-dom` | Align to v7 on Medusa v2.19.0+ |
| `import.meta.env` type error | Missing Vite types | Whether `src/admin/vite-env.d.ts` exists | Add the reference and global declarations |
| Type errors after upgrade | React 19 (e.g. `useRef` needs an initial value) or Tailwind 4 class changes | Installed React/Tailwind versions | Update the component; check the release notes |
| Request 401 | Session expired, wrong `baseUrl`, or `auth.type` mismatch | Network request URL, response status, cookie presence | Fix the SDK config; re-login |
| Request 403 | Backend permission check fails | The route's auth/RBAC guard and the user's role | Grant the permission or call the right route; do not bypass |
| CORS error | `adminCors`/`authCors` does not include the admin origin | `medusa-config.ts` CORS values and the browser error | Add the exact origin (comma-separated, no trailing slash) |
| Secret visible in the bundle | A `VITE_` variable holds a private value | The built asset and the variable name | Remove it, rotate the secret, move the call server-side |
| Admin action allowed for the wrong user | Only a UI guard exists | A direct request as that user | Enforce in the Admin API route; add a negative test |
| Widget crashes the page | Unhandled null data, Node-only import, or a hook outside a provider | Console stack trace and the component source | Guard the data, remove the server import, move the hook |
| Works locally, fails in production | Env variables inlined at build; different admin path or backend URL | Build-time vars and deployed config | Rebuild with the production values; check `admin.backendUrl` and `admin.path` |

## Escalation

- If the zone, prop type or SDK method cannot be confirmed for the installed version, mark the task `blocked` and name the version that would need to be checked.
- If a credential was exposed, stop feature work: remove it, rotate it, and check access logs before continuing.
- If the failure is really in the API route (validation, auth, workflow), hand it to `medusa-api` or `medusa-workflows` rather than patching around it in the UI.

## Sources

- Admin troubleshooting pages: https://docs.medusajs.com/resources/troubleshooting/medusa-admin/no-widget-route, https://docs.medusajs.com/resources/troubleshooting/medusa-admin/blocked-request, https://docs.medusajs.com/resources/troubleshooting/medusa-admin/build-error (checked 2026-12-09).
- Admin development chapters and constraints: https://docs.medusajs.com/learn/fundamentals/admin (checked 2026-12-09).
