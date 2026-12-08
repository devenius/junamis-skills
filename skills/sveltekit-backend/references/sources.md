# Sources

All pages and registry entries below were opened on **2026-12-08**. Versions are the latest published at that time; re-check before relying on them.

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

## Framework documentation

| Page | URL | Used for |
|---|---|---|
| Routing | https://svelte.dev/docs/kit/routing | `+page`, `+layout`, `+server`, content negotiation, `$types` |
| Loading data | https://svelte.dev/docs/kit/load | Server vs universal `load`, cookies, streaming, invalidation, auth implications |
| Form actions | https://svelte.dev/docs/kit/form-actions | Default/named actions, `fail`, redirects, `use:enhance`, `x-sveltekit-action` |
| Hooks | https://svelte.dev/docs/kit/hooks | `handle`, `handleFetch`, `handleError`, `locals`, `resolve` options |
| Errors | https://svelte.dev/docs/kit/errors | Error kinds, `+error.svelte`, fallback responses, `App.Error` |
| Environment variables | https://svelte.dev/docs/kit/environment-variables | `src/env.ts`, `$app/env/private`, `$app/env/public`, legacy `$env/*` |
| `@sveltejs/kit` reference | https://svelte.dev/docs/kit/@sveltejs-kit | `error`, `fail`, `redirect`, `Cookies`, `RequestEvent`, `ServerLoadEvent` |
| `@sveltejs/kit/vite` reference | https://svelte.dev/docs/kit/@sveltejs-kit-vite | `csrf`, `paths`, adapter location, config options |

## Version caveats

- This skill targets **SvelteKit 3.x** (`@sveltejs/kit` 3.5.1 observed). SvelteKit 3 requires Node `>=22.17`.
- **Configuration moved** in SvelteKit 3: adapter and most options are passed to `sveltekit({ ... })` in `vite.config.js`, not `svelte.config.js` as in 1.x/2.x.
- **Environment modules changed** in SvelteKit 3: `$app/env/private` and `$app/env/public`, declared in `src/env.ts` with `defineEnvVars`. `$env/static/*` and `$env/dynamic/*` are documented as legacy.
- **CSRF configuration changed**: `csrf.trustedOrigins` (default `[]`) is current; `csrf.checkOrigin` is deprecated and removed in 3.0. CSRF checks apply in production, not development.
- Form actions are stable. Remote functions are experimental in 3.x and their API may change.
- Svelte 5 syntax (runes, snippets) differs from Svelte 4. Component-level detail belongs to the `svelte` family.
- Always verify against the project's installed version; these notes describe the latest stable line, not every supported major.
