# Sources

All pages and registry entries below were opened on **2026-12-08**. Versions are the latest published at that time; re-verify against the installed project.

## Package versions

| Package | Version | Source |
|---|---|---|
| `@sveltejs/kit` | 3.5.1 | https://registry.npmjs.org/@sveltejs/kit/latest |
| `svelte` | 5.60.2 | https://registry.npmjs.org/svelte/latest |
| `vite` | 8.4.2 | https://registry.npmjs.org/vite/latest |
| `@sveltejs/adapter-node` | 6.0.7 | https://registry.npmjs.org/@sveltejs/adapter-node/latest |
| `@sveltejs/adapter-static` | 4.0.1 | https://registry.npmjs.org/@sveltejs/adapter-static/latest |
| `@sveltejs/adapter-vercel` | 7.0.5 | https://registry.npmjs.org/@sveltejs/adapter-vercel/latest |
| `@sveltejs/adapter-netlify` | 7.1.1 | https://registry.npmjs.org/@sveltejs/adapter-netlify/latest |
| `@sveltejs/adapter-cloudflare` | 9.1.0 | https://registry.npmjs.org/@sveltejs/adapter-cloudflare/latest |
| Node.js | 26.14.0 LTS ("Lithium"), 24.23.0 LTS ("Krypton") | https://nodejs.org/dist/index.json |

## Framework and adapter documentation

| Page | URL | Used for |
|---|---|---|
| Building your app | https://svelte.dev/docs/kit/building-your-app | Two-stage build, `building`, `vite preview` limits |
| Adapters | https://svelte.dev/docs/kit/adapters | Adapter location in `vite.config.js`, `platform` |
| Node servers | https://svelte.dev/docs/kit/adapter-node | Output, runtime env, proxy headers, limits, shutdown, custom server |
| Static site generation | https://svelte.dev/docs/kit/adapter-static | Options, prerender requirement, trailing slash, GitHub Pages |
| Vercel | https://svelte.dev/docs/kit/adapter-vercel | Route config, ISR, env, skew protection |
| Cloudflare | https://svelte.dev/docs/kit/adapter-cloudflare | Wrangler, bindings, deploy, size limits, no `fs` |
| Netlify | https://svelte.dev/docs/kit/adapter-netlify | `edge`, `nodeVersion`, `split`, `publish` |
| Page options | https://svelte.dev/docs/kit/page-options | `prerender`, `entries`, `ssr`, `csr`, `trailingSlash`, `config` |
| Environment variables | https://svelte.dev/docs/kit/environment-variables | `src/env.ts`, `$app/env`, legacy `$env` |
| `@sveltejs/kit/vite` | https://svelte.dev/docs/kit/@sveltejs-kit-vite | Config location, `paths`, `csrf`, `prerender`, `version`, `output` |

## Version caveats

- Targets **SvelteKit 3.x** (`@sveltejs/kit` 3.5.1 observed), Node `>=22.17`. Node 26.14.0 and 24.23.0 were both LTS on the check date; pin one in the project.
- **Adapter location changed**: `vite.config.js` `sveltekit({ adapter })` in 3.x; `svelte.config.js` in 1.x/2.x.
- **Environment API changed**: `$app/env/private` and `$app/env/public` with `src/env.ts` in 3.x; `$env/static/*` and `$env/dynamic/*` are legacy.
- **CSRF config changed**: `csrf.trustedOrigins` in 3.x; `csrf.checkOrigin` is deprecated and removed in 3.0.
- Adapter majors are independent of SvelteKit; option names and defaults come from the installed adapter version, not from this table.
- Platform behavior (timeouts, streaming, filesystem, limits) changes outside these packages; confirm on the target platform's own documentation.
