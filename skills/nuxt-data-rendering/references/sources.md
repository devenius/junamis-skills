# Sources

Checked 2026-12-08. The project's lockfile is authoritative for the installed versions.

| Source | URL | Scope | Notes |
|---|---|---|---|
| Nuxt (npm) | https://registry.npmjs.org/nuxt/latest | `4.7.1` | Requires Vue `^3.5.46`, Vite `^8.4.0`. |
| Data fetching | https://nuxt.com/docs/4.x/getting-started/data-fetching | `$fetch`, `useFetch`, `useAsyncData`, options, keys, payload | Nuxt 4 docs |
| Rendering modes | https://nuxt.com/docs/4.x/guide/concepts/rendering | Universal, client, hybrid, edge, route rules | Nuxt 4 docs |
| Prerendering | https://nuxt.com/docs/4.x/getting-started/prerendering | Crawler, selective routes, payload extraction | Nuxt 4 docs |
| Nitro server engine | https://nuxt.com/docs/4.x/guide/concepts/server-engine | `$fetch` direct calls, typed routes | Nuxt 4 docs |
| Nuxt 4.5 release | https://nuxt.com/blog/v4-5 | Experimental SSR streaming, route-level `streaming` | Introduced in 4.5; off by default |
| Nitro (npm) | https://registry.npmjs.org/nitro/latest | `3.0.261103-rc` | Pre-release; Nuxt ships its own Nitro server packages |
| Nitro guide | https://nitro.build/guide | Route rules, presets, v3 changes | Standalone Nitro docs |

## Caveats

- `useFetch`/`useAsyncData` option names and payload defaults have changed across Nuxt majors. Check the installed API before recommending an option.
- `ssrStreaming` is experimental and introduced in Nuxt 4.5. Do not present it as stable.
- Route rule properties are a growing set; confirm the property exists in the installed version.
- ISR behavior depends on the hosting platform; the same route rule can act differently on Node, Netlify and Vercel.
- Payload extraction defaults can change with `compatibilityVersion`. Read the resolved configuration.
