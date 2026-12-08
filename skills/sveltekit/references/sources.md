# Sources

## When to load this reference

Load when confirming which official page or package supports a version, option or security claim, or when recording the evidence behind a review.

## Version register

Checked 2026-12-08 against the npm registry. These are facts about the published packages, not claims about any project. Always prefer the installed version from the lockfile.

| Package | Current stable | Checked | Source |
|---|---|---|---|
| `@sveltejs/kit` | 3.5.1 | 2026-12-08 | https://registry.npmjs.org/@sveltejs%2Fkit |
| `svelte` | 5.60.2 | 2026-12-08 | https://registry.npmjs.org/svelte |
| `vite` | 8.4.2 | 2026-12-08 | https://registry.npmjs.org/vite |
| `@sveltejs/vite-plugin-svelte` | 7.3.3 | 2026-12-08 | https://registry.npmjs.org/@sveltejs%2Fvite-plugin-svelte |
| `@sveltejs/adapter-auto` | 9.0.0 | 2026-12-08 | https://registry.npmjs.org/@sveltejs%2Fadapter-auto |
| `@sveltejs/adapter-node` | 6.0.7 | 2026-12-08 | https://registry.npmjs.org/@sveltejs%2Fadapter-node |

`@sveltejs/kit` 3.5.1 declares Node `>=22.17` and peer dependencies `svelte ^5.57.1`, `vite ^8.0.12`, `@sveltejs/vite-plugin-svelte ^7.0.0`, `typescript ^6.0.0 || ^7.1.0`. Platform adapters (Vercel, Netlify, Cloudflare and others) are separate packages; check each one's version against the installed Kit.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [SvelteKit introduction](https://svelte.dev/docs/kit/introduction) | What SvelteKit is and the routing/rendering model | Accessed 2026-12-08 |
| [Project structure](https://svelte.dev/docs/kit/project-structure) | Route files, `+page`, `+layout`, `+server`, `+error`, hooks | Accessed 2026-12-08 |
| [Routing](https://svelte.dev/docs/kit/routing) | Route tree, params, groups, rest segments | Accessed 2026-12-08 |
| [Loading data](https://svelte.dev/docs/kit/load) | Universal vs server `load`, `parent()`, dependency tracking, `invalidate`/`refreshAll` | Accessed 2026-12-08 |
| [Form actions](https://svelte.dev/docs/kit/form-actions) | Actions, named actions, `fail`, redirects, progressive enhancement | Accessed 2026-12-08 |
| [Page options](https://svelte.dev/docs/kit/page-options) | `prerender`, `ssr`, `csr`, `trailingSlash`, adapter `config` | Accessed 2026-12-08 |
| [Adapters](https://svelte.dev/docs/kit/adapters) | Adapter role and platform output | Accessed 2026-12-08 |
| [Migrating to SvelteKit v3](https://svelte.dev/docs/kit/migrating-to-sveltekit-3) | Config move to Vite, `#lib`, `$app/env`, `$app/state`, `refreshAll`, adapter changes | Accessed 2026-12-08 |

## Version statements used in this skill

- SvelteKit 3.x is current at 3.5.1 on 2026-12-08. SvelteKit 3 requires Svelte >= 5.57.1, Vite >= 8.0.12 and Node >= 22.17.
- In SvelteKit 3, configuration is passed to the `sveltekit()` Vite plugin in `vite.config.*`; `svelte.config.js` is no longer supported. Vite-plugin configuration was introduced in 2.62, so late 2.x projects may already use it.
- `$lib` is replaced by `#lib` in 3.x, declared in `package.json#imports`. `$app/environment` is renamed `$app/env`; `$app/stores` is removed in favor of `$app/state`; `invalidateAll` is deprecated in favor of `refreshAll`.
- Page-option defaults (`prerender = false`, `ssr = true`, `csr = true`, `trailingSlash = 'never'`) are documented in Page options and can change between majors. Confirm against the installed version.
- SvelteKit 2.x remains in use in existing projects. Its configuration and module names differ; do not apply 3.x advice without checking.

## How to use sources

1. Prefer the installed version and observed behavior over the latest documentation.
2. When a source describes a feature, record the minimum version and whether the project has it.
3. Do not turn a documentation example into a claim that the project implements it.
4. Do not cite a benchmark or performance number unless it comes from the project or a reproducible measurement.
5. When documentation and behavior disagree, report both and treat the project's tested behavior as the working constraint.

## What this skill does not source

- Svelte component and reactivity detail: use `svelte` and its children.
- Generic frontend method: use `frontend` and `frontend-*`.
- Test strategy and CI: use `testing`.
- Hosting and infrastructure: use `devops-*` and `networking-*`.

## Maintenance note

Re-check this register when SvelteKit ships a new major or when the project upgrades. Record the date of the check and the installed version; never update a claim from memory.
