# Strapi plugin sources and version register

## When to load this reference

Load when you need the exact URL, version or claim anchor behind a plugin statement, or when re-checking whether a Strapi plugin API has changed.

## Verified anchors

Check date: 2026-12-09.

| Anchor | Value | Source |
|---|---|---|
| Strapi version | 5.66.0 (patch releases move quickly) | npm registry `@strapi/strapi` |
| Node engines | `>=22.0.0 <=26.x.x`; supported LTS 22, 24, 26 | npm metadata and Deployment docs |
| Plugin SDK | `@strapi/sdk-plugin`, `init` command | Plugins development docs |
| Plugin halves | `admin/` (Admin Panel API), `server/` (Server API) | Plugin structure docs |
| Plugin compatibility | v4 and v5 plugins are not cross-compatible; providers are | Marketplace docs |
| Marketplace license rule | MIT expected for submissions | Community Hub guidelines |

## Source list

- Strapi documentation, *Plugins development*: <https://docs.strapi.io/cms/plugins-development>. Accessed 2026-12-09.
- Strapi documentation, *Plugin structure*: <https://docs.strapi.io/cms/plugins-development/plugin-structure>. Accessed 2026-12-09.
- Strapi documentation, *Developing plugins*: <https://docs.strapi.io/cms/plugins-development/developing-plugins>. Accessed 2026-12-09.
- Strapi documentation, *Plugin creation and setup*: <https://docs.strapi.io/cms/plugins-development/create-a-plugin>. Accessed 2026-12-09.
- Strapi documentation, *Admin Panel API overview*: <https://docs.strapi.io/cms/plugins-development/admin-panel-api>. Accessed 2026-12-09.
- Strapi documentation, *Admin injection zones*: <https://docs.strapi.io/cms/plugins-development/admin-injection-zones>. Accessed 2026-12-09.
- Strapi documentation, *Admin hooks*: <https://docs.strapi.io/cms/plugins-development/admin-hooks>. Accessed 2026-12-09.
- Strapi documentation, *Plugins extension*: <https://docs.strapi.io/cms/plugins-development/plugins-extension>. Accessed 2026-12-09.
- Strapi documentation, *Using the Marketplace*: <https://docs.strapi.io/cms/plugins/installing-plugins-via-marketplace>. Accessed 2026-12-09.
- Strapi documentation, *Media Library providers*: <https://docs.strapi.io/cms/configurations/media-library-providers>. Accessed 2026-12-09.
- Strapi documentation, *Deployment* (Node requirements): <https://docs.strapi.io/cms/deployment>. Accessed 2026-12-09.
- Strapi Community Hub, *Market guidelines*: <https://community.strapi.io/help/market-guidelines>. Accessed 2026-12-09.
- npm registry, `@strapi/strapi` 5.66.0 metadata: <https://www.npmjs.com/package/@strapi/strapi>. Accessed 2026-12-09.

## Version-dependent claims

| Claim | What to verify |
|---|---|
| A plugin is compatible | Its major matches the Strapi major and its peer range includes the installed version |
| An admin API exists | The installed Strapi version's Admin Panel API page names it |
| An injection zone is stable | Whether the docs mark it stable, internal or `unstable_` |
| A provider works | The provider README names the plugin and Strapi versions it supports |
| A route is served | It was registered in `register()` before routers were built |
| An extension applies | The loading order and the resolved schema, after an upgrade |

## Re-verification checklist

- [ ] The Strapi version was read from the installed package, not memory.
- [ ] The plugin major matches the Strapi major.
- [ ] The peer dependency range includes the installed version.
- [ ] The admin was rebuilt after the last admin source change.
- [ ] The provider credentials come from the environment, not the repository.
- [ ] The lockfile diff, license and install scripts were reviewed.
- [ ] No build, upload or route test is reported as passed unless it ran.
