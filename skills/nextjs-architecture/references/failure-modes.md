# Next.js architecture failure modes

## When to load this reference

Load when a route move broke a URL, a layout was assumed to protect its children, two groups or routers collide, a parallel slot is blank, or feature code has become entangled. Each entry gives the signature, the diagnosis, the recovery and the evidence that proves the fix.

## Triage order

1. **Reproduce the URL directly.** A client-navigation success can hide a direct-load failure.
2. **Name the router and route file.** Confirm which file answers the path before editing.
3. **Check the public URL contract.** If the URL changed, stop and plan redirects.
4. **Separate structure from security.** A layout or group is never an authorization boundary.
5. **Prove the fix with the path that failed**, not only the happy navigation.

## Failure catalogue

| Failure | Signature | Diagnosis | Recovery | Proof |
|---|---|---|---|---|
| Silent URL change | Old links 404, analytics drop, canonicals point elsewhere. | Diff the old and new route manifests; check folder nesting and route groups. | Restore the URL or add a redirect; update internal links, canonicals, sitemap and external integrations. | Every old URL returns 200 or a single permanent redirect. |
| Duplicate path | Two files appear to serve one URL; behavior differs by navigation. | List resolved paths for both routers and every group. | Choose one owner; rename the group, move the route or redirect the other side. | Route manifest shows one file per path. |
| Layout treated as a gate | A child page or parallel slot renders although the layout hides navigation; a mutation succeeds without permission. | Inspect the layout: it wraps children but does not block them; Server Actions are separate endpoints. | Move authorization into the data function and each mutation; keep the layout for presentation. | Forbidden read and write fail server-side. |
| Root layout carries policy | Global navigation, auth or feature data in the root layout slows every route or leaks context. | Check what the root layout imports and fetches. | Keep only `<html>`, `<body>`, fonts and global providers; move area policy to group layouts. | Root layout has no per-user fetch or feature dependency. |
| Missing `default.js` | Build fails, or a parallel slot is blank on direct load but fine after navigation. | Inspect every `@slot` folder. | Add `default.js` to each slot; test direct load and navigation. | Build passes; both paths render the fallback. |
| Intercepting route only | The modal works from the list, but refresh or a shared link 404s or shows the wrong page. | Load the intercepted URL directly and refresh it. | Add the full-page route at the same URL and share the data/authorization path. | Direct load, refresh, close and back all work. |
| Catch-all shadowing | A specific route is unreachable, or an optional catch-all matches the parent unexpectedly. | Compare route specificity and folder depth. | Move the specific route above the catch-all in the tree or narrow the pattern. | Each URL resolves to its intended file. |
| Group collision | Two groups define the same path; one silently wins or the build errors. | Enumerate `(group)/path` combinations. | Rename or merge groups; a group must not add a path segment. | Resolved paths are unique. |
| Server barrel leak | A Client Component import pulls a database client or secret into the bundle. | Inspect the client graph and the barrel's re-exports. | Split the barrel by environment, mark server modules and pass a DTO. | Client bundle contains no server module or secret. |
| Feature coupling | Features import each other's internals; a change ripples across areas. | Trace imports from route files and shared modules. | Define a public entry per feature; move shared code down; remove deep imports. | Import graph matches route → feature entry → shared. |
| Two routers, two auth paths | Login state or redirects differ between `app/` and `pages/`. | Compare session resolution and checks in both. | Extract one session module; enforce authorization in both data paths; centralize redirects. | Same user, same permissions, same redirect in both routers. |
| Duplicate providers or CSS | Styles reset twice, providers run twice, or theme flickers across routers. | Compare `_app`, `_document` and the App Router root layout. | Keep one document/layout owner per area; extract shared providers to a neutral module. | No duplicate `<html>`, stylesheet or provider in the rendered output. |
| Metadata collision | Two routers emit different titles or canonicals for the same content. | Fetch both variants and compare head output. | Choose one canonical owner; redirect the other; update the sitemap. | One canonical URL per content item. |
| Big-bang restructure | A rename breaks live URLs and external integrations with no rollback. | Check for redirects, backups and a staged plan. | Stop; move route by route behind redirects; rehearse rollback; keep old paths alive during the window. | Old and new URLs both work during the transition; rollback is tested. |
| Browser package leak | A shared workspace package imports Node APIs or secrets and is used by a Client Component. | Inspect the package's exports and the client graph. | Split the package by environment; move server-only code to a server package. | Browser build resolves without Node built-ins or secrets. |
| Unknown URL contract | The proposal cannot say which URLs are public or externally linked. | Ask for the route inventory and external-link list. | Block the move; design against the known contract only. | The report names the missing inventory. |

## Stop conditions

- The public URL inventory is missing and the change moves or renames routes.
- The router model is unknown and the file conventions differ.
- A group or layout is being proposed as the authorization boundary.
- A parallel slot has no `default.js` and the target version requires it.
- A workspace package boundary is unclear and server code may reach the browser.
- A restructuring has no redirect, backup or rollback plan.

## Reporting a blocked result

State the observed path, the missing artifact (route inventory, URL list, package graph), the decision it blocks, the safe temporary posture and the smallest next step. Example: "Blocked on the public URL list: moving `/pricing` may break external links. Temporary posture: add the new route beside it. Next step: provide the external-link inventory."

## Checklist

- [ ] The failure was reproduced by direct URL, not only client navigation.
- [ ] The router and file that answer the path are named.
- [ ] Old URLs redirect once and canonicals are updated.
- [ ] Authorization was moved to data and mutation paths.
- [ ] Every parallel slot has a fallback.
- [ ] The client graph was inspected after boundary changes.
- [ ] Rollback and redirects exist before a route move ships.

## Sources

- Next.js documentation, "Project structure", https://nextjs.org/docs/app/getting-started/project-structure — accessed 2026-12-07.
- Next.js documentation, "Route groups", https://nextjs.org/docs/app/api-reference/file-conventions/route-groups — accessed 2026-12-07.
- Next.js documentation, "Parallel routes", https://nextjs.org/docs/app/api-reference/file-conventions/parallel-routes — accessed 2026-12-07.
- Next.js documentation, "Intercepting routes", https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes — accessed 2026-12-07.
- Next.js documentation, "default", https://nextjs.org/docs/app/api-reference/file-conventions/default — accessed 2026-12-07.
- Next.js documentation, "Authentication", page last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Next.js documentation, "Upgrading: Version 16", page last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
