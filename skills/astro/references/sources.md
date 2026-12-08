# Sources

Dated register for the `astro` family. Opened **2026-12-08**. Versions are point-in-time observations, not permanent facts; re-check the project lockfile and the current documentation before relying on one.

## Documentation

| Source | URL | Notes |
|---|---|---|
| Upgrade Astro | https://docs.astro.build/en/upgrade-astro/ | States latest release Astro 7.4.14; docs track the current major |
| Upgrade to v7 | https://docs.astro.build/en/guides/upgrade-to/v7/ | Vite 8; Rust compiler; Sätteri default; `compressHTML` default `'jsx'`; `@astrojs/db` removed; `src/fetch.ts` reserved |
| Upgrade to v6 | https://docs.astro.build/en/guides/upgrade-to/v6/ | Node 22, Vite 7, Zod 4, legacy content collections and `<ViewTransitions />` removed |
| Islands architecture | https://docs.astro.build/en/concepts/islands/ | Client islands versus server islands |
| Template directives | https://docs.astro.build/en/reference/directives-reference/ | `client:*`, `server:defer`, `class:list`, `set:html`, `is:global`, `define:vars` |
| Front-end frameworks | https://docs.astro.build/en/guides/framework-components/ | Hydration, prop serialization, mixing frameworks, `.astro` inside islands |
| On-demand rendering | https://docs.astro.build/en/guides/on-demand-rendering/ | `output` `static`/`server`, `prerender`, adapters, streaming |
| Server islands | https://docs.astro.build/en/guides/server-islands/ | `server:defer`, fallback slot, prop encryption, `ASTRO_KEY` |
| Endpoints | https://docs.astro.build/en/guides/endpoints/ | Static and server endpoints, HTTP methods, `APIRoute` |
| Middleware | https://docs.astro.build/en/guides/middleware/ | `onRequest`, `locals`, `sequence`, rewrites |
| Route caching | https://docs.astro.build/en/guides/caching/ | Astro 7 caching API, providers, `routeRules` |
| Styles and CSS | https://docs.astro.build/en/guides/styling/ | Scoped styles, `is:global`, `:global()`, cascade order |
| View transitions | https://docs.astro.build/en/guides/view-transitions/ | `<ClientRouter />`, transition directives, lifecycle events |
| Images | https://docs.astro.build/en/guides/images/ | `<Image />`, `<Picture />`, `src/` versus `public/`, remote authorization |
| Content collections | https://docs.astro.build/en/guides/content-collections/ | Content Layer API, loaders, schemas, live collections |
| Project structure | https://docs.astro.build/en/basics/project-structure/ | `src/pages` is the only reserved directory |
| Node adapter | https://docs.astro.build/en/guides/integrations-guide/node/ | `mode`, `staticHeaders`, `bodySizeLimit`, streaming option |

## Package versions observed on npm

Fetched from the npm registry on **2026-12-08** via each package's `/latest` document.

| Package | Version | Relevant constraint |
|---|---|---|
| `astro` | 7.4.14 | depends on `vite ^8.4.0`; engine `node >=22.23.4` |
| `vite` | 8.4.2 | engine `^20.19.0 || >=22.12.0` |
| `@astrojs/node` | 11.1.15 | peer `astro ^7.2.1` |
| `@astrojs/vercel` | 12.0.0 | peer `astro ^7.0.0` |
| `@astrojs/netlify` | 8.2.14 | peer `astro ^7.0.0` |
| `@astrojs/cloudflare` | 14.4.10 | peer `astro ^7.4.0`; peer `wrangler ^4.125.0` |
| `@astrojs/react` | 7.1.9 | peer React 17/18/19 |
| `@astrojs/svelte` | 9.1.6 | peer Svelte `^5.43.6` |
| `@astrojs/vue` | 7.1.6 | peer Vue `^3.5.24` |
| `@astrojs/mdx` | 8.1.6 | peer `astro ^7.2.10` |
| `@astrojs/sitemap` | 3.7.7 | Zod 4 |

## Version caveats

- These are the latest published versions on the check date. A project may pin an older major; always read its lockfile first.
- The documentation describes the **latest major**. For Astro 5 or 6 behavior, use the older docs snapshots linked from the upgrade guides, not the current pages.
- Astro 7 requires a modern Node 22 release. A host or CI image on an older Node 22 patch can fail even though the major matches.
- Adapter and integration packages version independently from `astro`; a compatible peer range is not a guarantee that the host runtime is configured correctly.
