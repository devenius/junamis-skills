# Sources

Dated register for `astro-rendering`. Opened **2026-12-08**. Versions are observations; confirm against the project lockfile before relying on one.

## Documentation

| Source | URL | Used for |
|---|---|---|
| Astro: On-demand rendering | https://docs.astro.build/en/guides/on-demand-rendering/ | `output` `static`/`server`, `prerender`, adapters, streaming, cookies, `Astro.response`, server endpoints |
| Astro: Route caching | https://docs.astro.build/en/guides/caching/ | Astro 7 cache API, providers, merge rules, `routeRules`, invalidation |
| Astro: Middleware | https://docs.astro.build/en/guides/middleware/ | `onRequest`, `locals`, `sequence`, rewrite behavior, error pages |
| Astro: Endpoints | https://docs.astro.build/en/guides/endpoints/ | Static file endpoints, server endpoints, HTTP methods, `APIRoute` |
| Astro: Server islands | https://docs.astro.build/en/guides/server-islands/ | `server:defer`, fallback, encryption, caching of island responses |
| Astro: Upgrade to v7 | https://docs.astro.build/en/guides/upgrade-to/v7/ | Vite 8, route caching stable, advanced routing / `src/fetch.ts` |
| Astro: Upgrade to v6 | https://docs.astro.build/en/guides/upgrade-to/v6/ | Vite 7, Node 22, removed legacy collections |
| Astro: Upgrade Astro | https://docs.astro.build/en/upgrade-astro/ | Latest release 7.4.14; Node `>=22.23.4` |
| Astro: Node adapter | https://docs.astro.build/en/guides/integrations-guide/node/ | `mode`, streaming option, body limit, static headers |

## Package versions observed on npm (2026-12-08)

| Package | Version | Constraint |
|---|---|---|
| `astro` | 7.4.14 | `vite ^8.4.0`; `node >=22.23.4` |
| `vite` | 8.4.2 | `node ^20.19.0 || >=22.12.0` |
| `@astrojs/node` | 11.1.15 | peer `astro ^7.2.1` |
| `@astrojs/vercel` | 12.0.0 | peer `astro ^7.0.0` |
| `@astrojs/netlify` | 8.2.14 | peer `astro ^7.0.0` |
| `@astrojs/cloudflare` | 14.4.10 | peer `astro ^7.4.0`; peer `wrangler ^4.125.0` |

## Version caveats

- Route caching is an Astro 7 feature. On Astro 6 or earlier, use `Cache-Control` headers and platform caching instead; do not present `Astro.cache` as available.
- `output: 'hybrid'` belongs to older versions; current docs describe `static` and `server` only.
- Adapter CDN cache providers are marked experimental and their APIs are platform-specific; verify against the installed adapter version.
- Docs describe the latest major. For an older project, use the upgrade guides and the linked older docs snapshot.
- The Node adapter's options have changed across majors; read the installed adapter's own docs rather than assuming an option exists.
