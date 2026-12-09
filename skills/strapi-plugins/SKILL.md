---
name: strapi-plugins
description: "Use when building, extending, configuring or reviewing a Strapi plugin: the Server and Admin Panel APIs, injection zones and Content Manager extension points, Upload/Email providers, /src/extensions overrides, Marketplace packages and version compatibility. Covers plugin supply-chain review and v4-to-v5 compatibility. Excludes content-type modeling, general deployment and non-Strapi front-end work."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: strapi
  category: full-stack
  kind: capability
---

# Strapi plugins

A Strapi plugin is two applications in one package: a Koa back end under `server/` and a React admin under `admin/`. Both are loaded by Strapi at boot, and the admin half is compiled into the static admin bundle. That split explains most plugin problems: a change to the admin entry needs a rebuild, a route added after the bootstrap phase is never served, and a plugin that works in the local project can fail when installed from the Marketplace because its peer range or major version does not match.

Treat every third-party plugin and provider as a dependency with code execution inside your CMS. Install it deliberately, pin it, and review what it registers.

## Purpose and activation

Use this skill to:

- create a plugin with the Plugin SDK and choose what belongs in `server/` versus `admin/`;
- extend a plugin's content types or server interface with `/src/extensions` or `register()`/`bootstrap()`;
- customize the admin panel with navigation links, settings sections, injection zones, reducers or Content Manager APIs;
- add or write an Upload (Media Library) or Email provider;
- decide whether to install a Marketplace plugin or provider, and review its supply chain;
- diagnose v4/v5 incompatibility, duplicate plugin IDs or an admin bundle that did not pick up a change;
- keep a local plugin, a linked workspace package and a published plugin behaving the same way.

Activate when the prompt mentions a Strapi plugin, provider, extension, admin customization, injection zone, Marketplace package, or plugin compatibility. Do not activate for content-type modeling (`strapi-content-modeling`) or for running Strapi in production (`strapi-deployment`).

## When not to use

- **Content types, components, dynamic zones, relations, lifecycle hooks or i18n modeling.** Use `strapi-content-modeling`; this skill covers the plugin/extension mechanics around them.
- **Database, media-storage, RBAC, SSO, backup or upgrade operations for a whole project.** Use `strapi-deployment`.
- **Generic shared content modeling, editorial workflow, localization or migration.** Use the `content-management` family.
- **React component design, accessibility or state management outside the admin.** Use `react`, `frontend-components` or `frontend-accessibility`.
- **Node runtime, package manager or lockfile mechanics.** Use `nodejs`, `nodejs-runtime` or `nodejs-packaging`; this skill covers the Strapi-specific contract.
- **Dependency vulnerability triage and SBOM/provenance work.** Use `security-supply-chain`; this skill identifies Strapi-specific trust signals.
- **Writing a hosted-service plugin for Strapi Cloud.** Cloud behavior is a product boundary; verify it in Cloud docs rather than assuming self-hosted parity.

## Project discovery

Record the real project before writing plugin code.

| Area | Evidence to collect |
|---|---|
| Version | `@strapi/strapi` and every `@strapi/*` package version, plus Node version. Strapi 5.66.0 supports Node 22, 24 and 26. |
| Layout | TypeScript or JavaScript, `src/` structure, `config/` files, whether plugins are local, linked or npm-installed. |
| Plugin source | `package.json` name, `strapi` metadata, peer dependency range, major version, and whether `server/` or `admin/` is used. |
| Extensions | Existing `/src/extensions/<plugin>/` files and any schema overrides already applied. |
| Providers | Configured Upload and Email providers in `config/plugins.js|ts` and their provider options. |
| Admin customization | Existing `/src/admin/app.js|ts`, extension folder, injection zones, reducers and custom menu links. |
| Secrets | Which provider credentials and plugin settings come from environment variables. |
| Consumers | Who uses the plugin: one project, a shared workspace, or the Marketplace. |
| Acceptance | The observable check: a route responds, a menu item appears, an upload lands in the expected bucket, a build succeeds. |

If the Strapi major or plugin major cannot be established, stop before changing plugin code. v4 and v5 plugin APIs are not cross-compatible.

## Workflow

1. **Classify the need.** A one-project tweak is a local extension or `/src/admin` customization. Reusable behavior is a plugin. A storage or email integration is a provider. Do not build a plugin for something the Admin Panel API already exposes.
2. **Choose the smallest surface.** Prefer `/src/admin/app.js|ts` for project-only admin changes, `/src/extensions` for overriding an installed plugin, and a plugin only when the code must be redistributed. The docs explicitly contrast these scopes.
3. **Scaffold correctly.** Use the Plugin SDK (`npx @strapi/sdk-plugin init my-strapi-plugin`) rather than copying an old plugin. Keep the generated split between `admin/` and `server/`.
4. **Implement the server side first.** Register content types, routes, controllers, services, policies and middlewares through the Server API. Add routes in `register()`, because routers are built at the start of bootstrap.
5. **Implement the admin side.** Export `register()`, `bootstrap()` and, when needed, `registerTrads()` from `admin/src/index.js|ts`. Register the plugin, menu links, settings sections and injection zones in `register()`; inject components and register hooks in `bootstrap()`.
6. **Prefer typed Content Manager APIs.** Use `addDocumentAction`, `addDocumentHeaderAction`, `addBulkAction` and `addEditViewSidePanel` over ad hoc injection when the target is the Content Manager; use injection zones for areas those APIs do not cover.
7. **Configure providers.** Install `@strapi/provider-<plugin>-<provider>`, configure it in `config/plugins.js|ts`, and keep credentials in environment variables. Allow the asset domain in the security middleware CSP if the admin must preview remote media.
8. **Rebuild and verify.** Build the admin (`NODE_ENV=production npm run build` or the development command), restart, and check the route, menu, upload and error paths. Admin changes are not live until rebuilt.
9. **Review before sharing.** Check the peer dependency, license, install scripts, lockfile diff and what the plugin registers. Record the version and the source.

### Plugin surfaces

| Surface | Location | Use for |
|---|---|---|
| Server API | `server/src/` | Content types, routes, controllers, services, policies, middlewares, lifecycle |
| Admin Panel API | `admin/src/index.js|ts` | Menu links, settings sections, injection zones, reducers, hooks, translations |
| Project admin | `src/admin/app.js|ts` and `src/admin/extensions/` | One-project UI changes without publishing a plugin |
| Plugin extension | `src/extensions/<plugin>/strapi-server.js|ts` | Overriding an installed plugin's server interface or content types |
| Provider | `config/plugins.js|ts` plus a provider package | Upload storage or email transport |
| MCP tools | `strapi.ai.mcp` service | Registering plugin-specific tools for AI clients (Strapi 5) |

### Extension loading order

Strapi loads plugins, then `/src/extensions`, then the project `register()` and `bootstrap()`. Content-type overrides are applied in that order: original plugin schema, `src/extensions/.../schema.json`, declarations exported from `strapi-server`, then declarations in the project `register()`. Later entries win.

Extensions are fragile by design. A plugin update can break them, and migration guides do not cover third-party extensions. For heavy customization, consider forking the plugin instead of layering extensions. The admin half of an installed plugin cannot be extended cleanly; `patch-package` is the documented fallback and can break on upgrade.

### Marketplace and compatibility

- The in-app Marketplace lists plugins and providers, including ones built for other Strapi majors. `v4` and `v5` plugins are not cross-compatible; providers are compatible with both.
- Marketplace submission requires a public npm package, an MIT license, a README, a peer dependency on `@strapi/strapi` with the supported range, and for v5 the Strapi Design System v2. A v5 plugin must use a different major version than its v4 version.
- Peer dependency ranges express compatibility; they are not enforcement. Check the installed Strapi version against the range and read the plugin's changelog.
- Prefer plugins with a maintained source repository and an explicit v5 major. A "verified" badge signals review, not a security guarantee.
- `@strapi/sdk-plugin` and the provider packages are themselves dependencies; pin them in the lockfile.

## Correctness, security and operations

- **Version before claim.** Plugin APIs, injection zone names and provider interfaces change by major. State the Strapi and plugin versions and verify against their docs. Strapi 5.66.0 is the current line at the check date.
- **Least authority.** A plugin runs with full server process privileges. Review its routes, policies, lifecycle hooks and any network calls before enabling it.
- **Provider credentials are secrets.** Keep keys in environment variables or a secrets manager, never in `config/plugins` committed to the repository. Rotate on exposure.
- **Private media needs signed URLs.** A private provider signs Content Manager asset URLs; the Content API does not, so API consumers must sign their own. Do not describe a private bucket as protected if the URL is public.
- **CSP is a real boundary.** Remote media previews break unless the `strapi::security` middleware allows the storage or CDN domain in `img-src` and `media-src`.
- **Admin bundle is a build artifact.** A source change without a rebuild looks like a bug. Confirm the build ran and the browser cache was cleared.
- **Extension drift.** Record every override so an upgrade can be re-tested; an extension that silently stops applying is worse than a visible failure.
- **Performance.** Admin plugins add to the bundle; server plugins add middleware and queries. Measure the admin build size and API latency rather than assuming a plugin is free.
- **Removal is a migration.** Disabling a plugin that owns content types can drop its tables on the next boot. Read the schema-sync behavior in `strapi-deployment` before uninstalling.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| v4 plugin on Strapi 5 | Missing admin exports, broken content type, runtime error | Replace with the v5 major or an equivalent; do not patch blindly |
| Route added too late | Endpoint 404s though the handler exists | Move the route registration into `register()` before routers are built |
| Admin change not visible | Source edited, UI unchanged | Rebuild the admin bundle, restart and clear cache |
| Extension no longer applies | Override silently ignored after upgrade | Re-read loading order, diff the plugin schema and re-test the override |
| Duplicate plugin ID | One plugin's UI or API shadows another | Rename the plugin ID and namespace its injection zones and hooks |
| Provider misconfigured | Uploads fail or write locally | Check `config/plugins`, provider name, options and credentials; confirm the package is installed |
| Remote media not previewing | Admin shows broken images | Allow the domain in the security middleware CSP |
| Private bucket treated as public | Anyone with a URL can read files | Implement `isPrivate()`/`getSignedUrl()`, keep ACL private and sign API URLs |
| Unpinned Marketplace plugin | Build changes without a code change | Pin the version, commit the lockfile and review the diff |
| Untrusted plugin | Unexpected outbound calls or data access | Disable it, review the code, rotate any exposed secret and rebuild |
| Uninstall drops data | Content type and its data vanish | Back up first; migrate or export data before removing the owning plugin |

When blocked, report the Strapi version, plugin name and version, the failing surface (server, admin, provider or extension) and what could not be verified.

## Verification and completion criteria

Run these against the project, not from memory:

- **Build:** the admin builds with `NODE_ENV=production` and the server starts without plugin registration errors.
- **Server route:** call each new route with the intended role and token; confirm both success and a denied request.
- **Admin surface:** the menu link, settings section or injected component appears after a clean rebuild.
- **Extension:** the override is present in the resolved schema or plugin interface, and the base behavior changed visibly.
- **Provider:** upload and delete one file through the Media Library; confirm the object appears in the configured bucket and the admin preview loads.
- **Private provider:** an unauthenticated request to the raw object URL is denied, and the signed URL expires.
- **Compatibility:** the installed plugin's peer range includes the installed Strapi version and its major matches the Strapi major.
- **Supply chain:** the lockfile diff, license, install scripts and registered surfaces were reviewed and recorded.

Complete when the plugin or extension is version-matched, registered on the intended surface, verified through a real request, and documented with its version, source and rollback path. Never claim a build, upload or route test passed without running it.

## Related first-party skills

- `strapi` — family entry for the platform model and boundary selection.
- `strapi-content-modeling` — content types, components, relations and lifecycle hooks a plugin may extend.
- `strapi-deployment` — database, media storage, RBAC, SSO, backups and upgrades around the plugin.
- `content-management` family, especially `content-management-modeling` and `content-management-migration` when plugin removal or data movement is involved.
- `security-supply-chain` — dependency review, SBOM, provenance and vulnerability triage for Marketplace packages.
- `security-secrets` — provider credentials and token storage.
- `security-web-security` — CSP, headers and admin exposure.
- `nodejs`, `nodejs-packaging` and `typescript` for runtime, package and type mechanics.
- `react` and `frontend-components` for admin UI code.
- `devops-ci-cd` and `devops-deployment` for building and shipping the admin bundle.

Load only what the task needs.

## External recommendations

None. No Strapi-specific recommendation exists in `catalog/external-skills.yaml`. Strapi's Marketplace and Community Hub are package sources, not agent skills, and Strapi MCP is a product integration rather than a skill. If a team adopts one, verify it independently; recommendations are optional, disabled by default and never bundled. The first-party fallback is this skill and its references.

## Sources

- Strapi documentation, *Plugins development* (living page, checked 2026-12-09): https://docs.strapi.io/cms/plugins-development
- Strapi documentation, *Plugin structure* (living page, checked 2026-12-09): https://docs.strapi.io/cms/plugins-development/plugin-structure
- Strapi documentation, *Admin Panel API overview* (living page, checked 2026-12-09): https://docs.strapi.io/cms/plugins-development/admin-panel-api
- Strapi documentation, *Admin injection zones* (living page, checked 2026-12-09): https://docs.strapi.io/cms/plugins-development/admin-injection-zones
- Strapi documentation, *Plugins extension* (living page, checked 2026-12-09): https://docs.strapi.io/cms/plugins-development/plugins-extension
- Strapi documentation, *Using the Marketplace* (living page, checked 2026-12-09): https://docs.strapi.io/cms/plugins/installing-plugins-via-marketplace
- Strapi documentation, *Media Library providers* (living page, checked 2026-12-09): https://docs.strapi.io/cms/configurations/media-library-providers
- Strapi Community Hub, *Market guidelines* (living page, checked 2026-12-09): https://community.strapi.io/help/market-guidelines
- npm registry metadata for `@strapi/strapi` 5.66.0, Node `>=22.0.0 <=26.x.x` (checked 2026-12-09): https://www.npmjs.com/package/@strapi/strapi

Patch releases move quickly; re-check the installed version before relying on a specific API. The dated register is in [sources](references/sources.md).

## Reference map

- [Plugin API](references/plugin-api.md) — server and admin APIs, lifecycle, hooks, routes, content types, services and MCP tools. Load when implementing a plugin.
- [Admin customization](references/admin-customization.md) — admin entry, injection zones, Content Manager APIs, reducers and extensions. Load when changing the admin UI.
- [Providers](references/providers.md) — Upload/Email provider interface, configuration, private providers, local providers and CSP. Load when media or email storage is involved.
- [Marketplace and supply chain](references/marketplace-supply-chain.md) — compatibility rules, peer ranges, review checklist and uninstall hazards. Load before installing or publishing.
- [Sources](references/sources.md) — dated source register and version-dependent claims. Load when a statement depends on a version.
