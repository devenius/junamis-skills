# Sources

## When to load this reference

Load when confirming a rendering default, an option interaction or an invalidation API, or when recording the dated evidence behind a rendering decision.

## Version register

Checked 2026-12-08 against the npm registry. Prefer the project's installed versions.

| Package | Current stable | Checked | Source |
|---|---|---|---|
| `@sveltejs/kit` | 3.5.1 | 2026-12-08 | https://registry.npmjs.org/@sveltejs%2Fkit |
| `svelte` | 5.60.2 | 2026-12-08 | https://registry.npmjs.org/svelte |
| `vite` | 8.4.2 | 2026-12-08 | https://registry.npmjs.org/vite |
| `@sveltejs/vite-plugin-svelte` | 7.3.3 | 2026-12-08 | https://registry.npmjs.org/@sveltejs%2Fvite-plugin-svelte |
| `@sveltejs/adapter-auto` | 9.0.0 | 2026-12-08 | https://registry.npmjs.org/@sveltejs/adapter-auto |
| `@sveltejs/adapter-node` | 6.0.7 | 2026-12-08 | https://registry.npmjs.org/@sveltejs/adapter-node |

Kit 3.5.1 requires Node >= 22.17 and peer Svelte ^5.57.1 / Vite ^8.0.12. Adapter versions must be checked against the installed Kit major.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [Page options](https://svelte.dev/docs/kit/page-options) | `prerender`, `ssr`, `csr`, `trailingSlash`, inheritance, adapter `config` | Accessed 2026-12-08 |
| [Loading data](https://svelte.dev/docs/kit/load) | Universal vs server load, `parent()`, dependency tracking, `invalidate`, `refreshAll`, streaming | Accessed 2026-12-08 |
| [Errors](https://svelte.dev/docs/kit/errors) | `error()`, `+error.svelte`, `handleError` | Accessed 2026-12-08 |
| [Adapters](https://svelte.dev/docs/kit/adapters) | Static, Node and platform output constraints | Accessed 2026-12-08 |
| [Static site generation](https://svelte.dev/docs/kit/adapter-static) | `adapter-static`, fallback, prerender requirements | Accessed 2026-12-08 |
| [Single-page apps](https://svelte.dev/docs/kit/single-page-apps) | SPA mode and fallback configuration | Accessed 2026-12-08 |
| [Migrating to SvelteKit v3](https://svelte.dev/docs/kit/migrating-to-sveltekit-3) | `refreshAll`, `$app/env`, option and adapter changes | Accessed 2026-12-08 |

## Version statements used in this skill

- Defaults are `prerender = false`, `ssr = true`, `csr = true`, `trailingSlash = 'never'` in the current documentation. Confirm against the installed version.
- `prerender` accepts `true`, `false` or `'auto'`; it also applies to `+server.js`.
- If both `ssr` and `csr` are `false`, nothing renders.
- `csr = false` ships no JavaScript; forms cannot be enhanced and links are browser-native.
- `trailingSlash: 'always'` produces `about/index.html` for prerendered routes; otherwise `about.html`.
- In Kit 3, `refreshAll` replaces deprecated `invalidateAll` and does not reset `page.state`; `$app/environment` is `$app/env`.
- Server load functions do not automatically depend on fetched URLs.

## How to use sources

1. Prefer observed behavior and the installed version over the latest docs.
2. Record the minimum version for every option you recommend.
3. Do not claim a rendering mode was verified unless the evidence is recorded.
4. When docs and behavior disagree, report both.

## Maintenance note

Re-check on a Kit or adapter major upgrade. Record the date and the installed version; never update a claim from memory.
