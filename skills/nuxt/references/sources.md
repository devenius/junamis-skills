# Sources

Checked 2026-12-08. Versions are what the registry and documentation returned on that date; the project's lockfile is authoritative for what is installed.

| Source | URL | Version or scope | Notes |
|---|---|---|---|
| Nuxt (npm) | https://registry.npmjs.org/nuxt/latest | `4.7.1` | Requires Vue `^3.5.46`, Vite `^8.4.0`, Node `^22.22.3 || ^24.15.0 || >=26.0.0`. |
| Nuxt docs | https://nuxt.com/docs/4.x/getting-started/introduction | 4.x docs | Directory structure, server engine, conventions. The docs site and the npm package can lag each other. |
| Nuxt rendering modes | https://nuxt.com/docs/4.x/guide/concepts/rendering | 4.x | SSR, SPA, hybrid route rules, edge-side rendering, static fallbacks. |
| Nuxt server engine | https://nuxt.com/docs/4.x/guide/concepts/server-engine | 4.x | Nitro, `$fetch`, typed routes, `.output`. |
| Nuxt runtime config | https://nuxt.com/docs/4.x/guide/going-further/runtime-config | 4.x | Private/public split, `NUXT_*` overrides, `destr` casting, schemas. |
| Nuxt deployment | https://nuxt.com/docs/4.x/getting-started/deployment | 4.x | Node server, static hosting, presets, `NITRO_PRESET`. |
| Nuxt prerendering | https://nuxt.com/docs/4.x/getting-started/prerendering | 4.x | Crawl-based prerender, selective routes, payload extraction. |
| Vue (npm) | https://registry.npmjs.org/vue/latest | `3.5.47` | The Vue version Nuxt 4.7.1 builds on. |
| Vite (npm) | https://registry.npmjs.org/vite/latest | `8.4.2` | Default Nuxt builder. |
| Nitro (npm) | https://registry.npmjs.org/nitro/latest | `3.0.261103-rc` | Pre-release. Nuxt 4.7.1 ships `@nuxt/nitro-server`/`@nuxt/nitro-v3-server`; use the lockfile, not this dist-tag. |
| Nitro guide | https://nitro.build/guide | v3 migration | Documents Nitro v3 renames and behavior changes; applies to standalone Nitro, not automatically to Nuxt's server layer. |

## Version caveats

- Nuxt majors change defaults. Nuxt 4 defaults the app source to `app/`; Nuxt 3 does not.
- `future.compatibilityVersion` can opt a project into next-major behavior before the major upgrade. Read the resolved value.
- The standalone Nitro package being on a v3 pre-release does not mean a Nuxt project runs Nitro v3. Check the lockfile and the Nuxt upgrade notes.
- `useFetch`/`useAsyncData` options, payload extraction defaults and route rule properties have changed across Nuxt majors. Confirm the option exists in the installed version before recommending it.
- Do not cite this table as proof of behavior in a specific project; the installed packages and the project's own configuration are the final authority.
