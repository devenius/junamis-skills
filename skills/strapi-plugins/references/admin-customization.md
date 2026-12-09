# Admin customization

## When to load this reference

Load when changing the Strapi admin panel: adding navigation or settings entries, injecting components, extending the Content Manager, adding reducers or hooks, or deciding between a project-level customization, an extension and a plugin.

## Three scopes

| Approach | Scope | Entry point |
|---|---|---|
| Local customization | One Strapi project | `src/admin/app.js|ts` and `src/admin/extensions/` |
| Plugin extension | Every project that installs the plugin | `admin/src/index.js|ts` of the plugin |
| Installed-plugin override | One project, overriding another plugin | `src/extensions/<plugin>/` for server; `patch-package` for admin (discouraged) |

Choose the smallest scope. A project-only menu item belongs in `src/admin/app.js|ts`, not a published plugin.

## Admin entry contract

`admin/src/index.js|ts` exports:

| Export | Purpose |
|---|---|
| `register(app)` | Register the plugin, menu links, settings sections, injection zones, reducers, hooks |
| `bootstrap(app)` | Runs after all plugins are registered: inject components, register hooks, add Content Manager actions |
| `registerTrads({ locales })` | Provide translations for the plugin UI |

`app.registerPlugin()` accepts `id`, `name`, `apis`, `initializer`, `injectionZones` and `isReady`. Register the plugin itself before referencing it.

## Navigation and settings

- `addMenuLink()` in `register()` adds a main navigation entry.
- `addSettingsLink()` with a section object in `register()` creates a settings section; with a section id in `bootstrap()` it adds a link inside it.
- Keep icons and labels consistent with the Strapi Design System, which v5 plugins are expected to use.

## Content Manager APIs

For the Content Manager, prefer the typed APIs over raw injection zones:

| Need | API |
|---|---|
| Action in the document action menu | `addDocumentAction()` |
| Action in the Edit view header | `addDocumentHeaderAction()` |
| Action for selected List view entries | `addBulkAction()` |
| Panel in the Edit view side area | `addEditViewSidePanel()` |

These are called in `bootstrap()` on `app.getPlugin('content-manager').apis`.

## Injection zones

An injection zone is a named area in a view. A plugin declares its own zones in `registerPlugin({ injectionZones })`; components are inserted with `injectComponent(view, zone, { name, Component })`.

Common Content Manager zones:

| View | Zone | Location |
|---|---|---|
| List | `listView.actions` | Between filters and the settings icon |
| List | `listView.publishModalAdditionalInfos` | Publish confirmation modal |
| List | `listView.unpublishModalAdditionalInfos` | Unpublish confirmation modal |
| List | `listView.deleteModalAdditionalInfos` | Delete confirmation modal |
| Edit | `editView.right-links` | Between "Configure the view" and "Edit" |
| Edit | `editView.informations` | Information box (internal; may change) |
| Preview | `preview.actions` | Preview action area |

`editView.right-links` is the stable Edit view extension point. `editView.informations` is internal and can change between versions. Use injection zones for areas the Content Manager APIs do not cover.

## Reducers, state and hooks

- `addReducers()` in `register()` adds Redux slices to the admin store.
- Read and dispatch through the exposed store hooks rather than reaching into internals.
- `createHook()` in `register()` and `registerHook()` in `bootstrap()` implement inter-plugin extension points.
- Hooks are not a security boundary: they run in the admin browser with the admin's session.

## Requests and headers

- `useFetchClient()` / `getFetchClient()` make authenticated admin requests. Use them instead of raw `fetch` so tokens and base URL are handled.
- `unstable_addRequestHeaders()` adds headers to requests. APIs prefixed `unstable_` may change without a major release.

## Environment exposure

Admin code can read `process.env` variables prefixed with `STRAPI_ADMIN_` in self-hosted projects. This does not apply to Strapi Cloud. Never put a secret there: the admin bundle is shipped to the browser.

## Extending an installed plugin

- Server interface and content types: `src/extensions/<plugin>/strapi-server.js|ts`.
- Admin: the documentation states that the admin part of an installed plugin can currently only be extended with `patch-package`, which can break on upgrade.
- For extensive customization, fork the plugin and own the fork deliberately.

## Build and cache

The admin is a static bundle. After any admin source change:

1. Rebuild with `NODE_ENV=production npm run build` (or the development command).
2. Restart Strapi.
3. Hard-refresh the browser.

A missing rebuild is the most common "my customization does nothing" cause.

## Version notes

Checked 2026-12-09 against the Strapi 5 Admin Panel API documentation. `unstable_` APIs and the predefined injection zone list are version-dependent; verify against the installed Strapi version.
